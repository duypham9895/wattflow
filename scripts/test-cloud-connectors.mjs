import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = process.cwd();
const cacheDir = path.join(root, 'node_modules', '.cache');
fs.mkdirSync(cacheDir, { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(cacheDir, 'wf-conn-test-'));
const entryFile = path.join(tmpDir, 'entry.ts');
const bundleFile = path.join(tmpDir, 'bundle.mjs');

fs.writeFileSync(
  entryFile,
  [
    `export * from ${JSON.stringify(path.join(root, 'api/_lib/cryptoBox.ts'))};`,
    `export * from ${JSON.stringify(path.join(root, 'api/_lib/hmacState.ts'))};`,
    `export * from ${JSON.stringify(path.join(root, 'api/_lib/pkceState.ts'))};`,
    `export * from ${JSON.stringify(path.join(root, 'api/_lib/providerPayloads.ts'))};`,
    `export { mapStravaSummaryToTransientActivity, fetchStravaCyclingActivitiesWindow } from ${JSON.stringify(path.join(root, 'api/strava/sync.ts'))};`,
  ].join('\n'),
  'utf8',
);

try {
  await build({
    entryPoints: [entryFile],
    outfile: bundleFile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    packages: 'external',
  });

  const mod = await import(pathToFileURL(bundleFile).href);
  const testSecret = 'unit-test-hmac-cipher-envelope-check-value';

  // 1. AES-256-GCM token envelope round-trip & tamper rejection
  const plaintext = 'sample-provider-token-9988';
  const sealed = mod.encryptSecret(plaintext, testSecret);
  assert.ok(sealed.startsWith('v1:'), 'Expected versioned AES-GCM envelope');
  assert.notEqual(sealed, plaintext);
  assert.equal(mod.decryptSecret(sealed, testSecret), plaintext);
  const tampered = `${sealed.slice(0, -4)}AAAA`;
  assert.throws(() => mod.decryptSecret(tampered, testSecret));
  assert.throws(() => mod.decryptSecret('invalid-format', testSecret));

  // 2. PKCE S256 & signed OAuth state checks
  const pkce = mod.generatePkcePair();
  assert.ok(pkce.codeVerifier.length >= 43);
  assert.ok(pkce.codeChallenge.length >= 43);
  assert.notEqual(pkce.codeChallenge, pkce.codeVerifier);

  const wahooState = mod.signPkceState({
    userId: 'user-uuid-1',
    provider: 'wahoo',
    codeVerifier: pkce.codeVerifier,
    overrideSecret: testSecret,
  });
  const verifiedWahoo = mod.verifyPkceState(wahooState, 'wahoo', testSecret);
  assert.equal(verifiedWahoo?.userId, 'user-uuid-1');
  assert.equal(verifiedWahoo?.codeVerifier, pkce.codeVerifier);
  assert.equal(mod.verifyPkceState(wahooState, 'garmin', testSecret), null, 'Wrong provider must fail');

  // 2b. Strava HMAC OAuth state checks & INTEGRATION_TOKEN_SECRET fallback
  const stravaState = mod.signOAuthState('strava-user-1', testSecret);
  assert.equal(mod.verifyOAuthState(stravaState, testSecret), 'strava-user-1');
  assert.equal(mod.verifyOAuthState(`${stravaState}x`, testSecret), null, 'Tampered Strava state must fail');
  const prevStravaSecret = process.env.STRAVA_STATE_SECRET;
  const prevIntegrationSecret = process.env.INTEGRATION_TOKEN_SECRET;
  try {
    delete process.env.STRAVA_STATE_SECRET;
    process.env.INTEGRATION_TOKEN_SECRET = 'fallback-integration-secret-at-least-32-chars';
    const fallbackState = mod.signOAuthState('strava-user-fallback');
    assert.equal(mod.verifyOAuthState(fallbackState), 'strava-user-fallback');
  } finally {
    if (prevStravaSecret === undefined) delete process.env.STRAVA_STATE_SECRET;
    else process.env.STRAVA_STATE_SECRET = prevStravaSecret;
    if (prevIntegrationSecret === undefined) delete process.env.INTEGRATION_TOKEN_SECRET;
    else process.env.INTEGRATION_TOKEN_SECRET = prevIntegrationSecret;
  }

  // 3. Intervals.icu bulk event payload builder (.zwo XML attachment)
  const bulk = mod.buildIntervalsBulkEventsPayload('cycle-12w', [
    {
      date: '2026-12-08',
      name: 'Sweet Spot L1',
      description: '3x8m @ 90% FTP',
      isIndoor: true,
      zwoXml: '<workout_file/>',
    },
  ]);
  assert.equal(bulk.length, 1);
  assert.equal(bulk[0].external_id, 'wattflow:cycle-12w:2026-12-08');
  assert.equal(bulk[0].type, 'VirtualRide');
  assert.equal(bulk[0].filename, 'wattflow-2026-12-08.zwo');

  // 4. Intervals.icu activity & wellness normalization (Strava exclusion + device_watts guard)
  const skippedStrava = mod.normalizeIntervalsActivity({
    id: 'strava-99',
    source: 'STRAVA',
    type: 'Ride',
    start_date_local: '2026-12-05T06:00:00',
    moving_time: 3600,
    device_watts: true,
    icu_average_watts: 210,
  });
  assert.equal(skippedStrava, null, 'Must never import Strava-sourced activities via Intervals');

  const estimatedPowerRide = mod.normalizeIntervalsActivity({
    id: 'garmin-12',
    source: 'GARMIN',
    type: 'Ride',
    start_date_local: '2026-12-05T06:00:00',
    moving_time: 3600,
    device_watts: false,
    icu_average_watts: 240,
    average_heartrate: 145,
  });
  assert.equal(estimatedPowerRide?.has_power_meter, false);
  assert.equal(estimatedPowerRide?.avg_watts, null, 'Estimated watts must be stripped when device_watts !== true');

  const validIntervalsRide = mod.normalizeIntervalsActivity({
    id: 'wahoo-34',
    source: 'WAHOO',
    type: 'VirtualRide',
    start_date_local: '2026-12-05T19:00:00',
    name: 'MyWhoosh Sweet Spot',
    moving_time: 3300,
    elapsed_time: 3360,
    device_watts: true,
    icu_average_watts: 185,
    icu_weighted_avg_watts: 192,
    icu_training_load: 52,
    icu_intensity: 88,
    average_heartrate: 149,
    decoupling: 3.4,
  });
  assert.equal(validIntervalsRide?.source, 'intervals');
  assert.equal(validIntervalsRide?.has_power_meter, true);
  assert.equal(validIntervalsRide?.is_indoor, true);
  assert.equal(validIntervalsRide?.intensity_factor, 0.88);
  assert.equal(validIntervalsRide?.tss, 52);

  const well = mod.normalizeIntervalsWellness({
    id: '2026-12-06',
    restingHR: 54,
    hrv: 61.5,
    sleepSecs: 26400,
    sleepScore: 84,
  });
  assert.equal(well?.log_date, '2026-12-06');
  assert.equal(well?.hrv_rmssd, 61.5);
  assert.equal(well?.sleep_sec, 26400);

  // 5. Wahoo Cloud plan & workout normalization (precedence fix check)
  const wahooPlan = mod.buildWahooPlanPayload(
    {
      date: '2026-12-09',
      name: 'Endurance Spin',
      description: 'Steady Z2',
      isIndoor: true,
      blocks: [
        { kind: 'warmup', durationSec: 600, powerPctLow: 50, powerPctHigh: 65 },
        { kind: 'steady', durationSec: 1800, powerPctLow: 65, powerPctHigh: 72 },
      ],
    },
    220,
  );
  assert.equal(wahooPlan.steps.length, 2);
  assert.equal(wahooPlan.steps[0].intensity_type, 'power');

  const wahooNorm = mod.normalizeWahooWorkout(
    {
      id: 777,
      name: 'Wahoo Indoor Base',
      starts: '2026-12-05T07:00:00Z',
      workout_type_id: 12,
      workout_summary: {
        duration_active_accum: 2700,
        duration_total_accum: 2760,
        power_avg: 170,
        power_bike_np_last: 176,
        heart_rate_avg: 138,
      },
    },
    210,
  );
  assert.equal(wahooNorm?.moving_sec, 2700, 'Expected duration_active_accum without precedence bug');
  assert.equal(wahooNorm?.is_indoor, true);
  assert.equal(wahooNorm?.source, 'wahoo');

  // 6. Garmin Training API payload + Webhook normalizer
  const garminPayload = mod.buildGarminWorkoutPayload(
    {
      date: '2026-12-10',
      name: 'Over-Unders',
      description: '3x9m',
      isIndoor: false,
      blocks: [{ kind: 'work', durationSec: 540, powerPctLow: 95, powerPctHigh: 105 }],
    },
    220,
  );
  assert.equal(garminPayload.sport, 'CYCLING');
  assert.equal(garminPayload.workoutSegments[0].steps[0].targetType, 'POWER');

  const hookParsed = mod.normalizeGarminWebhookPayload({
    activities: [
      {
        userId: 'garmin-user-1',
        activityId: 9090,
        activityType: 'CYCLING',
        activityName: 'Saigon Morning',
        startTimeInSeconds: 1764914400,
        durationInSeconds: 5400,
        averagePowerInWatts: 185,
        averageHeartRateInBeatsPerMinute: 146,
      },
    ],
    dailies: [{ userId: 'garmin-user-1', calendarDate: '2026-12-06', restingHeartRateInBeatsPerMinute: 55 }],
    hrv: [{ userId: 'garmin-user-1', calendarDate: '2026-12-06', lastNightAvg: 48.2 }],
    sleeps: [{ userId: 'garmin-user-1', calendarDate: '2026-12-06', durationInSeconds: 25200 }],
  });
  assert.equal(hookParsed.activities.length, 1);
  assert.equal(hookParsed.activities[0].row.source, 'garmin');
  assert.equal(hookParsed.wellness.length, 3);

  // 7. Strava 7-day pagination guard + real power-meter & kJ extraction

  const pageCalls = [];
  const mockFetch = async (url) => {
    const parsedUrl = new URL(url);
    const pageNum = Number(parsedUrl.searchParams.get('page') || '1');
    pageCalls.push(pageNum);
    if (pageNum === 1) {
      const page1 = Array.from({ length: 50 }, (_, idx) => ({
        id: 1000 + idx,
        sport_type: idx === 0 ? 'Run' : 'Ride',
        start_date_local: '2026-12-06T05:30:00Z',
        moving_time: 3600,
        device_watts: true,
        average_watts: 190,
        weighted_average_watts: 205,
        kilojoules: 684,
      }));
      return new Response(JSON.stringify(page1), { status: 200 });
    }
    if (pageNum === 2) {
      return new Response(
        JSON.stringify([
          {
            id: 2001,
            sport_type: 'VirtualRide',
            trainer: true,
            start_date_local: '2026-12-05T19:00:00Z',
            moving_time: 2700,
            device_watts: false,
            average_watts: 250,
            kilojoules: 675,
            average_heartrate: 148,
            max_heartrate: 171,
            total_elevation_gain: 120,
            calories: 590,
          },
        ]),
        { status: 200 },
      );
    }
    return new Response(JSON.stringify([]), { status: 200 });
  };

  const stravaWin = await mod.fetchStravaCyclingActivitiesWindow('tok-1', 1764800000, mockFetch);
  assert.equal(stravaWin.ok, true);
  assert.deepEqual(pageCalls, [1, 2], 'Should paginate cleanly until page < 50');
  assert.equal(stravaWin.activities.length, 50, 'Should filter out Run activity from page 1 + include page 2 VirtualRide');

  const expiresIso = '2026-12-14T00:00:00.000Z';
  const mappedRealPm = mod.mapStravaSummaryToTransientActivity(
    {
      id: 3001,
      name: 'Saigon Sunrise Tempo',
      sport_type: 'Ride',
      start_date_local: '2026-12-06T05:30:00',
      moving_time: 5400,
      elapsed_time: 5520,
      distance: 45200,
      total_elevation_gain: 215,
      device_watts: true,
      average_watts: 195,
      weighted_average_watts: 212,
      max_watts: 540,
      kilojoules: 1053,
      average_heartrate: 151,
      max_heartrate: 176,
    },
    expiresIso,
  );
  assert.ok(mappedRealPm);
  assert.equal(mappedRealPm.transientActivity.hasPowerMeter, true);
  assert.equal(mappedRealPm.transientActivity.normalizedPower, 212);
  assert.equal(mappedRealPm.transientActivity.kilojoules, 1053);
  assert.equal(mappedRealPm.logFields.calories, 1053);
  assert.equal(mappedRealPm.transientActivity.stravaTransientExpiresAt, expiresIso);

  const mappedEstimatedPm = mod.mapStravaSummaryToTransientActivity(
    stravaWin.activities[stravaWin.activities.length - 1],
    expiresIso,
  );
  assert.ok(mappedEstimatedPm);
  assert.equal(mappedEstimatedPm.transientActivity.hasPowerMeter, false);
  assert.equal(mappedEstimatedPm.transientActivity.avgWatts, null, 'Must strip estimated watts when device_watts !== true');
  assert.equal(mappedEstimatedPm.transientActivity.kilojoules, null, 'Must strip estimated kJ when device_watts !== true');
  assert.equal(mappedEstimatedPm.logFields.calories, 590);

  console.log('test-cloud-connectors PASS (AES-GCM, PKCE, Strava 7d pagination, Intervals, Wahoo, Garmin & Webhooks verified)');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
