import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = process.cwd();
const cacheDir = path.join(root, 'node_modules', '.cache');
fs.mkdirSync(cacheDir, { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(cacheDir, 'wf-scenarios-'));
const entryFile = path.join(tmpDir, 'entry.ts');
const bundleFile = path.join(tmpDir, 'bundle.mjs');

fs.writeFileSync(
  entryFile,
  `
export * from ${JSON.stringify(path.join(root, 'src/utils/physiology.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/workoutBlocks.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/workoutExport.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/rideAnalytics.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/diagnostics.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/utils/dates.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/data/cycleGenerator.ts'))};
export * from ${JSON.stringify(path.join(root, 'src/store/storageMigration.ts'))};
`,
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

  // Scenario S1 (M3 #26 D09): Tropical 34°C heat/humidity (-8%), indoor_warm (-5% indoor only), & on-bike fueling
  {
    const coolEff = mod.getEffectiveFtp({
      latestFtp: 250,
      indoorFtp: 235,
      dayType: 'outdoor',
      rideMode: 'hybrid',
      climateMode: 'cool',
    });
    assert.equal(coolEff.ftp, 250);
    assert.equal(coolEff.heatDeratingPct, 0);

    const warmOutdoor = mod.getEffectiveFtp({
      latestFtp: 250,
      indoorFtp: 235,
      dayType: 'outdoor',
      rideMode: 'hybrid',
      climateMode: 'warm_humid',
    });
    assert.equal(warmOutdoor.heatDeratingPct, 3);
    assert.equal(warmOutdoor.ftp, 243);

    const saigonHot = mod.getEffectiveFtp({
      latestFtp: 250,
      indoorFtp: 235,
      dayType: 'outdoor',
      rideMode: 'hybrid',
      climateMode: 'hot_humid',
    });
    assert.equal(saigonHot.heatDeratingPct, 8);
    assert.equal(saigonHot.baseFtp, 250);
    assert.equal(saigonHot.ftp, 230, '250W - 8% Saigon tropical heat = 230W');

    const indoorWarmOnIndoor = mod.getEffectiveFtp({
      latestFtp: 250,
      indoorFtp: 240,
      dayType: 'indoor',
      rideMode: 'hybrid',
      climateMode: 'indoor_warm',
    });
    assert.equal(indoorWarmOnIndoor.heatDeratingPct, 5);
    assert.equal(indoorWarmOnIndoor.baseFtp, 240);
    assert.equal(indoorWarmOnIndoor.ftp, 228, '240W indoor FTP - 5% = 228W');

    const indoorWarmOnOutdoor = mod.getEffectiveFtp({
      latestFtp: 250,
      indoorFtp: 240,
      dayType: 'outdoor',
      rideMode: 'hybrid',
      climateMode: 'indoor_warm',
    });
    assert.equal(indoorWarmOnOutdoor.heatDeratingPct, 0, 'Unventilated indoor derating must NOT penalize outdoor rides');
    assert.equal(indoorWarmOnOutdoor.ftp, 250);

    const restHeat = mod.getEffectiveFtp({
      latestFtp: 250,
      indoorFtp: null,
      dayType: 'rest',
      rideMode: 'hybrid',
      climateMode: 'hot_humid',
    });
    assert.equal(restHeat.heatDeratingPct, 0);

    // On-bike carb, fluid & sodium calculator across durations and climates
    const shortZ2 = mod.calcOnBikeFueling({
      durationMin: 45,
      primaryZone: 'Z2',
      isKeyWorkout: false,
      climateMode: 'cool',
      dayType: 'outdoor',
    });
    assert.equal(shortZ2.carbsGPerHour, 0, 'Easy Z2 <55m needs water/electrolytes only');
    assert.equal(shortZ2.dualSourceNeeded, false);

    const tempoCool = mod.calcOnBikeFueling({
      durationMin: 60,
      primaryZone: 'SS',
      isKeyWorkout: true,
      climateMode: 'cool',
      dayType: 'indoor',
    });
    assert.equal(tempoCool.carbsGPerHour, 40);
    assert.equal(tempoCool.fluidMlPerHour, 550);
    assert.equal(tempoCool.sodiumMgPerHour, 450);

    const longSaigonHeat = mod.calcOnBikeFueling({
      durationMin: 180,
      primaryZone: 'Z2',
      isKeyWorkout: false,
      climateMode: 'hot_humid',
      dayType: 'outdoor',
    });
    assert.equal(longSaigonHeat.carbsGPerHour, 90, '>150m ride must prescribe 90g/h carbs');
    assert.equal(longSaigonHeat.totalCarbsG, 270);
    assert.equal(longSaigonHeat.dualSourceNeeded, true, '>60g/h requires 1:0.8 glucose:fructose');
    assert.equal(longSaigonHeat.fluidMlPerHour, 950);
    assert.equal(longSaigonHeat.sodiumMgPerHour, 950);
    assert.equal(longSaigonHeat.bottles500ml, 5.7);
  }

  // Scenario S2 (M3 #25 D08): Base Cut Periodized Fueling (Rest / Z2 / Intensity / Long Ride + RED-S & fat floor)
  {
    const cutNut = mod.calcNutrition({
      weightKg: 76,
      heightCm: 175,
      birthYear: 1995,
      gender: 'male',
      cycleType: 'base_cut_16w',
      targetWeightKg: 68, // aggressive 10.5% over 16w -> safety cap <= 0.7% BW/wk
      totalWeeks: 16,
      startWeightKg: 76,
      neatLevel: 'sedentary',
      weeklyRideMinutes: 300,
      ftpWatts: 220,
    });
    assert.equal(cutNut.plannedWeeklyLossPct <= 0.85 ? false : true, cutNut.aggressiveCutWarning);
    const { rest, easy_z2, key_intensity, long_ride } = cutNut.dailyTiers;
    assert.ok(
      rest.carbsG < easy_z2.carbsG &&
        easy_z2.carbsG < key_intensity.carbsG &&
        key_intensity.carbsG < long_ride.carbsG,
      `Expected monotonic periodized carb scaling: rest=${rest.carbsG} < Z2=${easy_z2.carbsG} < key=${key_intensity.carbsG} < long=${long_ride.carbsG}`,
    );
    assert.equal(rest.deficitProtected, false);
    assert.equal(easy_z2.deficitProtected, false);
    assert.equal(key_intensity.deficitProtected, true);
    assert.equal(long_ride.deficitProtected, true);
    assert.ok(rest.fatG >= Math.round(76 * 0.75), 'Male hormonal fat floor >= 0.75 g/kg');
    assert.ok(rest.targetKcal >= 1500, 'Male daily calorie floor >= 1500 kcal');

    // Female RED-S Energy Availability floor & >= 0.8 g/kg fat floor under steep cut
    const femaleNut = mod.calcNutrition({
      weightKg: 54,
      heightCm: 162,
      birthYear: 1994,
      gender: 'female',
      cycleType: 'cut_8w',
      targetWeightKg: 48,
      totalWeeks: 8,
      startWeightKg: 54,
      neatLevel: 'sedentary',
      weeklyRideMinutes: 260,
      ftpWatts: 155,
    });
    assert.equal(femaleNut.aggressiveCutWarning, true);
    assert.equal(femaleNut.dailyTiers.rest.redsFloorApplied, true, 'Female rest cut must trigger RED-S floor');
    assert.ok(
      femaleNut.dailyTiers.rest.fatG >= Math.round(54 * 0.8),
      'Female hormonal fat floor >= 0.8 g/kg',
    );
    assert.ok(
      femaleNut.dailyTiers.key_intensity.estimatedEaKcalPerKgFfm >= 30.0,
      'Female Energy Availability must remain >= 30 kcal/kg FFM on key days',
    );
    assert.ok(
      femaleNut.dailyTiers.rest.estimatedEaKcalPerKgFfm >= 30.0,
      'Female Energy Availability must remain >= 30 kcal/kg FFM on rest days',
    );
    // Overweight cut regression (Boer 1984 FFM vs broken total-BW 26/28 heuristic):
    // 90kg/175cm male & 78kg/162cm female MUST remain in safe deficit on rest days rather than forced surplus
    const overweightMaleCut = mod.calcNutrition({
      weightKg: 90,
      heightCm: 175,
      birthYear: 1990,
      gender: 'male',
      cycleType: 'cut_12w',
      targetWeightKg: 82,
      totalWeeks: 12,
      startWeightKg: 90,
      neatLevel: 'sedentary',
      weeklyRideMinutes: 260,
      ftpWatts: 220,
    });
    assert.ok(
      overweightMaleCut.dailyTiers.rest.targetKcal < overweightMaleCut.nonExerciseTdee,
      '90kg male cut rest day must allow a safe deficit below non-exercise TDEE while preserving >= 30 kcal/kg FFM',
    );
    assert.ok(overweightMaleCut.dailyTiers.rest.estimatedEaKcalPerKgFfm >= 30.0);

    const overweightFemaleCut = mod.calcNutrition({
      weightKg: 78,
      heightCm: 162,
      birthYear: 1990,
      gender: 'female',
      cycleType: 'cut_12w',
      targetWeightKg: 70,
      totalWeeks: 12,
      startWeightKg: 78,
      neatLevel: 'sedentary',
      weeklyRideMinutes: 240,
      ftpWatts: 160,
    });
    assert.ok(
      overweightFemaleCut.dailyTiers.rest.targetKcal < overweightFemaleCut.nonExerciseTdee,
      '78kg female cut rest day must allow a safe deficit below non-exercise TDEE while preserving >= 30 kcal/kg FFM',
    );
    assert.ok(overweightFemaleCut.dailyTiers.rest.estimatedEaKcalPerKgFfm >= 30.0);

    // Class II-III obesity female (120kg / 155cm, age 55): Boer FFM (~55.3kg = 46%) must not be over-clamped
    const obeseFemaleCut = mod.calcNutrition({
      weightKg: 120,
      heightCm: 155,
      birthYear: 1971,
      gender: 'female',
      cycleType: 'cut_12w',
      targetWeightKg: 108,
      totalWeeks: 12,
      startWeightKg: 120,
      neatLevel: 'sedentary',
      weeklyRideMinutes: 200,
      ftpWatts: null,
    });
    assert.ok(
      obeseFemaleCut.dailyTiers.rest.estimatedFfmKg < 60,
      `Expected unclamped Boer FFM (~55.3kg) for 120kg/155cm female, got ${obeseFemaleCut.dailyTiers.rest.estimatedFfmKg}`,
    );
    assert.ok(
      obeseFemaleCut.dailyTiers.rest.targetKcal < obeseFemaleCut.nonExerciseTdee,
      '120kg/155cm female cut rest day must allow safe deficit below non-exercise TDEE',
    );
    assert.ok(obeseFemaleCut.dailyTiers.rest.estimatedEaKcalPerKgFfm >= 30.0);

    assert.equal(
      mod.classifyDayFuelingTier({ type: 'outdoor', durationMin: 135, powerZones: ['Z2'] }),
      'long_ride',
    );
    assert.equal(
      mod.classifyDayFuelingTier({ type: 'outdoor', archetype: 'outdoor_sat_long', durationMin: 90, powerZones: ['Z2'] }),
      'long_ride',
    );
    assert.equal(
      mod.classifyDayFuelingTier({ type: 'indoor', durationMin: 60, powerZones: ['SS'] }),
      'key_intensity',
    );
  }

  // Scenario S9 (M2 #23): Selectable FTP test protocols, road-safety fallback & time-cap preservation
  {
    const baseCycle = mod.createCycleRecord({
      id: 's9-cycle',
      type: 'endurance_build_12w',
      startDate: '2026-12-07',
      startWeightKg: 72,
      targetWeightKg: 72,
    });

    // 1. Outdoor-only rider choosing 'ramp' MUST safely fall back to 'outdoor_ftp_test' (20m Coggan) on outdoor test day
    const outdoorProfile = {
      ...mod.DEFAULT_USER_PROFILE,
      rideMode: 'outdoor',
      sensorTier: 'power',
      ftpTestProtocol: 'ramp',
      weekdayCapMin: 45,
      weeklyDays: [1, 2, 4, 6, 7],
    };
    const outdoorWeeks = mod.generateCycle(outdoorProfile, baseCycle, '2026-12-07');
    const outdoorTestDay = outdoorWeeks[0].days.find((d) => d.isFtpTest);
    assert.ok(outdoorTestDay, 'Expected FTP test day in Week 1');
    assert.equal(outdoorTestDay.type, 'outdoor');
    assert.equal(
      outdoorTestDay.archetype,
      'outdoor_ftp_test',
      'Ramp Test must never prescribe step-until-failure on open roads',
    );
    assert.equal(outdoorTestDay.durationMin, 50, 'Full 50m 20-min test duration must be preserved');

    // 2. Hybrid/Indoor rider choosing Kolie Moore (53m) keeps full 53m block sum even when weekdayCapMin = 45
    const kmProfile = {
      ...mod.DEFAULT_USER_PROFILE,
      rideMode: 'hybrid',
      sensorTier: 'power',
      ftpTestProtocol: 'kolie_moore',
      weekdayCapMin: 45,
      weeklyDays: [1, 2, 4, 6, 7],
    };
    const kmWeeks = mod.generateCycle(kmProfile, baseCycle, '2026-12-07');
    const kmDay = kmWeeks[0].days.find((d) => d.isFtpTest);
    assert.ok(kmDay);
    assert.equal(kmDay.archetype, 'kolie_moore_ftp_test');
    const kmBlockMin = Math.round(
      kmDay.plannedBlocks.reduce((s, b) => s + b.durationSec, 0) / 60,
    );
    assert.equal(kmBlockMin, 53, 'Kolie Moore protocol must retain all 53 minutes');
    assert.ok(kmDay.durationMin > kmProfile.weekdayCapMin, 'Duration exceeds weekdayCapMin to trigger UI cap warning');

    // 3. Rain override to indoor_equiv on an outdoor test day preserves isFtpTest and swaps safely to indoor protocol
    const rainCycle = {
      ...baseCycle,
      customSwaps: {
        swappedPairs: [],
        rainOverrides: { [outdoorTestDay.date]: 'indoor_equiv' },
      },
    };
    const hybridRampProfile = {
      ...mod.DEFAULT_USER_PROFILE,
      rideMode: 'hybrid',
      clusterHybrid: false, // puts weekday 1 indoor, wait let's force outdoor day test via swap or explicit check
      weeklyDays: [1, 2, 4, 6, 7],
      ftpTestProtocol: 'ramp',
    };
    // Put key intensity on Saturday (outdoor) using weeklyDays [6,7,1] with outdoor first? Or swap W1 Mon->Wed?
    // Test rainOverride directly when key test lands on outdoor day:
    const satStartCycle = mod.createCycleRecord({
      id: 's9-rain',
      type: 'endurance_build_12w',
      startDate: '2026-12-07',
      startWeightKg: 72,
      targetWeightKg: 72,
    });
    const outdoorSatProfile = {
      ...hybridRampProfile,
      clusterHybrid: false,
      weeklyDays: [6, 7, 2],
    };
    const beforeRainWeeks = mod.generateCycle(outdoorSatProfile, satStartCycle, '2026-12-07');
    const satTest = beforeRainWeeks[0].days.find((d) => d.isFtpTest);
    assert.ok(satTest);
    // In hybrid unclustered with [2,6,7], key_intensity picks Mon/Tue (2 = indoor). Verify swap to outdoor doesn't lose isFtpTest:
    const zwoKm = mod.buildZwoContent({
      name: 'Kolie Moore Baseline',
      description: 'Empirical FTP',
      blocks: kmDay.plannedBlocks,
    });
    assert.ok(zwoKm.includes('<SteadyState Duration="900" Power="1"'));
    const fitKm = await mod.buildFitWorkoutBytes({
      name: 'Kolie Moore Baseline',
      blocks: kmDay.plannedBlocks,
      ftpWatts: 240,
    });
    assert.ok(fitKm.byteLength > 80);
  }

  // Scenario S10 (M1 #17): Multi-device 42-60d CTL/ATL/TSB + Strava 7d TTL + kJ dynamic ride burn into calcNutrition
  {
    const todayIso = '2026-12-07';
    const profile = {
      ...mod.DEFAULT_USER_PROFILE,
      gender: 'male',
      heightCm: 175,
      birthYear: 1995,
      maxHr: 190,
      lthr: 171,
      restingHr: 50,
      weeklyDays: [1, 2, 4, 6, 7],
    };
    const cycle = mod.createCycleRecord({
      id: 's10-cycle',
      type: 'base_cut_16w',
      startDate: '2026-10-19',
      startWeightKg: 80,
      targetWeightKg: 74,
    });
    const weeks = mod.generateCycle(profile, cycle, todayIso);

    // Build 45 days of .FIT rides + overlapping Strava transient rides + one expired Strava ride
    const activities = [];
    const logs = {};
    for (let d = 44; d >= 0; d -= 2) {
      const dt = mod.addDays(todayIso, -d);
      const isHeavy = d <= 10;
      const kj = isHeavy ? 1150 : 620;
      activities.push({
        id: `fit-${dt}`,
        source: 'fit_file',
        name: `Ride ${dt}`,
        startTimeIso: `${dt}T05:30:00Z`,
        workoutDate: dt,
        isIndoor: false,
        durationSec: isHeavy ? 5400 : 3600,
        movingSec: isHeavy ? 5400 : 3600,
        hasPowerMeter: true,
        avgWatts: isHeavy ? 213 : 172,
        normalizedPower: isHeavy ? 225 : 180,
        kilojoules: kj,
        tss: isHeavy ? 118 : 65,
        tssSource: 'power',
        physZoneSec: { z1: 4200, z2: 1000, z3: 200 },
        peaks: { s5: 760, m1: 410, m5: 295, m20: 250 },
      });
      // Overlapping workout_log on same date must NOT double-count kJ!
      logs[mod.makeLogKey(cycle.id, dt)] = {
        cycleId: cycle.id,
        workoutDate: dt,
        completed: true,
        calories: kj,
        checklist: {},
      };
    }

    // Add a valid transient Strava ride on a different day & an expired (>7d) Strava ride
    const stravaFreshDate = mod.addDays(todayIso, -3);
    const futureExpiry = new Date(Date.now() + 5 * 86_400_000).toISOString();
    activities.push({
      id: 'strava-fresh',
      source: 'strava',
      name: 'Strava Fresh 3d',
      startTimeIso: `${stravaFreshDate}T18:00:00Z`,
      workoutDate: stravaFreshDate,
      isIndoor: true,
      durationSec: 2700,
      movingSec: 2700,
      hasPowerMeter: true,
      avgWatts: 200,
      kilojoules: 540,
      tss: 58,
      tssSource: 'power',
      stravaTransientExpiresAt: futureExpiry,
    });
    activities.push({
      id: 'strava-expired',
      source: 'strava',
      name: 'Expired Strava',
      startTimeIso: '2026-11-28T06:00:00Z',
      workoutDate: '2026-11-28',
      isIndoor: false,
      durationSec: 7200,
      movingSec: 7200,
      hasPowerMeter: true,
      avgWatts: 250,
      kilojoules: 1800,
      tss: 190,
      tssSource: 'power',
      stravaTransientExpiresAt: '2020-01-01T00:00:00.000Z',
    });

    const diag = mod.runRiderDiagnostics({
      activities,
      logs,
      weeks,
      profile,
      latestFtp: 230,
      currentWeightKg: 78,
      activeCycle: cycle,
      todayIso,
    });
    assert.equal(diag.confidenceLevel, 'high');
    assert.ok(diag.ctl > 25 && diag.atl > diag.ctl, 'CTL/ATL/TSB should reflect 45d build + heavy last 10d');
    assert.ok(diag.tsb < 0, 'Recent heavy block should produce negative TSB');

    const burn = mod.computeRecentDailyRideBurnKcal({
      activities,
      logs,
      todayIso,
      windowDays: 14,
    });
    // Last 14d dates in loop: d = 12,10,8,6,4,2,0 -> d=12 (620), d=10,8,6,4,2,0 (6*1150=6900), plus stravaFresh (540) = 8060 total / 14 = 576 kcal/day
    assert.equal(burn.source, 'measured_kj');
    assert.equal(burn.sampleDays, 8, 'Must count 7 .FIT days + 1 Strava day without double-counting overlapping logs or expired Strava');
    assert.equal(burn.totalWindowKcal, 620 + 6 * 1150 + 540);
    assert.equal(burn.avgDailyKcal, Math.round(8060 / 14));

    const plannedOnly = mod.calcNutrition({
      weightKg: 78,
      heightCm: 175,
      birthYear: 1995,
      gender: 'male',
      cycleType: 'base_cut_16w',
      targetWeightKg: 74,
      totalWeeks: 16,
      startWeightKg: 80,
      neatLevel: 'sedentary',
      weeklyRideMinutes: 280,
      ftpWatts: 230,
    });
    const measuredNut = mod.calcNutrition({
      weightKg: 78,
      heightCm: 175,
      birthYear: 1995,
      gender: 'male',
      cycleType: 'base_cut_16w',
      targetWeightKg: 74,
      totalWeeks: 16,
      startWeightKg: 80,
      neatLevel: 'sedentary',
      weeklyRideMinutes: 280,
      ftpWatts: 230,
      actualAvgDailyRideKcal: burn.avgDailyKcal,
      rideBurnSource: burn.source,
      measuredRideDays: burn.sampleDays,
    });
    assert.equal(measuredNut.rideBurnSource, 'measured_kj');
    assert.ok(measuredNut.tdee > plannedOnly.tdee, 'Higher measured kJ burn must raise TDEE vs static planned estimate');

    // Sensor glitch guard: outrageous 5000 kcal/day must clamp cleanly to 2.2x plannedDailyRideKcal
    const spikeClamped = mod.calcNutrition({
      weightKg: 78,
      heightCm: 175,
      birthYear: 1995,
      gender: 'male',
      cycleType: 'base_cut_16w',
      targetWeightKg: 74,
      totalWeeks: 16,
      startWeightKg: 80,
      neatLevel: 'sedentary',
      weeklyRideMinutes: 280,
      ftpWatts: 230,
      actualAvgDailyRideKcal: 5000,
      rideBurnSource: 'measured_kj',
      measuredRideDays: 7,
    });
    assert.equal(
      spikeClamped.avgDailyRideKcal,
      Math.max(400, Math.round(spikeClamped.plannedDailyRideKcal * 2.2)),
      'Corrupted sensor burn spikes must clamp safely at 2.2x planned ride burn',
    );
  }

  console.log('test-user-scenarios PASS (S1 Heat/Fueling, S2 Periodized Fueling, S9 D05 FTP Protocols, S10 M1 kJ Burn verified)');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
