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
    `export { enrichGarminActivityRowWithFtp, ensureFreshGarminToken, pushGarminWorkoutsWithRetry } from ${JSON.stringify(path.join(root, 'api/garmin.ts'))};`,
    `export { ensureFreshWahooToken, fetchWahooWorkoutsWithRetry, pushWahooPlansWithRetry } from ${JSON.stringify(path.join(root, 'api/wahoo.ts'))};`,
    `export { isEmptySwaps } from ${JSON.stringify(path.join(root, 'api/bootstrap.ts'))};`,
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

  // 8. Garmin token refresh (<5m expiry), 401 push retry & webhook FTP TSS enrichment
  const createMockConnAdmin = (initialRow) => {
    const row = initialRow ? { ...initialRow } : null;
    let lastUpdate = null;
    return {
      getRow: () => row,
      getLastUpdate: () => lastUpdate,
      from(table) {
        assert.equal(table, 'provider_connections');
        return {
          select() {
            const q = {
              eq() {
                return q;
              },
              async maybeSingle() {
                return { data: row ? { ...row } : null, error: null };
              },
            };
            return q;
          },
          update(patch) {
            lastUpdate = patch;
            if (row) Object.assign(row, patch);
            let eqCount = 0;
            const updater = {
              eq() {
                eqCount += 1;
                if (eqCount >= 2) return Promise.resolve({ error: null });
                return updater;
              },
            };
            return updater;
          },
        };
      },
    };
  };

  const prevTokenEnv = process.env.INTEGRATION_TOKEN_SECRET;
  try {
    process.env.INTEGRATION_TOKEN_SECRET = 'mock-connector-test-cipher-suite-123456';
    const baseNow = 1765000000;

    // 8a. Fresh token (>300s left) skips OAuth refresh
    const freshGarminAdmin = createMockConnAdmin({
      access_token_enc: mod.encryptSecret('garmin-live-tok'),
      refresh_token_enc: mod.encryptSecret('garmin-ref-1'),
      expires_at: baseNow + 900,
    });
    let garminOAuthCalls = 0;
    const garminFreshRes = await mod.ensureFreshGarminToken(freshGarminAdmin, 'u-garmin', {
      nowSec: baseNow,
      clientId: 'g-cid',
      clientSecret: 'g-csec',
      fetchImpl: async () => {
        garminOAuthCalls += 1;
        throw new Error('Should not call OAuth endpoint when token has >5m left');
      },
    });
    assert.equal(garminFreshRes.refreshed, false);
    assert.equal(garminFreshRes.accessToken, 'garmin-live-tok');
    assert.equal(garminOAuthCalls, 0);

    // 8b. Expiring token (<=300s left) refreshes & persists rotated tokens
    const expiringGarminAdmin = createMockConnAdmin({
      access_token_enc: mod.encryptSecret('garmin-old-tok'),
      refresh_token_enc: mod.encryptSecret('garmin-old-ref'),
      expires_at: baseNow + 180,
    });
    const garminTokenRes = await mod.ensureFreshGarminToken(expiringGarminAdmin, 'u-garmin', {
      nowSec: baseNow,
      clientId: 'g-cid',
      clientSecret: 'g-csec',
      fetchImpl: async (url, init) => {
        assert.equal(url, 'https://diauth.garmin.com/di-oauth2-service/oauth/token');
        assert.equal(init?.method, 'POST');
        const params = new URLSearchParams(String(init?.body || ''));
        assert.equal(params.get('grant_type'), 'refresh_token');
        assert.equal(params.get('refresh_token'), 'garmin-old-ref');
        return new Response(
          JSON.stringify({
            access_token: 'garmin-new-tok',
            refresh_token: 'garmin-new-ref',
            expires_in: 3600,
          }),
          { status: 200 },
        );
      },
    });
    assert.equal(garminTokenRes.refreshed, true);
    assert.equal(garminTokenRes.accessToken, 'garmin-new-tok');
    assert.equal(mod.decryptSecret(expiringGarminAdmin.getRow().access_token_enc), 'garmin-new-tok');
    assert.equal(mod.decryptSecret(expiringGarminAdmin.getRow().refresh_token_enc), 'garmin-new-ref');
    assert.equal(expiringGarminAdmin.getLastUpdate().expires_at, baseNow + 3600);

    // 8c. Push workouts retries once on HTTP 401 after refreshing auth
    const garminPushAuthHeaders = [];
    let garminRefreshCount = 0;
    const garminPushRes = await mod.pushGarminWorkoutsWithRetry({
      ftpWatts: 250,
      accessToken: 'garmin-stale-tok',
      refreshAccessToken: async () => {
        garminRefreshCount += 1;
        return 'garmin-refreshed-tok';
      },
      workouts: [
        { date: '2026-12-11', name: 'Workout A', description: 'Z2', isIndoor: true },
        { date: '2026-12-12', name: 'Workout B', description: 'SS', isIndoor: false },
      ],
      fetchImpl: async (_url, init) => {
        const auth = String(init?.headers?.Authorization || '');
        garminPushAuthHeaders.push(auth);
        if (auth === 'Bearer garmin-stale-tok') {
          return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 });
        }
        return new Response(JSON.stringify({ workoutId: 1 }), { status: 200 });
      },
    });
    assert.equal(garminRefreshCount, 1);
    assert.equal(garminPushRes.retriedAuth, true);
    assert.equal(garminPushRes.pushedCount, 2);
    assert.deepEqual(garminPushAuthHeaders, [
      'Bearer garmin-stale-tok',
      'Bearer garmin-refreshed-tok',
      'Bearer garmin-refreshed-tok',
    ]);

    // 8d. Webhook power TSS/IF enrichment (power ride gets IF/TSS; HR-only stays null)
    const enrichedPower = mod.enrichGarminActivityRowWithFtp(hookParsed.activities[0].row, 250);
    assert.equal(enrichedPower.intensity_factor, 0.74);
    assert.equal(enrichedPower.tss, 82);
    assert.equal(enrichedPower.tss_source, 'power');

    const hrOnlyRow = {
      ...hookParsed.activities[0].row,
      avg_watts: null,
      normalized_power: null,
      has_power_meter: false,
      tss: null,
      intensity_factor: null,
      tss_source: 'hr_trimp',
    };
    const unchangedHr = mod.enrichGarminActivityRowWithFtp(hrOnlyRow, 250);
    assert.equal(unchangedHr.intensity_factor, null);
    assert.equal(unchangedHr.tss, null);
    assert.equal(unchangedHr.tss_source, 'hr_trimp');

    // 9. Wahoo per_page=50 sync 401 refresh-and-retry & plan push 401 retry
    const expiringWahooAdmin = createMockConnAdmin({
      access_token_enc: mod.encryptSecret('wahoo-old-tok'),
      refresh_token_enc: mod.encryptSecret('wahoo-old-ref'),
      expires_at: baseNow + 60,
    });
    const wahooTokRes = await mod.ensureFreshWahooToken('u-wahoo', {
      admin: expiringWahooAdmin,
      nowSec: baseNow,
      clientId: 'w-cid',
      clientSecret: 'w-csec',
      fetchImpl: async (url) => {
        assert.equal(url, 'https://api.wahooligan.com/oauth/token');
        return new Response(
          JSON.stringify({
            access_token: 'wahoo-new-tok',
            refresh_token: 'wahoo-new-ref',
            expires_in: 7200,
          }),
          { status: 200 },
        );
      },
    });
    assert.equal(wahooTokRes.refreshed, true);
    assert.equal(wahooTokRes.accessToken, 'wahoo-new-tok');
    assert.equal(mod.decryptSecret(expiringWahooAdmin.getRow().access_token_enc), 'wahoo-new-tok');
    assert.equal(mod.decryptSecret(expiringWahooAdmin.getRow().refresh_token_enc), 'wahoo-new-ref');

    const seenWahooUrls = [];
    let wahooSyncRefreshes = 0;
    const wahooSyncRes = await mod.fetchWahooWorkoutsWithRetry({
      accessToken: 'wahoo-stale',
      refreshAccessToken: async () => {
        wahooSyncRefreshes += 1;
        return 'wahoo-refreshed';
      },
      fetchImpl: async (url, init) => {
        seenWahooUrls.push(String(url));
        if (init?.headers?.Authorization === 'Bearer wahoo-stale') {
          return new Response('unauthorized', { status: 401 });
        }
        return new Response(JSON.stringify({ workouts: [] }), { status: 200 });
      },
    });
    assert.equal(wahooSyncRefreshes, 1);
    assert.equal(wahooSyncRes.retriedAuth, true);
    assert.equal(wahooSyncRes.resp.status, 200);
    assert.equal(wahooSyncRes.accessToken, 'wahoo-refreshed');
    assert.deepEqual(seenWahooUrls, [
      'https://api.wahooligan.com/v1/workouts?per_page=50',
      'https://api.wahooligan.com/v1/workouts?per_page=50',
    ]);

    let wahooPlanRefreshes = 0;
    const wahooPlanRes = await mod.pushWahooPlansWithRetry({
      ftpWatts: 220,
      accessToken: 'wahoo-stale-plan',
      refreshAccessToken: async () => {
        wahooPlanRefreshes += 1;
        return 'wahoo-plan-fresh';
      },
      workouts: [{ date: '2026-12-13', name: 'Group Surge', description: '30/90', isIndoor: false }],
      fetchImpl: async (url, init) => {
        assert.equal(url, 'https://api.wahooligan.com/v1/plans');
        if (init?.headers?.Authorization === 'Bearer wahoo-stale-plan') {
          return new Response('unauthorized', { status: 401 });
        }
        return new Response(JSON.stringify({ id: 42 }), { status: 200 });
      },
    });
    assert.equal(wahooPlanRefreshes, 1);
    assert.equal(wahooPlanRes.retriedAuth, true);
    assert.equal(wahooPlanRes.pushedCount, 1);

    // 10. Intervals.icu planned workout calendar pull normalizer (for MyWhoosh <-> Intervals sync)
    const skippedWattFlowEcho = mod.normalizeIntervalsPlannedEvent({
      id: 910,
      category: 'WORKOUT',
      type: 'VirtualRide',
      external_id: 'wattflow:cycle-12w:2026-12-08',
      start_date_local: '2026-12-08T00:00:00',
      name: 'WattFlow Echo',
    });
    assert.equal(skippedWattFlowEcho, null, 'Must skip WattFlow own pushed calendar events');

    const skippedRunPlan = mod.normalizeIntervalsPlannedEvent({
      id: 911,
      category: 'WORKOUT',
      type: 'Run',
      start_date_local: '2026-12-08T00:00:00',
      name: 'Easy Jog',
    });
    assert.equal(skippedRunPlan, null, 'Must skip non-cycling workout events');

    const structuredIntervalsPlan = mod.normalizeIntervalsPlannedEvent(
      {
        id: 912,
        category: 'WORKOUT',
        type: 'VirtualRide',
        start_date_local: '2026-12-09T00:00:00',
        name: 'MyWhoosh SS Builder',
        description: 'Synced from MyWhoosh via Intervals',
        workout_doc: {
          ftp: 220,
          steps: [
            { duration: 600, warmup: true, power: { start: 50, end: 70, units: '%ftp' }, cadence: { value: 90 } },
            {
              reps: 2,
              steps: [
                { duration: 600, power: { value: 90, units: '%ftp' }, cadence: { value: 88 } },
                { duration: 180, power: { value: 55, units: '%ftp' } },
              ],
            },
            { duration: 480, cooldown: true, power: { start: 60, end: 45, units: '%ftp' } },
          ],
        },
      },
      220,
    );
    assert.ok(structuredIntervalsPlan);
    assert.equal(structuredIntervalsPlan.date, '2026-12-09');
    assert.equal(structuredIntervalsPlan.isIndoor, true);
    assert.equal(structuredIntervalsPlan.blocks.length, 6);
    assert.equal(structuredIntervalsPlan.durationMin, 44);
    assert.ok(structuredIntervalsPlan.plannedTss > 0 && structuredIntervalsPlan.plannedIf > 0.7);

    const summaryOnlyIntervalsPlan = mod.normalizeIntervalsPlannedEvent(
      {
        id: 913,
        category: 'WORKOUT',
        type: 'Ride',
        start_date_local: '2026-12-11T05:00:00',
        name: 'Group Tempo Ride',
        moving_time: 3600,
        icu_intensity: 80,
      },
      220,
    );
    assert.ok(summaryOnlyIntervalsPlan);
    assert.equal(summaryOnlyIntervalsPlan.isIndoor, false);
    assert.equal(summaryOnlyIntervalsPlan.blocks.length, 3);
    assert.equal(summaryOnlyIntervalsPlan.durationMin, 60);

    // Zero/missing duration steps inside workout_doc must be skipped; high-IF summary stays non-inverted
    const intervalsZeroAndHigh = mod.normalizeIntervalsPlannedEvent(
      {
        id: 914,
        category: 'WORKOUT',
        type: 'VirtualRide',
        start_date_local: '2026-12-12T00:00:00',
        name: 'Cue & Anaerobics',
        workout_doc: {
          ftp: 220,
          steps: [
            { text: 'Cadence drill cue only' },
            { duration: 0, power: { value: 90 } },
            { duration: 300, power: { value: 85, units: '%ftp' } },
          ],
        },
      },
      220,
    );
    assert.equal(intervalsZeroAndHigh?.blocks.length, 1, 'Cue-only/zero-duration steps must be ignored');

    const highIfSummary = mod.normalizeIntervalsPlannedEvent(
      {
        id: 915,
        category: 'WORKOUT',
        type: 'VirtualRide',
        start_date_local: '2026-12-13T00:00:00',
        name: 'Anaerobic Sprint Summary',
        moving_time: 2400,
        icu_intensity: 1.28,
      },
      220,
    );
    assert.ok(highIfSummary);
    assert.ok(
      highIfSummary.blocks.every((b) => b.powerPctLow <= b.powerPctHigh),
      'High-IF summary fallback must preserve powerPctLow <= powerPctHigh',
    );

    // api/bootstrap.ts isEmptySwaps preserves cycles that contain importedWorkouts
    assert.equal(mod.isEmptySwaps({ swappedPairs: [], rainOverrides: {} }), true);
    assert.equal(mod.isEmptySwaps({ swappedPairs: [], rainOverrides: {}, importedWorkouts: {} }), true);
    assert.equal(
      mod.isEmptySwaps({ swappedPairs: [], rainOverrides: {}, importedWorkouts: { '2026-12-10': { id: 'x' } } }),
      false,
    );
  } finally {
    if (prevTokenEnv === undefined) delete process.env.INTEGRATION_TOKEN_SECRET;
    else process.env.INTEGRATION_TOKEN_SECRET = prevTokenEnv;
  }

  console.log('test-cloud-connectors PASS (AES-GCM, PKCE, Strava 7d, Intervals, Wahoo, Garmin & Webhooks verified)');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
