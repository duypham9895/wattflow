import type {
  BaselineVolume,
  PowerZoneId,
  WorkoutArchetype,
  WorkoutBlock,
} from '../types/wattflow';

export interface BuiltWorkoutPlan {
  blocks: WorkoutBlock[];
  progressionLevel: number;
  plannedIf: number;
  plannedTss: number;
  summaryText: string;
}

export function zoneForPct(pct: number): PowerZoneId {
  if (pct <= 55) return 'Z1';
  if (pct <= 75) return 'Z2';
  if (pct <= 87) return 'Z3';
  if (pct <= 94) return 'SS';
  if (pct <= 105) return 'Z4';
  if (pct <= 120) return 'Z5';
  if (pct <= 150) return 'Z6';
  return 'Z7';
}

function makeBlock(
  id: string,
  kind: WorkoutBlock['kind'],
  labelVi: string,
  labelEn: string,
  durationSec: number,
  powerPctLow: number,
  powerPctHigh: number,
  cadenceRpm?: string,
): WorkoutBlock {
  const mid = (powerPctLow + powerPctHigh) / 2;
  return {
    id,
    kind,
    labelVi,
    labelEn,
    durationSec: Math.max(15, Math.round(durationSec)),
    powerPctLow,
    powerPctHigh,
    zoneId: zoneForPct(mid),
    cadenceRpm,
  };
}

export function computeProgressionLevel(
  weekNumber: number,
  isDeload: boolean,
  baselineVolume: BaselineVolume,
): number {
  if (isDeload) return 1;
  const startOffset = baselineVolume === 'high' ? 1 : 0;
  return Math.max(1, Math.min(5, 1 + startOffset + Math.floor((weekNumber - 1) / 3)));
}

export function computeBlockMetrics(blocks: WorkoutBlock[]): {
  totalSec: number;
  plannedIf: number;
  plannedTss: number;
} {
  if (blocks.length === 0) {
    return { totalSec: 0, plannedIf: 0, plannedTss: 0 };
  }
  let totalSec = 0;
  let sumPow4 = 0;
  for (const b of blocks) {
    const midFrac = ((b.powerPctLow + b.powerPctHigh) / 2) / 100;
    totalSec += b.durationSec;
    sumPow4 += b.durationSec * Math.pow(midFrac, 4);
  }
  if (totalSec <= 0) {
    return { totalSec: 0, plannedIf: 0, plannedTss: 0 };
  }
  const plannedIf = Number(Math.pow(sumPow4 / totalSec, 0.25).toFixed(2));
  const plannedTss = Math.round((totalSec / 3600) * Math.pow(plannedIf, 2) * 100);
  return { totalSec, plannedIf, plannedTss };
}

function fitBlocksToDuration(
  warmupMin: number,
  coreBlocks: WorkoutBlock[],
  cooldownMin: number,
  targetDurationMin: number,
): WorkoutBlock[] {
  const coreSec = coreBlocks.reduce((acc, b) => acc + b.durationSec, 0);
  const targetSec = Math.max(900, targetDurationMin * 60);
  const remainingSec = Math.max(360, targetSec - coreSec);
  const wuRatio = warmupMin / Math.max(1, warmupMin + cooldownMin);
  const wuSec = Math.max(240, Math.min(warmupMin * 60, Math.round((remainingSec * wuRatio) / 60) * 60));
  const cdSec = Math.max(180, Math.min(cooldownMin * 60, remainingSec - wuSec));

  const result: WorkoutBlock[] = [
    makeBlock('wu', 'warmup', 'Khởi động', 'Warm-up', wuSec, 50, 65, '85-95 rpm'),
    ...coreBlocks,
    makeBlock('cd', 'cooldown', 'Thả lỏng', 'Cool-down', cdSec, 45, 55, '85-90 rpm'),
  ];
  return result;
}

