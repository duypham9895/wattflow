import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { FitBaseType, FitEncoder } from 'fit-file-parser/encoder';

const root = process.cwd();
const cacheDir = path.join(root, 'node_modules', '.cache');
fs.mkdirSync(cacheDir, { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(cacheDir, 'wf-engine-test-'));
const entryFile = path.join(tmpDir, 'entry.ts');
const bundleFile = path.join(tmpDir, 'bundle.mjs');

fs.writeFileSync(
  entryFile,
  `
export * from ${JSON.stringify(path.join(root, 'src/utils/physiology.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/workoutBlocks.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/workoutExport.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/rideAnalytics.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/fitImporter.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/diagnostics.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/mywhooshImport.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/icsExport.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/i18n/en.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/data/workoutLibrary.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/data/cycleGenerator.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/store/storageMigration.ts'))};
export { parseRouteFromUrl, buildPathForRoute, resolveInitialRoute } from ${JSON.stringify(path.join(root, 'src/lib/router.ts'))};
`,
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

  // 1. Coggan 7 Power Zones + closed 94% FTP gap
  const zones = mod.POWER_ZONES;
  assert.equal(zones.length, 8, 'Expected Z1..Z7 + SS = 8 zones');
  assert.deepEqual(
    zones.map((z) => z.id),
    ['Z1', 'Z2', 'Z3', 'SS', 'Z4', 'Z5', 'Z6', 'Z7'],
  );
  const ss = zones.find((z) => z.id === 'SS');
  const z4 = zones.find((z) => z.id === 'Z4');
  assert.equal(ss.maxPct, 94, 'Sweet Spot should reach 94% so 94% FTP is not orphaned');
  assert.equal(z4.minPct, 95);

  // 2. Progressive WorkoutBlock[] + Endurance 12w cycle generation
  const profile = {
    ...mod.DEFAULT_USER_PROFILE,
    lthr: 170,
    restingHr: 52,
    maxHr: 190,
    weeklyDays: [1, 2, 4, 6, 7],
  };
  const cycle = mod.createCycleRecord({
    id: 'test-endurance',
    type: 'endurance_build_12w',
    startDate: '2026-12-07',
    startWeightKg: 74,
    targetWeightKg: 74,
  });
  const weeks = mod.generateCycle(profile, cycle, '2026-12-07');
  assert.equal(weeks.length, 12);
  const firstRide = weeks[0].days.find((d) => d.type !== 'rest');
  assert.ok(firstRide.plannedBlocks && firstRide.plannedBlocks.length >= 3);
  assert.ok(firstRide.plannedTss > 0 && firstRide.plannedIf > 0);

  const ssL1 = mod.buildWorkoutBlocks({
    archetype: 'sweet_spot',
    durationMin: 70,
    weekNumber: 1,
    isDeload: false,
    baselineVolume: 'moderate',
  });
  const ssL3 = mod.buildWorkoutBlocks({
    archetype: 'sweet_spot',
    durationMin: 70,
    weekNumber: 7,
    isDeload: false,
    baselineVolume: 'moderate',
  });
  const workSecL1 = ssL1.blocks.filter((b) => b.kind === 'work').reduce((s, b) => s + b.durationSec, 0);
  const workSecL3 = ssL3.blocks.filter((b) => b.kind === 'work').reduce((s, b) => s + b.durationSec, 0);
  assert.ok(workSecL3 > workSecL1, `Expected SS L3 TiZ (${workSecL3}s) > L1 (${workSecL1}s)`);

  const thrL4 = mod.buildWorkoutBlocks({
    archetype: 'threshold',
    durationMin: 70,
    weekNumber: 10,
    isDeload: false,
    baselineVolume: 'moderate',
  });
  assert.ok(thrL4.summaryText.includes('Over-Under'), 'Expected L4 threshold to prescribe Over-Unders');

  const vo2L4 = mod.buildWorkoutBlocks({
    archetype: 'vo2max',
    durationMin: 60,
    weekNumber: 10,
    isDeload: false,
    baselineVolume: 'moderate',
  });
  assert.ok(vo2L4.summaryText.includes('30/15s'), 'Expected L4 VO2max to prescribe 30/15s micro-intervals');

  // 3. .ZWO & .ERG / .MRC export
  const zwo = mod.buildZwoContent({
    name: 'Sweet Spot & Over-Under',
    description: 'Progressive block <test>',
    blocks: ssL1.blocks,
  });
  assert.ok(zwo.includes('<workout_file>'));
  assert.ok(zwo.includes('Sweet Spot &amp; Over-Under'));
  assert.ok(zwo.includes('<Warmup') && zwo.includes('<SteadyState') && zwo.includes('<Cooldown'));

  const erg = mod.buildErgContent({
    name: 'Sweet Spot',
    description: 'Erg export',
    blocks: ssL1.blocks,
    ftpWatts: 250,
  });
  assert.equal(erg.ext, 'erg');
  assert.ok(erg.content.includes('MINUTES WATTS') && erg.content.includes('FTP = 250'));

  const mrc = mod.buildErgContent({
    name: 'Sweet Spot',
    description: 'Mrc fallback',
    blocks: ssL1.blocks,
    ftpWatts: null,
  });
  assert.equal(mrc.ext, 'mrc');
  assert.ok(mrc.content.includes('MINUTES PERCENT'));

  // 4. NP, Peaks, Pw:HR Decoupling, Banister TRIMP & Deduplication
  const steadyWatts = new Array(3600).fill(200);
  const steadyHr = new Array(3600).fill(140);
  assert.equal(mod.computeNormalizedPower(steadyWatts), 200);
  const steadyDec = mod.computeAerobicDecoupling(steadyWatts, steadyHr, 280);
  assert.equal(steadyDec.aerobicDecouplingPct, 0);

  const driftingHr = [
    ...new Array(1800).fill(135),
    ...new Array(1800).fill(158),
  ];
  const driftDec = mod.computeAerobicDecoupling(steadyWatts, driftingHr, 280);
  assert.ok(driftDec.aerobicDecouplingPct > 10, `Expected >10% drift, got ${driftDec.aerobicDecouplingPct}`);

  const peakStream = [
    ...new Array(300).fill(260),
    ...new Array(10).fill(700),
    ...new Array(900).fill(220),
  ];
  const peaks = mod.computePowerPeaks(peakStream);
  assert.equal(peaks.s5, 700);
  assert.ok(peaks.m5 >= 260);
  assert.ok(peaks.m20 >= 220);

  const trimpAtLthr = mod.computeBanisterTrimpTssEquiv({
    durationMin: 60,
    avgHr: 170,
    restingHr: 52,
    maxHr: 190,
    lthr: 170,
    gender: 'male',
  });
  assert.ok(trimpAtLthr >= 98 && trimpAtLthr <= 102, `Expected ~100 TRIMP TSS at LTHR, got ${trimpAtLthr}`);

  const stravaRide = {
    id: 'strava-1',
    source: 'strava',
    externalId: 'strava:99',
    name: 'Morning Ride',
    startTimeIso: '2026-12-01T05:30:00Z',
    workoutDate: '2026-12-01',
    isIndoor: false,
    durationSec: 3600,
    movingSec: 3500,
    hasPowerMeter: false,
    tss: 55,
    tssSource: 'hr_trimp',
  };
  const fitRide = {
    ...stravaRide,
    id: 'fit-1',
    source: 'fit_file',
    externalId: undefined,
    startTimeIso: '2026-12-01T05:30:30Z',
    hasPowerMeter: true,
    avgWatts: 190,
    normalizedPower: 202,
    peaks: { s5: 620, m1: 360, m5: 280, m20: 235 },
    tss: 72,
    tssSource: 'power',
  };
  const dedup1 = mod.deduplicateActivities([stravaRide], [fitRide]);
  assert.equal(dedup1.merged.length, 1);
  assert.equal(dedup1.replacedCount, 1, 'Expected richer .FIT ride to replace Strava summary');
  assert.equal(dedup1.merged[0].source, 'fit_file');

  // 5. Parsers: TCX, GPX & real binary .FIT round-trip
  const tcxSample = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase><Activities><Activity Sport="Biking"><Id>2026-12-01T05:00:00Z</Id><Lap><Track>
  <Trackpoint><Time>2026-12-01T05:00:00Z</Time><HeartRateBpm><Value>140</Value></HeartRateBpm><Watts>190</Watts></Trackpoint>
  <Trackpoint><Time>2026-12-01T05:00:35Z</Time><HeartRateBpm><Value>145</Value></HeartRateBpm><Watts>200</Watts></Trackpoint>
  <Trackpoint><Time>2026-12-01T05:01:10Z</Time><HeartRateBpm><Value>148</Value></HeartRateBpm><Watts>210</Watts></Trackpoint>
</Track></Lap></Activity></Activities></TrainingCenterDatabase>`;
  const tcxAct = mod.parseTcxString(tcxSample, 'morning-road.tcx', profile, 220);
  assert.equal(tcxAct.source, 'tcx_file');
  assert.equal(tcxAct.hasPowerMeter, true);
  assert.ok(tcxAct.avgHr > 130);

  const gpxSample = `<?xml version="1.0" encoding="UTF-8"?>
<gpx><trk><name>Saigon Z2 Loop</name><trkseg>
  <trkpt lat="10.77" lon="106.70"><ele>5</ele><time>2026-12-02T05:00:00Z</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>138</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>
  <trkpt lat="10.78" lon="106.71"><ele>7</ele><time>2026-12-02T05:05:00Z</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>142</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>
</trkseg></trk></gpx>`;
  const gpxAct = mod.parseGpxString(gpxSample, 'saigon.gpx', profile, 220);
  assert.equal(gpxAct.source, 'gpx_file');
  assert.equal(gpxAct.hasPowerMeter, false);
  assert.equal(gpxAct.tssSource, 'hr_trimp');

  // Binary .FIT encode -> decode round-trip via fit-file-parser
  const enc = new FitEncoder();
  const baseFitEpoch = FitEncoder.toFitTimestamp(new Date('2026-12-03T12:00:00Z'));
  enc.writeMessage(0, [
    { number: 0, size: 1, baseType: FitBaseType.Enum, value: 4 },
    { number: 1, size: 2, baseType: FitBaseType.Uint16, value: 1 },
    { number: 4, size: 4, baseType: FitBaseType.Uint32, value: baseFitEpoch },
  ], 0);
  for (let s = 0; s < 90; s += 1) {
    enc.writeMessage(20, [
      { number: 253, size: 4, baseType: FitBaseType.Uint32, value: baseFitEpoch + s },
      { number: 3, size: 1, baseType: FitBaseType.Uint8, value: 145 },
      { number: 4, size: 1, baseType: FitBaseType.Uint8, value: 90 },
      { number: 7, size: 2, baseType: FitBaseType.Uint16, value: 210 },
    ], 1);
  }
  enc.writeMessage(18, [
    { number: 253, size: 4, baseType: FitBaseType.Uint32, value: baseFitEpoch + 90 },
    { number: 2, size: 4, baseType: FitBaseType.Uint32, value: baseFitEpoch },
    { number: 5, size: 1, baseType: FitBaseType.Enum, value: 2 },
    { number: 6, size: 1, baseType: FitBaseType.Enum, value: 6 },
    { number: 7, size: 4, baseType: FitBaseType.Uint32, value: 90000 },
    { number: 8, size: 4, baseType: FitBaseType.Uint32, value: 90000 },
    { number: 16, size: 1, baseType: FitBaseType.Uint8, value: 145 },
    { number: 20, size: 2, baseType: FitBaseType.Uint16, value: 210 },
  ], 2);
  const fitUint8 = enc.close();
  const fitBuf = fitUint8.buffer.slice(fitUint8.byteOffset, fitUint8.byteOffset + fitUint8.byteLength);
  const fitAct = await mod.parseFitArrayBuffer(fitBuf, 'mywhoosh-sweetspot.fit', profile, 220);
  assert.equal(fitAct.source, 'fit_file');
  assert.equal(fitAct.isIndoor, true);
  assert.equal(fitAct.hasPowerMeter, true);
  assert.equal(fitAct.normalizedPower, 210);

  // 6. Diagnostics Engine checks
  const todayIso = '2026-12-06';
  const sparseDiag = mod.runRiderDiagnostics({
    activities: [],
    logs: {},
    weeks,
    profile,
    latestFtp: 200,
    currentWeightKg: 74,
    activeCycle: cycle,
    todayIso,
  });
  assert.equal(sparseDiag.confidenceLevel, 'none');
  assert.equal(sparseDiag.gaps[0].id, 'need_data');

  // Build 28 days of grey-zone rides + puncheur power profile + consecutive high fatigue
  const greyActivities = [];
  for (let d = 0; d < 28; d += 2) {
    const dt = new Date(Date.parse('2026-11-08T00:00:00Z') + d * 86_400_000).toISOString().slice(0, 10);
    greyActivities.push({
      id: `g-${d}`,
      source: 'fit_file',
      name: 'Grey Zone Tempo',
      startTimeIso: `${dt}T05:30:00Z`,
      workoutDate: dt,
      isIndoor: false,
      durationSec: 3600,
      movingSec: 3600,
      hasPowerMeter: true,
      avgWatts: 185,
      normalizedPower: 192,
      tss: 75,
      tssSource: 'power',
      intensityFactor: 0.86,
      physZoneSec: { z1: 600, z2: 2800, z3: 200 },
      peaks: { s5: 780, m1: 420, m5: 300, m20: 215 },
    });
  }
  const puncheurDiag = mod.runRiderDiagnostics({
    activities: greyActivities,
    logs: {
      [`${cycle.id}:2026-12-06`]: { cycleId: cycle.id, workoutDate: '2026-12-06', completed: true, fatigue: 5, checklist: {} },
      [`${cycle.id}:2026-12-05`]: { cycleId: cycle.id, workoutDate: '2026-12-05', completed: true, fatigue: 4, checklist: {} },
    },
    weeks,
    profile,
    latestFtp: 200,
    currentWeightKg: 74,
    activeCycle: cycle,
    todayIso,
  });
  assert.equal(puncheurDiag.readiness, 'red');
  assert.equal(puncheurDiag.tid.greyZoneTrapped, true);
  assert.equal(puncheurDiag.powerProfile.phenotype, 'puncheur_sprinter');
  assert.ok(puncheurDiag.gaps.some((g) => g.id === 'readiness_gate'));
  assert.ok(puncheurDiag.gaps.some((g) => g.id === 'grey_zone_trap'));

  // Diesel phenotype check
  const dieselActs = [{
    ...greyActivities[0],
    peaks: { s5: 620, m1: 330, m5: 290, m20: 270 },
    physZoneSec: { z1: 3000, z2: 400, z3: 200 },
  }];
  const dieselDiag = mod.runRiderDiagnostics({
    activities: dieselActs,
    logs: {},
    weeks,
    profile,
    latestFtp: 260,
    currentWeightKg: 74,
    activeCycle: cycle,
    todayIso,
  });
  assert.equal(dieselDiag.powerProfile.phenotype, 'diesel_tt');

  // Binary .FIT Workout export -> FitParser round-trip verification
  const fitWorkoutBytes = await mod.buildFitWorkoutBytes({
    name: 'Sweet Spot L1',
    blocks: ssL1.blocks,
    ftpWatts: 220,
  });
  assert.ok(fitWorkoutBytes.byteLength > 60, 'Expected non-empty binary FIT workout payload');
  const fitWorkoutBuf = fitWorkoutBytes.buffer.slice(
    fitWorkoutBytes.byteOffset,
    fitWorkoutBytes.byteOffset + fitWorkoutBytes.byteLength,
  );
  const { default: FitParser } = await import('fit-file-parser');
  const parsedWorkout = await new FitParser({ force: true, mode: 'list' }).parseAsync(fitWorkoutBuf);
  assert.equal(parsedWorkout.file_ids?.[0]?.type, 'workout');
  assert.equal(parsedWorkout.messages?.workout?.[0]?.sport, 'cycling');
  assert.equal(parsedWorkout.messages?.workout_step?.length, ssL1.blocks.length);

  // Deduplication priority verification (.FIT > Garmin > Wahoo > Intervals > .TCX > Strava)
  const wahooDup = { ...stravaRide, id: 'wahoo-1', source: 'wahoo', externalId: 'wahoo:1', hasPowerMeter: true, tss: 70 };
  const garminDup = { ...stravaRide, id: 'garmin-1', source: 'garmin', externalId: 'garmin:1', hasPowerMeter: true, tss: 71 };
  const tierDedupe = mod.deduplicateActivities([wahooDup], [garminDup]);
  assert.equal(tierDedupe.replacedCount, 1);
  assert.equal(tierDedupe.merged[0].source, 'garmin');

  // Wellness HRV/RHR readiness escalation verification
  const wellHistory = [];
  for (let d = 10; d >= 1; d -= 1) {
    wellHistory.push({
      date: `2026-11-${String(30 - d).padStart(2, '0')}`,
      hrvRmssd: 68,
      restingHr: 51,
      sleepSec: 27000,
      source: 'intervals',
    });
  }
  wellHistory.push({
    date: todayIso,
    hrvRmssd: 48, // -29% drop from 68 ms baseline
    restingHr: 59, // +8 bpm spike
    sleepSec: 19800,
    source: 'intervals',
  });
  const wellDiag = mod.runRiderDiagnostics({
    activities: [],
    wellnessHistory: wellHistory,
    logs: {},
    weeks,
    profile,
    latestFtp: 220,
    currentWeightKg: 74,
    activeCycle: cycle,
    todayIso,
  });
  assert.equal(wellDiag.wellness.status, 'alert');
  assert.equal(wellDiag.readiness, 'yellow');
  assert.ok(wellDiag.wellness.hrvDeltaPct !== null && wellDiag.wellness.hrvDeltaPct <= -20);

  // Expired Strava TTL purge check
  const sanitized = mod.sanitizeRideActivities([
    {
      ...stravaRide,
      stravaTransientExpiresAt: '2020-01-01T00:00:00.000Z',
    },
    fitRide,
  ]);
  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].id, 'fit-1');

  // 7. D08 Periodized Nutrition (Boer FFM >= 30 kcal/kg RED-S floor, plannedBlocks kJ, 90m Long Ride & Tempo tiers, measured rest-day ride protection)
  const maleFfm = mod.estimateLeanBodyMassKg(74, 173, 'male');
  const femaleFfm = mod.estimateLeanBodyMassKg(56, 162, 'female');
  assert.ok(maleFfm >= 54 && maleFfm <= 60, `Expected realistic male FFM, got ${maleFfm}`);
  assert.ok(femaleFfm >= 40 && femaleFfm <= 46, `Expected realistic female FFM, got ${femaleFfm}`);
  // Extreme anthropometric Boer clamping ([42%/48%, 90%] of weight) + non-finite NaN safety
  const tallLightFemaleFfm = mod.estimateLeanBodyMassKg(42, 180, 'female');
  assert.ok(
    tallLightFemaleFfm <= Number((42 * 0.9).toFixed(1)) && tallLightFemaleFfm >= Number((42 * 0.42).toFixed(1)),
  );
  const heavyMaleFfm = mod.estimateLeanBodyMassKg(110, 170, 'male');
  assert.ok(
    heavyMaleFfm >= Number((110 * 0.48).toFixed(1)) && heavyMaleFfm <= Number((110 * 0.9).toFixed(1)),
  );
  const nanGuardFfm = mod.estimateLeanBodyMassKg(Number.NaN, Number.NaN, 'male');
  assert.ok(Number.isFinite(nanGuardFfm) && nanGuardFfm > 40, `Expected finite FFM fallback on NaN, got ${nanGuardFfm}`);

  // Tier classification edge cases
  assert.equal(mod.classifyDayFuelingTier({ type: 'rest', archetype: 'rest_wed', durationMin: 15, powerZones: [] }), 'rest');
  assert.equal(mod.classifyDayFuelingTier({ type: 'outdoor', archetype: 'outdoor_sat_long', durationMin: 90, isDeload: false, powerZones: ['Z2'] }), 'long_ride');
  assert.equal(mod.classifyDayFuelingTier({ type: 'outdoor', archetype: 'gran_fondo_sat', durationMin: 80, isDeload: false, powerZones: ['Z2', 'Z3'] }), 'long_ride');
  assert.equal(mod.classifyDayFuelingTier({ type: 'outdoor', archetype: 'outdoor_sat_deload', durationMin: 95, isDeload: true, powerZones: ['Z2'] }), 'easy_z2');
  assert.equal(mod.classifyDayFuelingTier({ type: 'outdoor', archetype: 'outdoor_thu_tempo', durationMin: 55, isDeload: false, powerZones: ['Z2', 'Z3'] }), 'key_intensity');
  assert.equal(mod.classifyDayFuelingTier({ type: 'indoor', archetype: 'endurance_tue', durationMin: 50, isDeload: false, powerZones: ['Z2'], plannedIf: 0.8 }), 'key_intensity');

  // Structured plannedBlocks mechanical kJ beats peak-zone IF over-estimation
  const blockKcal = mod.estimateDayRideKcal({
    durationMin: 70,
    primaryZone: 'SS',
    ftpWatts: 220,
    weightKg: 74,
    plannedBlocks: ssL1.blocks,
  });
  const naiveZoneKcal = mod.estimateDayRideKcal({
    durationMin: 70,
    primaryZone: 'SS',
    ftpWatts: 220,
    weightKg: 74,
  });
  assert.ok(blockKcal > 400 && blockKcal < naiveZoneKcal, `Expected block-accurate kJ (${blockKcal}) < naive peak-zone estimate (${naiveZoneKcal})`);

  // Lean male climber (58kg/174cm): Boer FFM = 50.9kg -> 30*FFM = 1527 > 58*26 (1508)
  const leanClimberNut = mod.calcNutrition({
    weightKg: 58,
    heightCm: 174,
    birthYear: 1995,
    gender: 'male',
    cycleType: 'cut_8w',
    targetWeightKg: 55,
    totalWeeks: 8,
    startWeightKg: 58,
    neatLevel: 'sedentary',
    weeklyRideMinutes: 300,
    ftpWatts: 240,
  });
  assert.ok(leanClimberNut.dailyTiers.rest.estimatedEaKcalPerKgFfm >= 30.0);
  assert.ok(leanClimberNut.dailyTiers.rest.targetKcal >= Math.round(30 * leanClimberNut.dailyTiers.rest.estimatedFfmKg));

  // Unscheduled ride on a planned rest day (actualDayRideKcal = 900) must protect EA >= 30; corrupt 25,000 kJ spike clamps at 6,000
  const baseCutNut = mod.calcNutrition({
    weightKg: 74,
    heightCm: 173,
    birthYear: 1994,
    gender: 'male',
    cycleType: 'cut_12w',
    targetWeightKg: 68,
    totalWeeks: 12,
    startWeightKg: 74,
    neatLevel: 'moderate',
    weeklyRideMinutes: 300,
    ftpWatts: 220,
    referenceWeekDays: weeks[1].days,
  });
  assert.ok(
    baseCutNut.dailyTiers.rest.carbsG < baseCutNut.dailyTiers.easy_z2.carbsG &&
      baseCutNut.dailyTiers.easy_z2.carbsG < baseCutNut.dailyTiers.key_intensity.carbsG &&
      baseCutNut.dailyTiers.key_intensity.carbsG < baseCutNut.dailyTiers.long_ride.carbsG,
    'Expected strict 4-tier carb monotonicity using non-FTP-test referenceWeekDays',
  );
  // Passing Week 1 (with Ramp Test) must NOT invert easy_z2 > key_intensity
  const week1RefNut = mod.calcNutrition({
    weightKg: 74,
    heightCm: 173,
    birthYear: 1994,
    gender: 'male',
    cycleType: 'performance_12w',
    targetWeightKg: 74,
    totalWeeks: 12,
    startWeightKg: 74,
    neatLevel: 'moderate',
    weeklyRideMinutes: 300,
    ftpWatts: 220,
    referenceWeekDays: weeks[0].days,
  });
  assert.ok(
    week1RefNut.dailyTiers.key_intensity.targetKcal > week1RefNut.dailyTiers.easy_z2.targetKcal,
    'FTP test days must be excluded from key_intensity average so matrix never inverts',
  );

  const restUnscheduledRide = mod.calcDayFueling({
    nutrition: baseCutNut,
    weightKg: 74,
    heightCm: 173,
    gender: 'male',
    tier: 'rest',
    rideKcal: 0,
    actualDayRideKcal: 900,
    isCut: true,
  });
  assert.equal(restUnscheduledRide.rideKcal, 900);
  assert.ok(restUnscheduledRide.estimatedEaKcalPerKgFfm >= 30.0);
  // Unscheduled 900 kJ ride must promote carb band so exercise calories fuel glycogen rather than spilling into fat
  assert.ok(
    restUnscheduledRide.carbsG >= 450 && restUnscheduledRide.fatG <= 75,
    `Expected unscheduled 900 kJ rest ride to prioritize carbs (${restUnscheduledRide.carbsG}g) over fat (${restUnscheduledRide.fatG}g)`,
  );

  // Heavy 2,500 kcal Gran Fondo expands carb ceiling up to ACSM 12 g/kg instead of spilling into excessive fat
  const epicFondo = mod.calcDayFueling({
    nutrition: baseCutNut,
    weightKg: 74,
    heightCm: 173,
    gender: 'male',
    tier: 'long_ride',
    rideKcal: 2500,
    isCut: false,
  });
  assert.ok(
    epicFondo.carbsG >= 750 && epicFondo.fatG <= 95,
    `Expected 2,500 kcal Gran Fondo to fuel primarily carbs (${epicFondo.carbsG}g) and moderate fat (${epicFondo.fatG}g)`,
  );

  const corruptSpikeDay = mod.calcDayFueling({
    nutrition: baseCutNut,
    weightKg: 74,
    heightCm: 173,
    gender: 'male',
    tier: 'long_ride',
    rideKcal: 900,
    actualDayRideKcal: 25000,
    isCut: true,
  });
  assert.equal(corruptSpikeDay.rideKcal, 6000);
  assert.ok(corruptSpikeDay.carbsG >= 800, 'Clamped high burn must maximize ACSM carb replenishment');

  // Tight weekday/weekend caps & quick_30m rain overrides must never invert 4-tier hierarchy
  const tightCapProfile = { ...profile, weekdayCapMin: 35, weekendCapMin: 60 };
  const tightCycle = mod.createCycleRecord({
    id: 'tight-cap',
    type: 'endurance_build_12w',
    startDate: '2026-12-07',
    startWeightKg: 74,
    targetWeightKg: 74,
  });
  const tightWeeks = mod.generateCycle(tightCapProfile, tightCycle, '2026-12-07');
  const tightNut = mod.calcNutrition({
    weightKg: 74,
    heightCm: 173,
    birthYear: 1994,
    gender: 'male',
    cycleType: 'endurance_build_12w',
    targetWeightKg: 74,
    totalWeeks: 12,
    startWeightKg: 74,
    neatLevel: 'moderate',
    weeklyRideMinutes: 240,
    ftpWatts: 220,
    referenceWeekDays: tightWeeks[1].days,
  });
  assert.ok(
    tightNut.dailyTiers.rest.targetKcal < tightNut.dailyTiers.easy_z2.targetKcal &&
      tightNut.dailyTiers.easy_z2.targetKcal < tightNut.dailyTiers.key_intensity.targetKcal &&
      tightNut.dailyTiers.key_intensity.targetKcal < tightNut.dailyTiers.long_ride.targetKcal,
    'Tight weekday/weekend cap week must preserve strict 4-tier calorie monotonicity',
  );

  const highVolCapProfile = { ...profile, baselineVolume: 'high', weekdayCapMin: 85, weekendCapMin: 90 };
  const highVolCycle = mod.createCycleRecord({
    id: 'high-vol-cap',
    type: 'performance_12w',
    startDate: '2026-12-07',
    startWeightKg: 74,
    targetWeightKg: 74,
  });
  const highVolWeeks = mod.generateCycle(highVolCapProfile, highVolCycle, '2026-12-07');
  const highVolNut = mod.calcNutrition({
    weightKg: 74,
    heightCm: 173,
    birthYear: 1994,
    gender: 'male',
    cycleType: 'performance_12w',
    targetWeightKg: 74,
    totalWeeks: 12,
    startWeightKg: 74,
    neatLevel: 'moderate',
    weeklyRideMinutes: 420,
    ftpWatts: 220,
    referenceWeekDays: highVolWeeks[1].days,
  });
  assert.ok(
    highVolNut.dailyTiers.easy_z2.targetKcal < highVolNut.dailyTiers.key_intensity.targetKcal &&
      highVolNut.dailyTiers.key_intensity.targetKcal < highVolNut.dailyTiers.long_ride.targetKcal,
    'High-volume 85m/90m cap week must preserve key_intensity < long_ride',
  );

  // RPE / HR fallback (ftpWatts === null) remains strictly monotonic and NaN-free
  const rpeNut = mod.calcNutrition({
    weightKg: 74,
    heightCm: 173,
    birthYear: 1994,
    gender: 'male',
    cycleType: 'cut_12w',
    targetWeightKg: 68,
    totalWeeks: 12,
    startWeightKg: 74,
    neatLevel: 'moderate',
    weeklyRideMinutes: 300,
    ftpWatts: null,
    referenceWeekDays: weeks[1].days,
  });
  assert.ok(
    rpeNut.dailyTiers.rest.carbsG < rpeNut.dailyTiers.easy_z2.carbsG &&
      rpeNut.dailyTiers.easy_z2.carbsG < rpeNut.dailyTiers.key_intensity.carbsG &&
      rpeNut.dailyTiers.key_intensity.carbsG < rpeNut.dailyTiers.long_ride.carbsG,
  );

  // 8. MyWhoosh Sync: JSON custom workouts, S3 wrapper, calendar tasks, .ZWO, .ERG/.MRC, cycle overrides & sanitization
  const mwCustomPayload = {
    workouts: [
      {
        Id: 991001,
        Name: 'MyWhoosh Arabian Sweet Spot',
        Description: 'UAE coach 3x10m SS block',
        Time: 3000,
        TSS: 58,
        IF: 0.84,
        WorkoutStepsArray: [
          { Id: 1, StepType: 'E_WarmUp', StartPower: 0.5, EndPower: 0.65, Time: 600, Rpm: 90 },
          { Id: 2, StepType: 'E_Normal', Power: 0.9, Time: 600, Rpm: 88 },
          { Id: 3, StepType: 'E_Normal', Power: 0.55, Time: 180, Rpm: 85 },
          { Id: 4, StepType: 'E_Normal', Power: 0.92, Time: 600, Rpm: 88 },
          { Id: 5, StepType: 'E_CoolDown', StartPower: 0.6, EndPower: 0.45, Time: 420, Rpm: 85 },
        ],
      },
    ],
  };
  const parsedMwJson = mod.parseMyWhooshWorkoutJson(mwCustomPayload, '2026-12-08');
  assert.equal(parsedMwJson.length, 1);
  assert.equal(parsedMwJson[0].name, 'MyWhoosh Arabian Sweet Spot');
  assert.equal(parsedMwJson[0].blocks.length, 5);
  assert.equal(parsedMwJson[0].blocks[4].kind, 'cooldown');
  assert.ok(parsedMwJson[0].blocks[4].powerPctLow <= parsedMwJson[0].blocks[4].powerPctHigh);
  assert.ok(parsedMwJson[0].plannedTss > 0 && parsedMwJson[0].plannedIf > 0.7);

  const taskEpochSec = Math.floor(Date.parse('2026-12-10T12:00:00Z') / 1000); // 19:00 +07:00
  const parsedMwTasks = mod.parseMyWhooshWorkoutJson(
    {
      data: {
        listOfTask: [
          {
            TaskId: 't-1',
            TaskTypeId: '1765407334',
            TaskName: 'MyWhoosh Threshold 2x12m',
            TaskDescription: 'Calendar task sync test',
            TaskStartedTimeEpoc: taskEpochSec,
            TaskEndEpochTime: taskEpochSec + 3300,
            TSS: 68,
            SportMode: 'E_Cycling',
          },
          {
            TaskId: 't-run',
            TaskName: 'Ignore Running Task',
            TaskStartedTimeEpoc: taskEpochSec,
            SportMode: 'E_Running',
          },
        ],
      },
    },
    '2026-12-08',
  );
  assert.equal(parsedMwTasks.length, 1);
  assert.equal(parsedMwTasks[0].date, '2026-12-10');
  assert.equal(parsedMwTasks[0].durationMin, 55);

  const zwoImportSample = `<?xml version="1.0" encoding="UTF-8"?>
<workout_file>
  <name>MyWhoosh VO2 Micros</name>
  <description>Warmup + 4x30/15s + Cooldown</description>
  <sportType>bike</sportType>
  <workout>
    <Warmup Duration="600" PowerLow="0.5" PowerHigh="0.7" Cadence="90"/>
    <IntervalsT Repeat="4" OnDuration="30" OffDuration="15" OnPower="1.15" OffPower="0.55" Cadence="95" CadenceResting="85"/>
    <Cooldown Duration="300" PowerLow="0.6" PowerHigh="0.45"/>
  </workout>
</workout_file>`;
  const parsedZwo = mod.parseZwoContent(zwoImportSample, '2026-12-12-vo2-micros.zwo');
  assert.ok(parsedZwo);
  assert.equal(parsedZwo.date, '2026-12-12');
  assert.equal(parsedZwo.blocks.length, 10);
  assert.equal(parsedZwo.source, 'mywhoosh_zwo');

  const ergImportSample = `[COURSE HEADER]
VERSION = 2
DESCRIPTION = Tempo Blocks
FTP = 220
MINUTES WATTS
[END COURSE HEADER]
[COURSE DATA]
0.00\t120
10.00\t120
10.00\t185
25.00\t185
25.00\t110
30.00\t110
[END COURSE DATA]`;
  const parsedErg = mod.parseErgMrcContent(ergImportSample, 'tempo-sample.erg', '2026-12-14');
  assert.ok(parsedErg);
  assert.equal(parsedErg.blocks.length, 3);
  assert.equal(parsedErg.durationMin, 30);

  // Batch upload places undated workouts sequentially on preferred riding days without collisions
  const batchImported = mod.parseUploadedWorkoutFiles(
    [
      { name: 'custom-s3.json', text: JSON.stringify(mwCustomPayload) },
      { name: 'vo2.zwo', text: zwoImportSample },
    ],
    { startDateIso: '2026-12-09', preferredRidingDays: [1, 2, 4, 6, 7] }, // 2026-12-09 is Wed (rest), Thu is 2026-12-10, Sat is 2026-12-12
  );
  assert.equal(batchImported.length, 2);
  assert.equal(batchImported[0].date, '2026-12-10');
  assert.equal(batchImported[1].date, '2026-12-12');

  // Cycle override + sanitizeV2Data round-trip check
  const mwCycle = mod.createCycleRecord({
    id: 'mw-sync-cycle',
    type: 'endurance_build_12w',
    startDate: '2026-12-07',
    startWeightKg: 74,
    targetWeightKg: 74,
  });
  mwCycle.customSwaps.importedWorkouts = {
    '2026-12-10': batchImported[0],
  };
  const mwWeeks = mod.generateCycle({ ...profile, planSource: 'mywhoosh_sync' }, mwCycle, '2026-12-07');
  const thuOverride = mwWeeks[0].days.find((d) => d.date === '2026-12-10');
  assert.equal(thuOverride?.customTitle, 'MyWhoosh Arabian Sweet Spot');
  assert.equal(thuOverride?.importedSource, 'mywhoosh_json');
  assert.equal(thuOverride?.archetype, 'sweet_spot');

  // Switching planSource back to wattflow suspends importedWorkouts non-destructively
  const wfWeeksSuspended = mod.generateCycle({ ...profile, planSource: 'wattflow' }, mwCycle, '2026-12-07');
  const thuSuspended = wfWeeksSuspended[0].days.find((d) => d.date === '2026-12-10');
  assert.equal(thuSuspended?.importedSource, undefined, 'wattflow mode must suspend MyWhoosh override');
  assert.equal(thuSuspended?.customTitle, undefined);

  // buildCycleIcsContent preserves customTitle and customDescription
  const icsOutput = mod.buildCycleIcsContent(mwCycle, mwWeeks, mod.en, 'en');
  assert.ok(icsOutput.includes('SUMMARY:WattFlow · MyWhoosh Arabian Sweet Spot'));
  assert.ok(icsOutput.includes('UAE coach 3x10m SS block'));

  // Zero/missing duration guards must drop empty steps (never emit phantom 15s blocks), and WorkoutSteps map sorts by Id
  const zeroDurZwo = `<workout_file><name>Zero Guard Test</name><sportType>bike</sportType><workout><SteadyState Duration="0" Power="0.65"/><SteadyState Power="0.65"/><Warmup Duration="300" PowerLow="0.5" PowerHigh="0.7"/></workout></workout_file>`;
  const parsedZeroZwo = mod.parseZwoContent(zeroDurZwo, 'zero.zwo', '2026-12-15');
  assert.equal(parsedZeroZwo?.blocks.length, 1, 'Missing/0 duration ZWO steps must be skipped');

  const objMapMw = mod.parseMyWhooshWorkoutJson(
    {
      Name: 'Object Map Steps',
      WorkoutSteps: {
        b: { Id: 2, StepType: 'E_Normal', Power: 0.88, Time: 600 },
        z: { Id: 99, StepType: 'E_Normal', Power: 0.65, Time: 0 },
        a: { Id: 1, StepType: 'E_WarmUp', StartPower: 0.5, EndPower: 0.65, Time: 300 },
      },
    },
    '2026-12-16',
  );
  assert.equal(objMapMw.length, 1);
  assert.equal(objMapMw[0].blocks.length, 2, 'Zero-Time step skipped and WorkoutSteps object map sorted by Id');
  assert.equal(objMapMw[0].blocks[0].kind, 'warmup');
  assert.equal(objMapMw[0].blocks[1].kind, 'work');

  // Inverted imported block bounds normalize to powerPctLow <= powerPctHigh during sanitizeV2Data
  const invertedCycle = mod.createCycleRecord({
    id: 'inverted-check',
    type: 'endurance_build_12w',
    startDate: '2026-12-07',
    startWeightKg: 74,
    targetWeightKg: 74,
  });
  invertedCycle.customSwaps.importedWorkouts = {
    '2026-12-10': {
      ...batchImported[0],
      blocks: [
        {
          id: 'inv-1',
          kind: 'cooldown',
          labelVi: 'Thả lỏng',
          labelEn: 'Cool-down',
          durationSec: 300,
          powerPctLow: 70,
          powerPctHigh: 45,
          zoneId: 'Z2',
        },
      ],
    },
  };

  const roundTripV2 = mod.sanitizeV2Data({
    version: 2,
    profile: { ...profile, planSource: 'mywhoosh_sync' },
    cycles: [invertedCycle],
    activeCycleId: invertedCycle.id,
    logs: {},
    ftpHistory: [],
    weightHistory: [],
    stravaConnected: false,
  });
  assert.equal(roundTripV2?.profile.planSource, 'mywhoosh_sync');
  assert.equal(
    roundTripV2?.cycles[0].customSwaps.importedWorkouts?.['2026-12-10']?.name,
    'MyWhoosh Arabian Sweet Spot',
  );
  const sanBlk = roundTripV2?.cycles[0].customSwaps.importedWorkouts?.['2026-12-10']?.blocks[0];
  assert.ok(sanBlk && sanBlk.powerPctLow <= sanBlk.powerPctHigh, 'sanitizeImportedBlocks must normalize low <= high');

  // 9. WattFlow Original Structured Workout Library (72 workouts, 9 categories, filters, export, cycle override)
  const libAll = mod.WORKOUT_LIBRARY;
  const libCats = mod.WORKOUT_LIBRARY_CATEGORIES;
  assert.equal(libAll.length, 72, 'Expected 72 original workouts in library');
  assert.equal(libCats.length, 9, 'Expected 9 library categories');
  assert.equal(new Set(libAll.map((w) => w.id)).size, 72, 'All workout library IDs must be unique');

  for (const cat of libCats) {
    const inCat = libAll.filter((w) => w.category === cat);
    assert.equal(inCat.length, 8, `Category ${cat} must contain 8 workouts`);
    const sample = inCat[0];
    const zwoOut = mod.buildZwoContent({
      name: sample.titleEn,
      description: sample.focusEn,
      blocks: sample.blocks,
    });
    assert.ok(zwoOut.includes('<workout_file>') && zwoOut.includes('</workout>'), `Valid ZWO export for ${cat}`);
    const ergOut = mod.buildErgContent({
      name: sample.titleEn,
      description: sample.focusEn,
      blocks: sample.blocks,
      ftpWatts: 220,
    });
    assert.ok(ergOut.content.includes('[COURSE DATA]') && ergOut.ext === 'erg', `Valid ERG export for ${cat}`);
    const fitBytes = await mod.buildFitWorkoutBytes({
      name: sample.titleEn,
      blocks: sample.blocks,
      ftpWatts: 220,
    });
    assert.ok(fitBytes instanceof Uint8Array && fitBytes.byteLength >= 40, `Valid FIT binary export for ${cat}`);
  }

  const validKinds = new Set(['warmup', 'steady', 'work', 'rest', 'cooldown']);
  for (const w of libAll) {
    assert.ok(w.blocks.length >= 2, `${w.id} must have >= 2 blocks`);
    assert.equal(new Set(w.blocks.map((b) => b.id)).size, w.blocks.length, `${w.id} block IDs must be unique`);
    assert.ok(w.durationMin >= 20, `${w.id} durationMin >= 20`);
    assert.ok(w.plannedTss > 0 && w.plannedIf > 0.4, `${w.id} valid TSS/IF`);
    if (w.category !== 'recovery') {
      assert.notEqual(w.primaryZone, 'Z1', `${w.id} primaryZone must not fall back to recovery rest Z1`);
    }
    for (const b of w.blocks) {
      assert.ok(validKinds.has(b.kind), `${w.id}:${b.id} invalid kind ${b.kind}`);
      assert.ok(b.durationSec >= 15, `${w.id}:${b.id} durationSec >= 15`);
      assert.ok(b.powerPctLow <= b.powerPctHigh, `${w.id}:${b.id} powerPctLow <= powerPctHigh`);
      if (b.kind !== 'warmup' && b.kind !== 'cooldown' && b.powerPctHigh <= 58) {
        assert.equal(b.kind, 'rest', `${w.id}:${b.id} recovery interval must have kind 'rest'`);
      }
    }
  }
  assert.equal(mod.getLibraryWorkoutById('ana-capacity-6x1m')?.primaryZone, 'Z6');
  assert.equal(mod.getLibraryWorkoutById('ana-crit-2x6-20s')?.primaryZone, 'Z6');

  const ssMedium = mod.filterWorkoutLibrary({ category: 'sweet_spot', durationBucket: 'medium', difficulty: 'intermediate' });
  assert.ok(ssMedium.length > 0 && ssMedium.every((w) => w.category === 'sweet_spot' && w.durationMin > 45 && w.durationMin <= 70));
  const shortAll = mod.filterWorkoutLibrary({ durationBucket: 'short' });
  assert.ok(shortAll.length > 0 && shortAll.every((w) => w.durationMin <= 45));
  const longAll = mod.filterWorkoutLibrary({ durationBucket: 'long' });
  assert.ok(longAll.length > 0 && longAll.every((w) => w.durationMin > 70));
  const queryVi = mod.filterWorkoutLibrary({ query: 'leo deo' });
  assert.ok(queryVi.some((w) => w.category === 'climbing'), 'Accent-insensitive VI search must match climbing workouts');
  const queryEn = mod.filterWorkoutLibrary({ query: 'Nordic' });
  assert.ok(queryEn.some((w) => w.id === 'vo2-nordic-4x4'));
  const queryVo2 = mod.filterWorkoutLibrary({ query: 'vo2max' });
  assert.ok(queryVo2.length >= 8 && queryVo2.some((w) => w.id === 'vo2-billat-40-20'), 'vo2max search must match all 8 VO2max workouts');
  const queryZ6 = mod.filterWorkoutLibrary({ query: 'Z6' });
  assert.ok(queryZ6.length >= 2, 'Z6 search must match anaerobic Z6 workouts');

  const libParsedRoute = mod.parseRouteFromUrl('/plan/library', '');
  assert.equal(libParsedRoute.route.tab, 'plan');
  assert.equal(libParsedRoute.route.planView, 'library');
  assert.equal(mod.buildPathForRoute(libParsedRoute.route), '/plan/library');

  const appRootRoute = mod.parseRouteFromUrl('/app', '');
  assert.equal(appRootRoute.isRootBare, true, '/app without query must be treated as bare root for iOS restore');
  assert.equal(appRootRoute.hasProviderParam, false);

  const explicitTodayRoute = mod.parseRouteFromUrl('/today', '');
  assert.equal(explicitTodayRoute.isRootBare, false, 'Explicit /today must not be overridden by persisted UI restore');

  for (const qs of ['?strava=connected', '?intervals=connected', '?wahoo=connected', '?garmin=error']) {
    const providerRoute = mod.parseRouteFromUrl('/app', qs);
    assert.equal(providerRoute.route.tab, 'progress', `Expected progress tab for ${qs}`);
    assert.equal(providerRoute.route.progressView, 'settings', `Expected settings sub-view for ${qs}`);
    assert.equal(providerRoute.hasStravaParam, true, `Expected hasStravaParam=true for ${qs}`);
    assert.equal(providerRoute.hasProviderParam, true, `Expected hasProviderParam=true for ${qs}`);
  }

  const prevWindow = globalThis.window;
  const prevStorage = globalThis.localStorage;
  try {
    const memStore = new Map([
      [
        'wattflow_ui_state_v1',
        JSON.stringify({
          path: '/plan/library',
          savedAt: Date.now(),
          savedDate: '2026-12-08',
        }),
      ],
    ]);
    globalThis.localStorage = {
      getItem: (k) => memStore.get(k) ?? null,
      setItem: (k, v) => memStore.set(k, String(v)),
      removeItem: (k) => memStore.delete(k),
    };
    globalThis.window = {
      location: { pathname: '/app', search: '', hash: '' },
    };
    const restoredFromApp = mod.resolveInitialRoute('2026-12-08', null);
    assert.equal(restoredFromApp.route.tab, 'plan');
    assert.equal(restoredFromApp.route.planView, 'library');
    assert.equal(restoredFromApp.shouldReplaceUrl, true);

    const timerOverride = mod.resolveInitialRoute('2026-12-08', 'w1-d2');
    assert.equal(timerOverride.route.tab, 'today');
    assert.equal(timerOverride.route.dayKey, 'w1-d2');

    globalThis.window = {
      location: { pathname: '/today', search: '', hash: '' },
    };
    const explicitTodayResolved = mod.resolveInitialRoute('2026-12-08', null);
    assert.equal(explicitTodayResolved.route.tab, 'today');
    assert.equal(explicitTodayResolved.shouldReplaceUrl, false);
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
  }

  const pickedSample = mod.getLibraryWorkoutById('ss-classic-3x10');
  assert.ok(pickedSample);
  const libOverride = mod.libraryWorkoutToOverride(pickedSample, '2026-12-08', 'vi');
  assert.equal(libOverride.source, 'wattflow_library');

  const libCycle = mod.createCycleRecord({
    id: 'lib-cycle',
    type: 'endurance_build_12w',
    startDate: '2026-12-07',
    startWeightKg: 74,
    targetWeightKg: 74,
  });
  libCycle.customSwaps.importedWorkouts = { '2026-12-08': libOverride };
  const libSanitized = mod.sanitizeV2Data({
    version: 2,
    profile: { ...profile, planSource: 'wattflow' },
    cycles: [libCycle],
    activeCycleId: libCycle.id,
    logs: {},
    ftpHistory: [],
    weightHistory: [],
    stravaConnected: false,
  });
  assert.equal(libSanitized?.cycles[0].customSwaps.importedWorkouts?.['2026-12-08']?.source, 'wattflow_library');

  const libWeeksWf = mod.generateCycle({ ...profile, planSource: 'wattflow' }, libCycle, '2026-12-07');
  const tueWf = libWeeksWf[0].days.find((d) => d.date === '2026-12-08');
  assert.equal(tueWf?.importedSource, 'wattflow_library');
  assert.equal(tueWf?.customTitle, pickedSample.titleVi);

  const libWeeksMw = mod.generateCycle({ ...profile, planSource: 'mywhoosh_sync' }, libCycle, '2026-12-07');
  const tueMw = libWeeksMw[0].days.find((d) => d.date === '2026-12-08');
  assert.equal(tueMw?.importedSource, 'wattflow_library');
  assert.equal(tueMw?.customTitle, pickedSample.titleVi);

  // 11. Mostly-Indoor Hybrid Outdoor-Day Customization, Secondary Indoor Quality & Circular Wheel-Swap
  {
    const mostlyIndoorProfile = {
      ...mod.DEFAULT_USER_PROFILE,
      rideMode: 'hybrid',
      clusterHybrid: true,
      weeklyDays: [1, 2, 4, 6, 7],
      hybridOutdoorDays: null,
    };
    assert.deepEqual(mod.resolveHybridOutdoorDays(mostlyIndoorProfile), [6]);
    assert.deepEqual(mod.getDefaultMostlyIndoorOutdoorDays([1, 3, 5, 7]), [7]);
    assert.deepEqual(mod.getDefaultMostlyIndoorOutdoorDays([1, 2, 3, 4, 5]), [5]);

    const miCycle = mod.createCycleRecord({
      id: 'mi-base-cut',
      type: 'base_cut_16w',
      startDate: '2026-12-07',
      startWeightKg: 80,
      targetWeightKg: 74,
    });
    const miWeeks = mod.generateCycle(mostlyIndoorProfile, miCycle, '2026-12-07');
    const miW2 = miWeeks[1].days;
    assert.equal(miW2.find((d) => d.dayOfWeek === 1)?.type, 'indoor');
    assert.equal(miW2.find((d) => d.dayOfWeek === 1)?.archetype, 'sweet_spot');
    assert.equal(miW2.find((d) => d.dayOfWeek === 2)?.type, 'indoor');
    assert.equal(miW2.find((d) => d.dayOfWeek === 2)?.archetype, 'endurance_tue');
    assert.equal(miW2.find((d) => d.dayOfWeek === 4)?.type, 'indoor');
    assert.equal(
      miW2.find((d) => d.dayOfWeek === 4)?.archetype,
      'sweet_spot',
      'Midweek indoor Thu must upgrade to second quality session when only 1 weekend ride is outdoor',
    );
    assert.equal(miW2.find((d) => d.dayOfWeek === 5)?.type, 'rest');
    assert.equal(miW2.find((d) => d.dayOfWeek === 5)?.wheelSwapBanner, 'dismount');
    assert.equal(miW2.find((d) => d.dayOfWeek === 6)?.type, 'outdoor');
    assert.equal(miW2.find((d) => d.dayOfWeek === 6)?.archetype, 'outdoor_sat_long');
    assert.equal(miW2.find((d) => d.dayOfWeek === 7)?.type, 'indoor');
    assert.equal(miW2.find((d) => d.dayOfWeek === 7)?.archetype, 'recovery_sun');
    assert.equal(miW2.find((d) => d.dayOfWeek === 7)?.wheelSwapBanner, 'mount');

    // Custom Sunday-only outdoor -> Sat dismount, Mon mount
    const sunOnlyWeeks = mod.generateCycle(
      { ...mostlyIndoorProfile, hybridOutdoorDays: [7] },
      miCycle,
      '2026-12-07',
    );
    const sunW2 = sunOnlyWeeks[1].days;
    assert.equal(sunW2.find((d) => d.dayOfWeek === 7)?.type, 'outdoor');
    assert.equal(sunW2.find((d) => d.dayOfWeek === 6)?.type, 'indoor');
    assert.equal(sunW2.find((d) => d.dayOfWeek === 6)?.wheelSwapBanner, 'dismount');
    assert.equal(sunW2.find((d) => d.dayOfWeek === 1)?.wheelSwapBanner, 'mount');

    // Custom 0 outdoor days inside hybrid -> 5 indoor, 0 banners, Thu secondary sweet_spot
    const zeroOutWeeks = mod.generateCycle(
      { ...mostlyIndoorProfile, hybridOutdoorDays: [] },
      miCycle,
      '2026-12-07',
    );
    const zeroW2 = zeroOutWeeks[1].days;
    assert.equal(zeroW2.filter((d) => d.type === 'outdoor').length, 0);
    assert.equal(zeroW2.filter((d) => d.type === 'indoor').length, 5);
    assert.equal(zeroW2.filter((d) => d.wheelSwapBanner !== null).length, 0);
    assert.equal(zeroW2.find((d) => d.dayOfWeek === 4)?.archetype, 'sweet_spot');

    // Balanced preset [4, 6] -> Thu outdoor tempo, Sat outdoor long, Wed dismount, Sun mount
    const balWeeks = mod.generateCycle(
      { ...mostlyIndoorProfile, hybridOutdoorDays: [4, 6] },
      miCycle,
      '2026-12-07',
    );
    const balW2 = balWeeks[1].days;
    assert.equal(balW2.find((d) => d.dayOfWeek === 4)?.type, 'outdoor');
    assert.equal(balW2.find((d) => d.dayOfWeek === 4)?.archetype, 'outdoor_thu_tempo');
    assert.equal(balW2.find((d) => d.dayOfWeek === 6)?.type, 'outdoor');
    assert.equal(balW2.find((d) => d.dayOfWeek === 6)?.archetype, 'outdoor_sat_long');
    assert.equal(balW2.find((d) => d.dayOfWeek === 3)?.wheelSwapBanner, 'dismount');
    assert.equal(balW2.find((d) => d.dayOfWeek === 7)?.wheelSwapBanner, 'mount');

    // TrainingPrefs serialization/parsing round-trip + invalid day filtering
    assert.equal(mod.parseTrainingPrefs({ hybridOutdoorDays: null }).hybridOutdoorDays, null);
    assert.deepEqual(mod.parseTrainingPrefs({ hybridOutdoorDays: [] }).hybridOutdoorDays, []);
    assert.deepEqual(
      mod.parseTrainingPrefs({ hybridOutdoorDays: [6, 4, 6, 99, 0, true, '5'] }).hybridOutdoorDays,
      [4, 6],
    );
    const serNull = mod.serializeTrainingPrefs({ ...mostlyIndoorProfile, hybridOutdoorDays: null });
    assert.equal(serNull.hybridOutdoorDays, null);
    const serCustom = mod.serializeTrainingPrefs({ ...mostlyIndoorProfile, hybridOutdoorDays: [6] });
    assert.deepEqual(serCustom.hybridOutdoorDays, [6]);

    // Balanced preset consistently picks 2 distinct outdoor days even when <2 days lie in {4,5,6}
    assert.deepEqual(mod.getBalancedHybridOutdoorDays([1, 2, 3, 6, 7], true), [6, 7]);
    assert.deepEqual(mod.getBalancedHybridOutdoorDays([1, 2, 4, 7], true), [4, 7]);
    assert.deepEqual(mod.getBalancedHybridOutdoorDays([1, 2, 4, 5, 6], false), [5, 6]);

    // Weekday-only outdoor [4] preserves Sat long indoor Z2 and prevents back-to-back Tue tempo
    const weekdayOnlyWeeks = mod.generateCycle(
      { ...mostlyIndoorProfile, hybridOutdoorDays: [4] },
      miCycle,
      '2026-12-07',
    );
    const wkOnlyW2 = weekdayOnlyWeeks[1].days;
    assert.equal(wkOnlyW2.find((d) => d.dayOfWeek === 4)?.type, 'outdoor');
    assert.equal(wkOnlyW2.find((d) => d.dayOfWeek === 4)?.archetype, 'outdoor_thu_tempo');
    assert.equal(wkOnlyW2.find((d) => d.dayOfWeek === 6)?.type, 'indoor');
    assert.equal(wkOnlyW2.find((d) => d.dayOfWeek === 6)?.durationMin, 95);

    const adjOutWeeks = mod.generateCycle(
      { ...mostlyIndoorProfile, hybridOutdoorDays: [2, 6] },
      miCycle,
      '2026-12-07',
    );
    assert.equal(
      adjOutWeeks[1].days.find((d) => d.dayOfWeek === 2)?.archetype,
      'outdoor_endurance',
      'Outdoor day immediately following Mon key intensity must stay easy Z2 endurance',
    );
  }

  console.log('test-endurance-engine PASS (Zones, Blocks, ZWO/ERG, Library 72, MyWhoosh Sync, NP/TRIMP/Pw:HR, FIT/TCX/GPX, Diagnostics, Strava TTL, D08 Boer FFM RED-S, Mostly-Indoor Hybrid verified)');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