function buildIntervalLadder(
  kind: 'ss' | 'thr' | 'vo2',
  level: number,
  targetDurationMin: number,
): { blocks: WorkoutBlock[]; summaryText: string } {
  const capSec = targetDurationMin * 60;
  const minWuCdSec = 10 * 60;

  if (kind === 'ss') {
    const specs: Record<number, { reps: number; workMin: number; restMin: number; low: number; high: number }> = {
      1: { reps: 3, workMin: 8, restMin: 3, low: 88, high: 92 },
      2: { reps: 3, workMin: 10, restMin: 3, low: 88, high: 93 },
      3: { reps: 3, workMin: 12, restMin: 3, low: 89, high: 94 },
      4: { reps: 2, workMin: 20, restMin: 4, low: 88, high: 94 },
      5: { reps: 3, workMin: 15, restMin: 3, low: 90, high: 94 },
    };
    const spec = specs[level] ?? specs[2];
    let reps = spec.reps;
    while (
      reps > 2 &&
      reps * spec.workMin * 60 + (reps - 1) * spec.restMin * 60 + minWuCdSec > capSec
    ) {
      reps -= 1;
    }
    const core: WorkoutBlock[] = [];
    for (let i = 1; i <= reps; i += 1) {
      core.push(
        makeBlock(
          `ss-w-${i}`,
          'work',
          `Sweet Spot ${i}/${reps}`,
          `Sweet Spot ${i}/${reps}`,
          spec.workMin * 60,
          spec.low,
          spec.high,
          '85-90 rpm',
        ),
      );
      if (i < reps) {
        core.push(
          makeBlock(
            `ss-r-${i}`,
            'rest',
            'Hồi phục Z1',
            'Z1 Recovery',
            spec.restMin * 60,
            50,
            55,
            '85 rpm',
          ),
        );
      }
    }
    return {
      blocks: fitBlocksToDuration(10, core, 8, targetDurationMin),
      summaryText: `10m 55% + ${reps}×${spec.workMin}m ${spec.low}-${spec.high}% (${spec.restMin}m Z1) + 8m 50%`,
    };
  }

  if (kind === 'thr') {
    if (level === 4) {
      const sets = capSec >= 55 * 60 ? 3 : 2;
      const core: WorkoutBlock[] = [];
      for (let s = 1; s <= sets; s += 1) {
        for (let sub = 1; sub <= 3; sub += 1) {
          core.push(
            makeBlock(
              `ou-u-${s}-${sub}`,
              'work',
              `Over-Under ${s}.${sub} (95%)`,
              `Under ${s}.${sub} (95%)`,
              180,
              94,
              97,
              '85-90 rpm',
            ),
          );
          core.push(
            makeBlock(
              `ou-o-${s}-${sub}`,
              'work',
              `Over ${s}.${sub} (105%)`,
              `Over ${s}.${sub} (105%)`,
              60,
              103,
              107,
              '90-95 rpm',
            ),
          );
        }
        if (s < sets) {
          core.push(
            makeBlock(`ou-r-${s}`, 'rest', 'Hồi phục Z1', 'Z1 Recovery', 240, 50, 55, '85 rpm'),
          );
        }
      }
      return {
        blocks: fitBlocksToDuration(10, core, 8, targetDurationMin),
        summaryText: `10m 55% + ${sets}×12m Over-Under 95%/105% (4m Z1) + 8m 50%`,
      };
    }

    const specs: Record<number, { reps: number; workMin: number; restMin: number; low: number; high: number }> = {
      1: { reps: 3, workMin: 8, restMin: 4, low: 95, high: 100 },
      2: { reps: 3, workMin: 10, restMin: 4, low: 96, high: 102 },
      3: { reps: 2, workMin: 15, restMin: 5, low: 96, high: 102 },
      5: { reps: 2, workMin: 20, restMin: 5, low: 97, high: 102 },
    };
    const spec = specs[level] ?? specs[2];
    let reps = spec.reps;
    while (
      reps > 2 &&
      reps * spec.workMin * 60 + (reps - 1) * spec.restMin * 60 + minWuCdSec > capSec
    ) {
      reps -= 1;
    }
    const core: WorkoutBlock[] = [];
    for (let i = 1; i <= reps; i += 1) {
      core.push(
        makeBlock(
          `thr-w-${i}`,
          'work',
          `Ngưỡng Z4 ${i}/${reps}`,
          `Threshold ${i}/${reps}`,
          spec.workMin * 60,
          spec.low,
          spec.high,
          '85-92 rpm',
        ),
      );
      if (i < reps) {
        core.push(
          makeBlock(
            `thr-r-${i}`,
            'rest',
            'Hồi phục Z1',
            'Z1 Recovery',
            spec.restMin * 60,
            50,
            55,
            '85 rpm',
          ),
        );
      }
    }
    return {
      blocks: fitBlocksToDuration(10, core, 8, targetDurationMin),
      summaryText: `10m 55% + ${reps}×${spec.workMin}m ${spec.low}-${spec.high}% (${spec.restMin}m Z1) + 8m 50%`,
    };
  }

  // VO2max
  if (level === 4) {
    const sets = 2;
    const microReps = capSec >= 45 * 60 ? 10 : 8;
    const core: WorkoutBlock[] = [];
    for (let s = 1; s <= sets; s += 1) {
      for (let m = 1; m <= microReps; m += 1) {
        core.push(
          makeBlock(
            `vo2-30-${s}-${m}`,
            'work',
            `30/15s (${s}.${m})`,
            `30s On (${s}.${m})`,
            30,
            115,
            120,
            '95-100 rpm',
          ),
        );
        if (m < microReps) {
          core.push(
            makeBlock(
              `vo2-15-${s}-${m}`,
              'rest',
              'Nhả chân 15s',
              '15s Float',
              15,
              50,
              58,
              '85 rpm',
            ),
          );
        }
      }
      if (s < sets) {
        core.push(
          makeBlock(`vo2-set-r-${s}`, 'rest', 'Hồi phục giữa tổ', 'Set Recovery', 240, 50, 55, '85 rpm'),
        );
      }
    }
    return {
      blocks: fitBlocksToDuration(10, core, 6, targetDurationMin),
      summaryText: `10m 55% + ${sets}×(${microReps}×30/15s @ 115-120%) + 6m 50%`,
    };
  }

  const vo2Specs: Record<number, { reps: number; workMin: number; restMin: number; low: number; high: number }> = {
    1: { reps: 4, workMin: 3, restMin: 3, low: 108, high: 115 },
    2: { reps: 5, workMin: 3, restMin: 3, low: 110, high: 116 },
    3: { reps: 4, workMin: 4, restMin: 4, low: 110, high: 118 },
    5: { reps: 5, workMin: 4, restMin: 4, low: 110, high: 120 },
  };
  const vSpec = vo2Specs[level] ?? vo2Specs[2];
  let vReps = vSpec.reps;
  while (
    vReps > 3 &&
    vReps * vSpec.workMin * 60 + (vReps - 1) * vSpec.restMin * 60 + minWuCdSec > capSec
  ) {
    vReps -= 1;
  }
  const vCore: WorkoutBlock[] = [];
  for (let i = 1; i <= vReps; i += 1) {
    vCore.push(
      makeBlock(
        `vo2-w-${i}`,
        'work',
        `VO2max ${i}/${vReps}`,
        `VO2max ${i}/${vReps}`,
        vSpec.workMin * 60,
        vSpec.low,
        vSpec.high,
        '92-98 rpm',
      ),
    );
    if (i < vReps) {
      vCore.push(
        makeBlock(
          `vo2-r-${i}`,
          'rest',
          'Quay nhẹ Z1',
          'Z1 Recovery',
          vSpec.restMin * 60,
          48,
          55,
          '85 rpm',
        ),
      );
    }
  }
  return {
    blocks: fitBlocksToDuration(10, vCore, 8, targetDurationMin),
    summaryText: `10m 55% + ${vReps}×${vSpec.workMin}m ${vSpec.low}-${vSpec.high}% (${vSpec.restMin}m Z1) + 8m 50%`,
  };
}

export function buildWorkoutBlocks(params: {
  archetype: WorkoutArchetype;
  durationMin: number;
  weekNumber: number;
  isDeload: boolean;
  baselineVolume: BaselineVolume;
}): BuiltWorkoutPlan {
  const { archetype, durationMin, weekNumber, isDeload, baselineVolume } = params;
  const level = computeProgressionLevel(weekNumber, isDeload, baselineVolume);

  if (archetype === 'rest_wed' || archetype === 'rest_fri') {
    return {
      blocks: [],
      progressionLevel: 1,
      plannedIf: 0,
      plannedTss: 0,
      summaryText: '',
    };
  }

  let blocks: WorkoutBlock[] = [];
  let summaryText = '';

  if (archetype === 'sweet_spot' || archetype === 'outdoor_sweet_spot') {
    const built = buildIntervalLadder('ss', level, durationMin);
    blocks = built.blocks;
    summaryText = built.summaryText;
  } else if (archetype === 'threshold' || archetype === 'outdoor_threshold') {
    const built = buildIntervalLadder('thr', level, durationMin);
    blocks = built.blocks;
    summaryText = built.summaryText;
  } else if (archetype === 'vo2max' || archetype === 'outdoor_vo2max') {
    const built = buildIntervalLadder('vo2', level, durationMin);
    blocks = built.blocks;
    summaryText = built.summaryText;
  } else if (archetype === 'quick_30m_hiit') {
    blocks = [
      makeBlock('q-wu', 'warmup', 'Khởi động nhanh', 'Quick Warm-up', 300, 52, 65, '85-95 rpm'),
      makeBlock('q-w1', 'work', 'Sweet Spot 1/2', 'Sweet Spot 1/2', 480, 88, 93, '88-95 rpm'),
      makeBlock('q-r1', 'rest', 'Nghỉ Z1', 'Z1 Recovery', 120, 50, 55, '85 rpm'),
      makeBlock('q-w2', 'work', 'Sweet Spot 2/2', 'Sweet Spot 2/2', 480, 88, 93, '88-95 rpm'),
      makeBlock('q-cd', 'cooldown', 'Thả lỏng', 'Cool-down', 420, 48, 55, '85 rpm'),
    ];
    summaryText = '5m 55% + 2×8m 88-93% (2m Z1) + 7m 50%';
  } else if (archetype === 'outdoor_thu_tempo' || archetype === 'indoor_tempo_equiv') {
    const tempoReps = durationMin >= 65 ? 3 : 2;
    const tempoMin = durationMin >= 65 ? 10 : 12;
    const z2MidMin = Math.max(8, durationMin - 20 - tempoReps * tempoMin - 4);
    const core: WorkoutBlock[] = [
      makeBlock('tmp-z2a', 'steady', 'Đạp đều Z2', 'Steady Z2', Math.round((z2MidMin * 60) / 2), 63, 72, '85-90 rpm'),
    ];
    for (let i = 1; i <= tempoReps; i += 1) {
      core.push(
        makeBlock(`tmp-w-${i}`, 'work', `Tempo Z3 ${i}/${tempoReps}`, `Tempo ${i}/${tempoReps}`, tempoMin * 60, 78, 85, '85-90 rpm'),
      );
      if (i < tempoReps) {
        core.push(makeBlock(`tmp-r-${i}`, 'rest', 'Nhả về Z2', 'Z2 Cruise', 240, 62, 70, '85 rpm'));
      }
    }
    core.push(
      makeBlock('tmp-z2b', 'steady', 'Đạp đều Z2', 'Steady Z2', Math.round((z2MidMin * 60) / 2), 62, 72, '85-90 rpm'),
    );
    blocks = fitBlocksToDuration(10, core, 8, durationMin);
    summaryText = `10m Z1-Z2 + ${tempoReps}×${tempoMin}m Tempo 78-85% + Z2 steady`;
  } else if (archetype === 'gran_fondo_sat') {
    const mainSec = Math.max(1800, (durationMin - 20) * 60);
    const tempoSec = Math.min(900, Math.round(mainSec * 0.16));
    const z2Part = Math.max(600, Math.round((mainSec - tempoSec * 2) / 3));
    blocks = [
      makeBlock('gf-wu', 'warmup', 'Khởi động Z1-Z2', 'Warm-up', 600, 52, 66, '85-90 rpm'),
      makeBlock('gf-z2a', 'steady', 'Đường dài Z2', 'Endurance Z2', z2Part, 64, 73, '85-90 rpm'),
      makeBlock('gf-t1', 'work', 'Leo nhịp Tempo 1', 'Tempo Block 1', tempoSec, 78, 85, '85 rpm'),
      makeBlock('gf-z2b', 'steady', 'Đường dài Z2', 'Endurance Z2', z2Part, 64, 73, '85-90 rpm'),
      makeBlock('gf-t2', 'work', 'Leo nhịp Tempo 2', 'Tempo Block 2', tempoSec, 78, 85, '85 rpm'),
      makeBlock('gf-z2c', 'steady', 'Đường dài Z2', 'Endurance Z2', z2Part, 63, 72, '85-90 rpm'),
      makeBlock('gf-cd', 'cooldown', 'Thả lỏng', 'Cool-down', 600, 48, 56, '85 rpm'),
    ];
    summaryText = `Z2 steady + 2×${Math.round(tempoSec / 60)}m Tempo 78-85%`;
  } else if (
    archetype === 'outdoor_sat_long' ||
    archetype === 'indoor_long_equiv' ||
    archetype === 'endurance_tue' ||
    archetype === 'outdoor_endurance'
  ) {
    const wuSec = durationMin >= 75 ? 600 : 480;
    const cdSec = durationMin >= 75 ? 480 : 300;
    const steadySec = Math.max(600, durationMin * 60 - wuSec - cdSec);
    blocks = [
      makeBlock('end-wu', 'warmup', 'Khởi động Z1-Z2', 'Warm-up', wuSec, 52, 65, '85-95 rpm'),
      makeBlock('end-main', 'steady', 'Đều chân Z2 (FatMax)', 'Steady Z2 Aerobic', steadySec, 63, 73, '85-95 rpm'),
      makeBlock('end-cd', 'cooldown', 'Thả lỏng Z1', 'Cool-down', cdSec, 48, 56, '85-90 rpm'),
    ];
    summaryText = `${Math.round(wuSec / 60)}m 55% + ${Math.round(steadySec / 60)}m Z2 63-73% + ${Math.round(cdSec / 60)}m 50%`;
  } else if (
    archetype === 'recovery_sun' ||
    archetype === 'deload_indoor_mon' ||
    archetype === 'outdoor_recovery' ||
    archetype === 'outdoor_thu_deload' ||
    archetype === 'outdoor_sat_deload'
  ) {
    const mainSec = Math.max(900, durationMin * 60 - 480);
    blocks = [
      makeBlock('rec-wu', 'warmup', 'Quay nhẹ mở khớp', 'Easy Spin', 240, 45, 55, '85-90 rpm'),
      makeBlock('rec-main', 'steady', 'Hồi phục Z1-Z2 nhẹ', 'Active Recovery', mainSec, 50, 62, '85-90 rpm'),
      makeBlock('rec-cd', 'cooldown', 'Thả lỏng êm chân', 'Cool-down', 240, 42, 50, '85 rpm'),
    ];
    summaryText = `${durationMin}m 50-62% FTP (Z1-Z2 nhẹ)`;
  } else if (archetype === 'ramp_test') {
    const steps: WorkoutBlock[] = [
      makeBlock('rmp-wu', 'warmup', 'Khởi động kỹ', 'Warm-up', 600, 50, 65, '85-95 rpm'),
    ];
    const stepPcts = [50, 58, 66, 74, 82, 90, 98, 106, 114, 122, 130, 138];
    stepPcts.forEach((pct, idx) => {
      steps.push(
        makeBlock(
          `rmp-s-${idx + 1}`,
          'work',
          `Nấc ${idx + 1} (${pct}%)`,
          `Step ${idx + 1} (${pct}%)`,
          60,
          pct,
          pct,
          '88-95 rpm',
        ),
      );
    });
    steps.push(makeBlock('rmp-cd', 'cooldown', 'Thả lỏng', 'Cool-down', 480, 45, 55, '85 rpm'));
    blocks = steps;
    summaryText = '10m 50-65% + 1m steps +8% FTP until failure + 8m 50%';
  } else if (archetype === 'outdoor_ftp_test') {
    blocks = [
      makeBlock('ftp20-wu', 'warmup', 'Khởi động 10p', 'Warm-up', 600, 55, 70, '85-95 rpm'),
      makeBlock('ftp20-bo', 'work', 'Xả kỵ khí 5p', '5m Blowout', 300, 105, 112, '90-95 rpm'),
      makeBlock('ftp20-r', 'rest', 'Hồi phục 5p', '5m Recovery', 300, 50, 58, '85 rpm'),
      makeBlock('ftp20-tt', 'work', '20p Hết sức đều', '20m All-out TT', 1200, 102, 108, '88-95 rpm'),
      makeBlock('ftp20-cd', 'cooldown', 'Thả lỏng', 'Cool-down', 600, 45, 55, '85 rpm'),
    ];
    summaryText = '10m Z2 + 5m blowout + 5m Z1 + 20m steady TT + 10m Z1';
  } else if (archetype === 'kolie_moore_ftp_test') {
    blocks = [
      makeBlock('km-wu', 'warmup', 'Khởi động kỹ 10p', 'Warm-up 10m', 600, 50, 65, '85-95 rpm'),
      makeBlock('km-s1', 'work', 'Ổn định 10p (90–95%)', 'Settle 10m (90–95%)', 600, 90, 95, '85-92 rpm'),
      makeBlock('km-s2', 'work', 'Giữ ngưỡng 15p (100%)', 'Target FTP 15m (100%)', 900, 98, 102, '85-92 rpm'),
      makeBlock('km-s3', 'work', 'Đẩy tới cạn lực 10p', 'Push to TTE 10m', 600, 102, 108, '88-95 rpm'),
      makeBlock('km-cd', 'cooldown', 'Thả lỏng 8p', 'Cool-down 8m', 480, 45, 55, '85 rpm'),
    ];
    summaryText = '10m Z1-Z2 + 10m 90-95% + 15m 100% + 10m push to exhaustion + 8m Z1';
  } else if (archetype === 'lthr_field_test') {
    blocks = [
      makeBlock('lthr-wu', 'warmup', 'Khởi động 10p', 'Warm-up', 600, 55, 70, '85-95 rpm'),
      makeBlock('lthr-tt1', 'work', '30p TT (10p đầu)', '30m TT (first 10m)', 600, 96, 103, '85-95 rpm'),
      makeBlock('lthr-tt2', 'work', '30p TT (20p lấy LTHR)', '30m TT (20m LTHR)', 1200, 98, 104, '85-95 rpm'),
      makeBlock('lthr-cd', 'cooldown', 'Thả lỏng', 'Cool-down', 300, 45, 55, '85 rpm'),
    ];
    summaryText = '10m Z2 + 30m steady TT (lap @ 10m) + 5m Z1';
  } else if (
    archetype === 'climbing_torque' ||
    archetype === 'outdoor_climbing_torque'
  ) {
    let reps = durationMin >= 70 ? (level >= 3 ? 5 : 4) : 3;
    const workMin = level >= 4 ? 9 : level >= 2 ? 8 : 6;
    const restMin = 4;
    while (reps > 2 && reps * (workMin + restMin) - restMin + 10 > durationMin) {
      reps -= 1;
    }
    const core: WorkoutBlock[] = [];
    for (let i = 1; i <= reps; i += 1) {
      core.push(
        makeBlock(
          `trq-w-${i}`,
          'work',
          `Leo dốc mô-men ${i}/${reps} (55–65 rpm)`,
          `Low-Cadence Torque ${i}/${reps} (55–65 rpm)`,
          workMin * 60,
          86,
          94,
          '55-65 rpm',
        ),
      );
      if (i < reps) {
        core.push(
          makeBlock(
            `trq-r-${i}`,
            'rest',
            'Quay dẻo Z1-Z2',
            'High-Cadence Spin-Out',
            restMin * 60,
            55,
            65,
            '85-95 rpm',
          ),
        );
      }
    }
    blocks = fitBlocksToDuration(10, core, 8, durationMin);
    summaryText = `10m Z1-Z2 + ${reps}×${workMin}m Torque 86-94% @ 55-65 rpm + 8m Z1`;
  } else if (
    archetype === 'group_ride_surge' ||
    archetype === 'outdoor_group_surge'
  ) {
    let sets = level >= 4 ? 3 : 2;
    let burstsPerSet = level >= 3 ? 4 : 3;
    const setWorkMin = burstsPerSet * 2;
    if (sets * setWorkMin + (sets - 1) * 5 + 12 > durationMin) {
      sets = 2;
      burstsPerSet = Math.max(2, Math.min(burstsPerSet, Math.floor((durationMin - 15) / 4)));
    }
    const core: WorkoutBlock[] = [];
    for (let s = 1; s <= sets; s += 1) {
      for (let b = 1; b <= burstsPerSet; b += 1) {
        core.push(
          makeBlock(
            `grp-s-${s}-${b}`,
            'work',
            `Bứt tốc Z6 ${s}.${b}`,
            `Group Surge Z6 ${s}.${b}`,
            30,
            125,
            135,
            '95-105 rpm',
          ),
        );
        core.push(
          makeBlock(
            `grp-c-${s}-${b}`,
            'work',
            `Bám tốp Sweet Spot ${s}.${b}`,
            `Pack Chase SS ${s}.${b}`,
            90,
            88,
            92,
            '88-94 rpm',
          ),
        );
      }
      if (s < sets) {
        core.push(
          makeBlock(
            `grp-r-${s}`,
            'rest',
            'Nhả chân giữa tổ Z2',
            'Set Recovery Z2',
            300,
            55,
            65,
            '85 rpm',
          ),
        );
      }
    }
    blocks = fitBlocksToDuration(10, core, 8, durationMin);
    summaryText = `10m Z1-Z2 + ${sets}×(${burstsPerSet}×[30s Z6 + 90s SS]) + 8m Z1`;
  } else {
    // talk_test_benchmark
    blocks = [
      makeBlock('tt-wu', 'warmup', 'Khởi động', 'Warm-up', 480, 50, 60, '85-90 rpm'),
      makeBlock('tt-s1', 'steady', 'Mức nói tròn câu (Z2)', 'Conversational Z2', 360, 62, 70, '85-90 rpm'),
      makeBlock('tt-s2', 'work', 'Bắt đầu hụt hơi (Z3)', 'Short Phrases Z3', 360, 76, 84, '85-90 rpm'),
      makeBlock('tt-s3', 'work', 'Chỉ nói 1-2 từ (Z4)', '1-2 Words Only Z4', 360, 92, 100, '85-92 rpm'),
      makeBlock('tt-cd', 'cooldown', 'Thả lỏng', 'Cool-down', 480, 45, 55, '85 rpm'),
    ];
    summaryText = '8m Z1 + 3×6m step Talk Test + 8m Z1';
  }

  const metrics = computeBlockMetrics(blocks);
  return {
    blocks,
    progressionLevel: level,
    plannedIf: metrics.plannedIf,
    plannedTss: metrics.plannedTss,
    summaryText,
  };
}
