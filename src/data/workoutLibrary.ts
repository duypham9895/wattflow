import type {
  ImportedWorkoutOverride,
  Language,
  LibraryWorkout,
  PowerZoneId,
  WorkoutBlock,
  WorkoutBlockKind,
  WorkoutDifficulty,
  WorkoutLibraryCategory,
} from '../types/wattflow';
import { computeBlockMetrics, zoneForPct } from '../utils/workoutBlocks';

export const WORKOUT_LIBRARY_CATEGORIES: readonly WorkoutLibraryCategory[] = [
  'recovery',
  'endurance',
  'tempo',
  'sweet_spot',
  'over_unders',
  'threshold',
  'vo2max',
  'climbing',
  'anaerobic_testing',
] as const;

interface RawLibraryWorkoutDef {
  id: string;
  category: WorkoutLibraryCategory;
  difficulty: WorkoutDifficulty;
  titleVi: string;
  titleEn: string;
  focusVi: string;
  focusEn: string;
  coachNoteVi: string;
  coachNoteEn: string;
  cadenceTarget: string;
  blocks: WorkoutBlock[];
}

function makeLibBlock(
  id: string,
  kind: WorkoutBlockKind,
  labelVi: string,
  labelEn: string,
  durationSec: number,
  lowPct: number,
  highPct: number,
  cadenceRpm?: string,
): WorkoutBlock {
  const safeLow = Math.max(25, Math.min(250, Math.round(Math.min(lowPct, highPct))));
  const safeHigh = Math.max(safeLow, Math.min(250, Math.round(Math.max(lowPct, highPct))));
  const mid = (safeLow + safeHigh) / 2;
  return {
    id,
    kind,
    labelVi,
    labelEn,
    durationSec: Math.max(15, Math.round(durationSec)),
    powerPctLow: safeLow,
    powerPctHigh: safeHigh,
    zoneId: zoneForPct(mid),
    ...(cadenceRpm ? { cadenceRpm } : {}),
  };
}

function wu(id: string, min: number, low = 50, high = 66, cad = '88-94 rpm'): WorkoutBlock {
  return makeLibBlock(id, 'warmup', 'Khởi động', 'Warm-up', min * 60, low, high, cad);
}

function cd(id: string, min: number, low = 45, high = 56, cad = '85-90 rpm'): WorkoutBlock {
  // Always keep powerPctLow <= powerPctHigh; exporters flip cooldown orientation as needed.
  return makeLibBlock(id, 'cooldown', 'Thả lỏng', 'Cool-down', min * 60, low, high, cad);
}

function seg(
  id: string,
  kind: WorkoutBlockKind,
  labelVi: string,
  labelEn: string,
  sec: number,
  low: number,
  high: number,
  cad?: string,
): WorkoutBlock {
  return makeLibBlock(id, kind, labelVi, labelEn, sec, low, high, cad);
}

function rep(
  prefix: string,
  count: number,
  workSec: number,
  workLow: number,
  workHigh: number,
  workLabelVi: string,
  workLabelEn: string,
  workCad: string | undefined,
  restSec: number,
  restLow = 52,
  restHigh = 56,
  restCad = '85-90 rpm',
): WorkoutBlock[] {
  const out: WorkoutBlock[] = [];
  for (let i = 1; i <= count; i += 1) {
    out.push(
      seg(
        `${prefix}-w-${i}`,
        workHigh >= 76 ? 'work' : 'steady',
        `${workLabelVi} ${i}/${count}`,
        `${workLabelEn} ${i}/${count}`,
        workSec,
        workLow,
        workHigh,
        workCad,
      ),
    );
    if (i < count && restSec >= 15) {
      out.push(
        seg(
          `${prefix}-r-${i}`,
          restHigh <= 58 ? 'rest' : 'steady',
          'Nhả lực hồi sức',
          'Recovery float',
          restSec,
          restLow,
          restHigh,
          restCad,
        ),
      );
    }
  }
  return out;
}

function overUnderBlocks(
  prefix: string,
  sets: number,
  repsPerSet: number,
  underSec: number,
  underLow: number,
  underHigh: number,
  overSec: number,
  overLow: number,
  overHigh: number,
  setRestSec: number,
  labels?: {
    aVi: string;
    aEn: string;
    aCad?: string;
    bVi: string;
    bEn: string;
    bCad?: string;
  },
): WorkoutBlock[] {
  const kindFor = (low: number, high: number): WorkoutBlockKind => {
    const mid = (low + high) / 2;
    if (mid >= 76) return 'work';
    if (mid <= 58) return 'rest';
    return 'steady';
  };
  const aKind = kindFor(underLow, underHigh);
  const bKind = kindFor(overLow, overHigh);
  const out: WorkoutBlock[] = [];
  for (let s = 1; s <= sets; s += 1) {
    for (let r = 1; r <= repsPerSet; r += 1) {
      out.push(
        seg(
          `${prefix}-s${s}-u${r}`,
          aKind,
          `${labels?.aVi ?? 'Dưới ngưỡng'} ${s}.${r}`,
          `${labels?.aEn ?? 'Under'} ${s}.${r}`,
          underSec,
          underLow,
          underHigh,
          labels?.aCad ?? '88-92 rpm',
        ),
        seg(
          `${prefix}-s${s}-o${r}`,
          bKind,
          `${labels?.bVi ?? 'Vượt ngưỡng'} ${s}.${r}`,
          `${labels?.bEn ?? 'Over'} ${s}.${r}`,
          overSec,
          overLow,
          overHigh,
          labels?.bCad ?? '90-95 rpm',
        ),
      );
    }
    if (s < sets && setRestSec >= 15) {
      out.push(
        seg(
          `${prefix}-rest-${s}`,
          'rest',
          'Nghỉ giữa tổ',
          'Set recovery',
          setRestSec,
          50,
          56,
          '85 rpm',
        ),
      );
    }
  }
  return out;
}

function rampBlocks(steps: number): WorkoutBlock[] {
  const out: WorkoutBlock[] = [wu('ramp-wu', 10, 48, 60, '90 rpm')];
  for (let i = 0; i < steps; i += 1) {
    const pct = 64 + i * 5;
    out.push(
      seg(
        `ramp-${i + 1}`,
        pct >= 76 ? 'work' : 'steady',
        `Nấc ${i + 1} (${pct}%)`,
        `Step ${i + 1} (${pct}%)`,
        60,
        pct,
        pct + 2,
        '88-95 rpm',
      ),
    );
  }
  out.push(cd('ramp-cd', 5, 45, 55, '85 rpm'));
  return out;
}

const RAW_LIBRARY: RawLibraryWorkoutDef[] = [
  // 1. RECOVERY (8)
  {
    id: 'rec-easy-spin-30',
    category: 'recovery',
    difficulty: 'beginner',
    titleVi: 'Xoay chân xả mỏi 30p',
    titleEn: '30m Easy Flush Spin',
    focusVi: 'Thông mạch, giảm căng cơ sau buổi gắt',
    focusEn: 'Light blood flow after hard efforts',
    coachNoteVi: 'Giữ guồng nhẹ thoáng 90-95 rpm, không cố đẩy nặng trên bàn đạp.',
    coachNoteEn: 'Keep pressure feather-light at 90-95 rpm with zero strain.',
    cadenceTarget: '90-95 rpm',
    blocks: [
      wu('w', 5, 42, 48),
      seg('m', 'rest', 'Z1 nhẹ nhàng', 'Easy Z1 spin', 20 * 60, 48, 53, '90-95 rpm'),
      cd('c', 5, 42, 46),
    ],
  },
  {
    id: 'rec-cadence-silk-35',
    category: 'recovery',
    difficulty: 'beginner',
    titleVi: 'Mượt vòng đạp 35p',
    titleEn: '35m Smooth Spin Drills',
    focusVi: 'Tập tròn vòng đạp ở tải rất nhẹ',
    focusEn: 'Neuromuscular leg speed at low torque',
    coachNoteVi: 'Mỗi đoạn 1 phút xoay nhanh 102 rpm nhớ giữ hông yên, không nảy yên.',
    coachNoteEn: 'Hold quiet hips during each 1m high-cadence spin at 102 rpm.',
    cadenceTarget: '88-102 rpm',
    blocks: [
      wu('w', 7, 44, 52),
      ...rep('cad', 4, 60, 56, 62, 'Xoay guồng 102 rpm', 'High spin 102 rpm', '100-105 rpm', 4 * 60, 48, 52, '88 rpm'),
      seg('end', 'rest', 'Thả đều Z1', 'Z1 settle', 7 * 60, 48, 52, '90 rpm'),
      cd('c', 5, 42, 46),
    ],
  },
  {
    id: 'rec-morning-opener-35',
    category: 'recovery',
    difficulty: 'beginner',
    titleVi: 'Đánh thức cơ chân 35p',
    titleEn: '35m Morning Leg Opener',
    focusVi: 'Chuẩn bị chân cho buổi kiểm tra hoặc chạy nhóm',
    focusEn: 'Pre-event openers with brief smooth accelerations',
    coachNoteVi: 'Hai đoạn tăng tốc ngắn chỉ 30s đủ nóng chân, không tích tụ mệt mỏi.',
    coachNoteEn: 'Two crisp 30s openings wake up leg speed without adding fatigue.',
    cadenceTarget: '90-98 rpm',
    blocks: [
      wu('w', 10, 45, 58),
      seg('z1a', 'rest', 'Z1 ổn định', 'Easy cruise', 6 * 60, 50, 54, '90 rpm'),
      ...rep('op', 2, 30, 88, 94, 'Mở chân gọn', 'Crisp opener', '98-102 rpm', 4 * 60, 50, 54, '90 rpm'),
      seg('z1b', 'rest', 'Thả lỏng nhẹ', 'Easy finish', 9 * 60, 48, 52, '88 rpm'),
      cd('c', 5, 42, 46),
    ],
  },
  {
    id: 'rec-active-z1z2-40',
    category: 'recovery',
    difficulty: 'beginner',
    titleVi: 'Hồi phục Z1/Z2 40p',
    titleEn: '40m Active Z1/Z2 Flow',
    focusVi: 'Giữ nhịp hiếu khí êm sau ngày nghỉ dài',
    focusEn: 'Gentle aerobic wake-up bridging Z1 and low Z2',
    coachNoteVi: 'Thở bằng mũi thoải mái suốt buổi; kết thúc phải thấy chân nhẹ hơn lúc đầu.',
    coachNoteEn: 'Stay nasal-breathing easy and finish feeling fresher than at start.',
    cadenceTarget: '88-92 rpm',
    blocks: [
      wu('w', 6, 45, 54),
      seg('a1', 'rest', 'Nhịp Z1', 'Z1 cruise', 10 * 60, 50, 54, '88 rpm'),
      seg('a2', 'steady', 'Z2 cực nhẹ', 'Low Z2 touch', 10 * 60, 58, 62, '90 rpm'),
      seg('a3', 'rest', 'Quay nhẹ Z1', 'Easy Z1 tail', 9 * 60, 48, 53, '90 rpm'),
      cd('c', 5, 42, 46),
    ],
  },
  {
    id: 'rec-flush-waves-45',
    category: 'recovery',
    difficulty: 'beginner',
    titleVi: 'Sóng nhẹ xả axit 45p',
    titleEn: '45m Flush Waves',
    focusVi: 'Sóng công suất nhẹ 50-62% kích thích tuần hoàn',
    focusEn: 'Gentle 50-62% ripples to clear heavy legs',
    coachNoteVi: 'Tuyệt đối không vượt 65% FTP dù cảm giác đang khoẻ.',
    coachNoteEn: 'Keep every wave strictly below 65% FTP even when legs feel snappy.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 8, 44, 52),
      ...rep('fw', 3, 5 * 60, 58, 63, 'Sóng Z2 nhẹ', 'Low Z2 ripple', '92 rpm', 5 * 60, 48, 52, '88 rpm'),
      seg('tail', 'rest', 'Z1 thả nhẹ', 'Easy Z1 glide', 6 * 60, 48, 52, '88 rpm'),
      cd('c', 6, 42, 48),
    ],
  },
  {
    id: 'rec-post-fondo-50',
    category: 'recovery',
    difficulty: 'intermediate',
    titleVi: 'Phục hồi sau đường dài 50p',
    titleEn: '50m Post-Fondo Flush',
    focusVi: 'Xả mỏi gân cơ sau buổi đạp >90 phút cuối tuần',
    focusEn: 'Circulation ride for tired weekend endurance legs',
    coachNoteVi: 'Uống thêm điện giải nhẹ trong buổi và giữ nhịp tim dưới 68% max.',
    coachNoteEn: 'Sip light electrolytes and cap heart rate in low Zone 1.',
    cadenceTarget: '90-94 rpm',
    blocks: [
      wu('w', 8, 42, 50),
      seg('m1', 'rest', 'Z1 đều chân', 'Easy Z1 rhythm', 34 * 60, 48, 55, '90-94 rpm'),
      cd('c', 8, 42, 46),
    ],
  },
  {
    id: 'rec-single-leg-tech-40',
    category: 'recovery',
    difficulty: 'intermediate',
    titleVi: 'Kỹ thuật chân tròn 40p',
    titleEn: '40m Pedal Symmetry Drills',
    focusVi: 'Cân bằng lực trái phải và triệt điểm chết 12 giờ',
    focusEn: 'Even pedal stroke and top dead-spot sweep',
    coachNoteVi: 'Tập trung miết nhẹ bàn đạp qua đỉnh 12 giờ ở các đoạn tăng nhịp 96 rpm.',
    coachNoteEn: 'Sweep lightly across top dead center during each smooth 96 rpm block.',
    cadenceTarget: '85-96 rpm',
    blocks: [
      wu('w', 8, 44, 52),
      ...rep('sl', 5, 2 * 60, 56, 60, 'Tập quét bàn đạp', 'Smooth sweep', '96 rpm', 3 * 60, 48, 52, '86 rpm'),
      cd('c', 10, 42, 48),
    ],
  },
  {
    id: 'rec-deload-touch-45',
    category: 'recovery',
    difficulty: 'intermediate',
    titleVi: 'Tuần xả tải chạm nhịp 45p',
    titleEn: '45m Deload Touch-Up',
    focusVi: 'Giữ cảm giác cơ bắp trong tuần giảm tải mà không gây stress',
    focusEn: 'Keep neuromuscular snap alive during recovery week',
    coachNoteVi: 'Hai đoạn ngắn 90s vùng Z3 giúp giữ nhịp tim phổi trong khi vẫn giảm tải tuần.',
    coachNoteEn: 'Two brief 90s Z3 touches preserve leg tension without lifting fatigue.',
    cadenceTarget: '90-95 rpm',
    blocks: [
      wu('w', 8, 46, 56),
      seg('base', 'steady', 'Z2 nhẹ', 'Easy Z2', 12 * 60, 60, 64, '90 rpm'),
      ...rep('dl', 2, 90, 76, 80, 'Chạm nhịp Z3', 'Brief Z3 touch', '94 rpm', 6 * 60, 50, 54, '88 rpm'),
      seg('tail', 'rest', 'Z1 xả cơ', 'Z1 unwind', 10 * 60, 48, 52, '90 rpm'),
      cd('c', 6, 44, 48),
    ],
  },

  // 2. ENDURANCE (8)
  {
    id: 'end-base-45',
    category: 'endurance',
    difficulty: 'beginner',
    titleVi: 'Nền hiếu khí cơ bản 45p',
    titleEn: '45m Foundation Z2 Cruise',
    focusVi: 'Xây nền tim mạch và thói quen giữ đều Watt Z2',
    focusEn: 'Consistent Zone 2 aerobic base pacing',
    coachNoteVi: 'Giữ công suất ổn định trong vùng Z2, nói chuyện trọn câu vẫn thoải mái.',
    coachNoteEn: 'Hold steady Z2 power where speaking full sentences feels natural.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 7, 48, 62),
      seg('m', 'steady', 'Z2 nền hiếu khí', 'Zone 2 aerobic', 32 * 60, 65, 72, '88-92 rpm'),
      cd('c', 6, 45, 55),
    ],
  },
  {
    id: 'end-steady-60',
    category: 'endurance',
    difficulty: 'beginner',
    titleVi: 'Đều chân đốt mỡ 60p',
    titleEn: '60m FatMax Aerobic Ride',
    focusVi: 'Tối ưu oxy hoá chất béo quanh 68-73% FTP',
    focusEn: 'Target FatMax efficiency around 68-73% FTP',
    coachNoteVi: 'Nhổm khỏi yên 15 giây mỗi 12 phút để máu lưu thông tốt hơn.',
    coachNoteEn: 'Stand briefly for 15 seconds every 12 minutes for saddle relief.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 8, 50, 64),
      seg('m', 'steady', 'FatMax Z2', 'FatMax steady Z2', 45 * 60, 68, 73, '88-92 rpm'),
      cd('c', 7, 46, 56),
    ],
  },
  {
    id: 'end-cadence-mix-60',
    category: 'endurance',
    difficulty: 'intermediate',
    titleVi: 'Nền Z2 đổi guồng chân 60p',
    titleEn: '60m Cadence-Shifted Z2',
    focusVi: 'Phối hợp nhịp chậm 80 rpm và nhịp nhanh 98 rpm trên cùng công suất',
    focusEn: 'Pair 80 rpm tension and 98 rpm leg speed at Z2 power',
    coachNoteVi: 'Đổi guồng nhưng giữ Watt cố định giúp linh hoạt cơ chế phát lực.',
    coachNoteEn: 'Hold constant wattage across cadence shifts to sharpen recruitment.',
    cadenceTarget: '80-98 rpm',
    blocks: [
      wu('w', 8, 48, 62),
      ...rep('cm', 4, 5 * 60, 68, 72, 'Z2 nhịp 96 rpm', 'Z2 96 rpm spin', '96-100 rpm', 5 * 60, 66, 70, '78-82 rpm'),
      seg('tail', 'steady', 'Z2 tự nhiên', 'Natural Z2', 10 * 60, 66, 70, '88 rpm'),
      cd('c', 7, 46, 55),
    ],
  },
  {
    id: 'end-progressive-75',
    category: 'endurance',
    difficulty: 'intermediate',
    titleVi: 'Z2 tăng bậc 75p',
    titleEn: '75m Progressive Endurance',
    focusVi: 'Tăng dần nhẹ nhàng từ Z2 thấp lên sát trần Z2-Z3',
    focusEn: 'Step gradually from low Z2 to upper aerobic ceiling',
    coachNoteVi: 'Bù thêm 40g tinh bột trong bình nước từ phút thứ 20 trở đi.',
    coachNoteEn: 'Start sipping ~40g carb mix after minute 20 to support rising pace.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 8, 50, 62),
      seg('e1', 'steady', 'Nền Z2 thấp', 'Low Z2 build', 20 * 60, 63, 68, '88 rpm'),
      seg('e2', 'steady', 'Z2 trung tâm', 'Mid Z2 steady', 22 * 60, 70, 74, '90 rpm'),
      seg('e3', 'steady', 'Trần Z2-Z3', 'Upper aerobic', 18 * 60, 75, 78, '90 rpm'),
      cd('c', 7, 46, 56),
    ],
  },
  {
    id: 'end-spinouts-75',
    category: 'endurance',
    difficulty: 'intermediate',
    titleVi: 'Nền bền kèm bung tốc 75p',
    titleEn: '75m Z2 with Fast Spinouts',
    focusVi: 'Giữ sợi cơ nhanh tươi tỉnh giữa buổi nền 75 phút',
    focusEn: 'Sprinkle 20s quick leg bursts inside a long Z2 ride',
    coachNoteVi: 'Bốn đoạn tăng tốc ngắn 20s chỉ đẩy guồng nhanh mượt, rồi thả về ngay Z2.',
    coachNoteEn: 'Snap smoothly up for 20s spinouts then settle straight back into Z2.',
    cadenceTarget: '88-105 rpm',
    blocks: [
      wu('w', 8, 50, 64),
      ...rep('sp', 4, 20, 118, 128, 'Bung guồng 20s', '20s spinout', '104-110 rpm', 14 * 60, 68, 72, '88 rpm'),
      seg('hold', 'steady', 'Z2 ổn định', 'Steady Z2 hold', 15 * 60, 68, 72, '90 rpm'),
      cd('c', 9, 45, 55),
    ],
  },
  {
    id: 'end-double-block-90',
    category: 'endurance',
    difficulty: 'intermediate',
    titleVi: 'Hai khối bền 90p',
    titleEn: '90m Dual-Block Aerobic',
    focusVi: 'Nâng sức bền tim mạch trong nhà mà không nhàm chán',
    focusEn: 'Break 90m indoor aerobic volume into two clean halves',
    coachNoteVi: 'Chuẩn bị 2 bình nước và quạt thổi thẳng; nạp đều 45-60g tinh bột/giờ.',
    coachNoteEn: 'Keep twin bottles handy and fuel 45-60g carbs per hour.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 10, 50, 64),
      seg('b1', 'steady', 'Khối 1 Z2 đều', 'Block 1 steady Z2', 35 * 60, 68, 73, '88 rpm'),
      seg('r1', 'rest', 'Thả chân giữa buổi', 'Mid-ride Z1 relief', 4 * 60, 52, 56, '88 rpm'),
      seg('b2', 'steady', 'Khối 2 Z2 vững', 'Block 2 steady Z2', 34 * 60, 70, 75, '90 rpm'),
      cd('c', 7, 45, 55),
    ],
  },
  {
    id: 'end-tempo-touch-90',
    category: 'endurance',
    difficulty: 'advanced',
    titleVi: 'Đường dài chạm Tempo 90p',
    titleEn: '90m Endurance + Tempo Finish',
    focusVi: 'Đạp 20 phút Tempo cuối buổi khi cơ bắp đã tích mệt',
    focusEn: 'Finish a 90m Z2 session with 20m steady Tempo on tired legs',
    coachNoteVi: 'Đoạn Tempo cuối rèn độ lì cuối cuộc đua đường trường mà không quá tải.',
    coachNoteEn: 'The closing Tempo surge builds late-race durability cleanly.',
    cadenceTarget: '88-92 rpm',
    blocks: [
      wu('w', 10, 50, 64),
      seg('base', 'steady', 'Nền Z2 dài', 'Long Z2 base', 52 * 60, 68, 73, '88-92 rpm'),
      seg('fin', 'work', 'Kết thúc Tempo', 'Closing Tempo', 20 * 60, 77, 81, '90 rpm'),
      cd('c', 8, 45, 55),
    ],
  },
  {
    id: 'end-long-indoor-120',
    category: 'endurance',
    difficulty: 'advanced',
    titleVi: 'Gran Fondo trong nhà 120p',
    titleEn: '120m Indoor Aerobic Century',
    focusVi: 'Tích luỹ 2 giờ hiếu khí chuẩn bị cự ly 100+ km',
    focusEn: 'Full 2-hour indoor endurance block for Gran Fondo stamina',
    coachNoteVi: 'Chia mỗi giờ uống 1 bình 500ml và 60-75g carb; đứng đạp nhẹ mỗi 15 phút.',
    coachNoteEn: 'Target 60-75g carbs and one 500ml bottle per hour with posture breaks.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 10, 48, 63),
      seg('s1', 'steady', 'Chặng 1 Z2', 'Leg 1 steady Z2', 35 * 60, 67, 72, '88 rpm'),
      seg('s2', 'steady', 'Chặng 2 Z2/Z3 nhẹ', 'Leg 2 brisk Z2', 30 * 60, 72, 76, '90 rpm'),
      seg('m1', 'rest', 'Thả lỏng 5 phút', 'Mid-ride reset', 5 * 60, 52, 56, '88 rpm'),
      seg('s3', 'steady', 'Chặng 3 Z2 vững', 'Leg 3 strong Z2', 32 * 60, 70, 74, '90 rpm'),
      cd('c', 8, 45, 55),
    ],
  },

  // 3. TEMPO (8)
  {
    id: 'tem-intro-2x15',
    category: 'tempo',
    difficulty: 'beginner',
    titleVi: 'Tempo nhập môn 2×15p',
    titleEn: 'Tempo Starter 2x15m',
    focusVi: 'Làm quen nhịp Z3 78-82% giữ đều chân',
    focusEn: 'First structured dose of steady Z3 aerobic torque',
    coachNoteVi: 'Cảm giác hơi nặng bắp đùi nhưng vẫn kiểm soát hơi thở êm.',
    coachNoteEn: 'Feel steady leg pressure while breathing stays deep and rhythmic.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 8, 50, 66),
      ...rep('t1', 2, 15 * 60, 78, 82, 'Tempo Z3', 'Z3 Tempo', '88-90 rpm', 5 * 60, 52, 58, '88 rpm'),
      cd('c', 7, 45, 56),
    ],
  },
  {
    id: 'tem-triple-3x12',
    category: 'tempo',
    difficulty: 'beginner',
    titleVi: 'Nhịp đều 3×12p',
    titleEn: 'Tempo 3x12m Rhythm',
    focusVi: 'Ba tổ Z3 đều đặn rèn sức bền cơ bắp',
    focusEn: 'Three balanced 12m Z3 intervals with brisk recoveries',
    coachNoteVi: 'Nghỉ giữa tổ 3 phút vừa đủ hạ nhịp tim mà vẫn giữ ấm cơ.',
    coachNoteEn: 'Keep recoveries brief at 3m to stay warm and rhythm-locked.',
    cadenceTarget: '88-92 rpm',
    blocks: [
      wu('w', 8, 50, 66),
      ...rep('t2', 3, 12 * 60, 79, 83, 'Tempo nhịp đều', 'Steady Tempo', '88-92 rpm', 3 * 60, 54, 60, '88 rpm'),
      cd('c', 6, 45, 56),
    ],
  },
  {
    id: 'tem-continuous-30',
    category: 'tempo',
    difficulty: 'intermediate',
    titleVi: 'Tempo liên tục 1×30p',
    titleEn: 'Tempo 1x30m Steady',
    focusVi: 'Đạp liên mạch nửa giờ vùng 78-83% mô phỏng gió ngược',
    focusEn: 'Unbroken 30m Z3 cruise for flat headwind resilience',
    coachNoteVi: 'Giữ thân trên thả lỏng và guồng chân đều 88-92 rpm trọn 30 phút.',
    coachNoteEn: 'Drop your shoulders and hold 88-92 rpm across the full 30m push.',
    cadenceTarget: '88-92 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      seg('m', 'work', '30p Tempo liền mạch', '30m non-stop Tempo', 30 * 60, 78, 83, '88-92 rpm'),
      cd('c', 10, 45, 56),
    ],
  },
  {
    id: 'tem-long-2x20',
    category: 'tempo',
    difficulty: 'intermediate',
    titleVi: 'Tempo sức bền 2×20p',
    titleEn: 'Tempo 2x20m Cruiser',
    focusVi: 'Kéo dài thời lượng dưới tải Z3 lên 40 phút chất lượng',
    focusEn: 'Build 40 minutes of total Z3 aerobic strength',
    coachNoteVi: 'Tổ 2 giữ nguyên Watt như tổ 1; tránh đánh vượt sang Sweet Spot sớm.',
    coachNoteEn: 'Match opening power in set two without creeping into Sweet Spot.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...rep('t4', 2, 20 * 60, 79, 84, 'Tempo 20p', '20m Tempo', '86-90 rpm', 5 * 60, 54, 60, '88 rpm'),
      cd('c', 10, 45, 56),
    ],
  },
  {
    id: 'tem-cadence-burst-60',
    category: 'tempo',
    difficulty: 'intermediate',
    titleVi: 'Tempo xen bứt nhịp 60p',
    titleEn: '60m Tempo with Cadence Pops',
    focusVi: 'Cứ 4 phút Tempo đều có 30s xoay nhanh phá ì chân',
    focusEn: 'Snap cadence up for 30s every 4m inside Tempo blocks',
    coachNoteVi: 'Đổi tư thế nhẹ khi đẩy lên 88% FTP trong 30 giây rồi quay lại 80%.',
    coachNoteEn: 'Lift briefly to 88% FTP for 30s bursts then settle smoothly back.',
    cadenceTarget: '86-98 rpm',
    blocks: [
      wu('w', 8, 50, 68),
      ...overUnderBlocks('tb', 3, 3, 4 * 60, 78, 82, 30, 86, 90, 3 * 60, {
        aVi: 'Tempo đều',
        aEn: 'Steady Tempo',
        aCad: '86-90 rpm',
        bVi: 'Bứt nhịp 30s',
        bEn: '30s Cadence Pop',
        bCad: '96-100 rpm',
      }),
      cd('c', 5, 45, 56),
    ],
  },
  {
    id: 'tem-crescendo-60',
    category: 'tempo',
    difficulty: 'intermediate',
    titleVi: 'Tempo leo dốc dần 60p',
    titleEn: '60m Progressive Tempo Climb',
    focusVi: 'Nâng từng nấc từ Z2 cao xuyên qua Z3 tới mép Sweet Spot',
    focusEn: 'Step steadily from high Z2 through Z3 to Sweet Spot edge',
    coachNoteVi: 'Mỗi bậc 10 phút tăng 4-5% FTP giúp cơ bắp quen tải tăng dần.',
    coachNoteEn: 'Each 10m rung adds 4-5% FTP for smooth progressive load.',
    cadenceTarget: '86-90 rpm',
    blocks: [
      wu('w', 8, 50, 66),
      seg('s1', 'steady', 'Nấc 1 (74%)', 'Step 1 (74%)', 10 * 60, 73, 76, '88 rpm'),
      seg('s2', 'work', 'Nấc 2 (79%)', 'Step 2 (79%)', 10 * 60, 78, 81, '88 rpm'),
      seg('s3', 'work', 'Nấc 3 (84%)', 'Step 3 (84%)', 10 * 60, 82, 86, '88 rpm'),
      seg('r1', 'rest', 'Thả 4 phút', '4m reset', 4 * 60, 52, 56, '88 rpm'),
      seg('s4', 'work', 'Chốt nhịp 85%', 'Closing 85%', 10 * 60, 83, 87, '90 rpm'),
      cd('c', 8, 45, 56),
    ],
  },
  {
    id: 'tem-undulating-75',
    category: 'tempo',
    difficulty: 'advanced',
    titleVi: 'Tempo lượn sóng 75p',
    titleEn: '75m Rolling Road Tempo',
    focusVi: 'Mô phỏng địa hình gợn sóng 76% đến 87% không ngắt quãng',
    focusEn: 'Simulate rolling terrain shifting between 76% and 87% FTP',
    coachNoteVi: 'Đừng xả hoàn toàn sau đoạn 87%, giữ lực 76% để cải thiện tái sử dụng lactate.',
    coachNoteEn: 'Keep pressure at 76% between surges to train active clearance.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...overUnderBlocks('ro', 2, 4, 4 * 60, 75, 78, 2 * 60, 85, 88, 5 * 60, {
        aVi: 'Z2/Z3 êm',
        aEn: 'Steady Roll',
        aCad: '88 rpm',
        bVi: 'Nhịp dốc nhẹ',
        bEn: 'Crest Tempo',
        bCad: '88-92 rpm',
      }),
      seg('tail', 'steady', 'Z2 kéo dài', 'Aerobic tail', 7 * 60, 68, 72, '88 rpm'),
      cd('c', 5, 45, 56),
    ],
  },
  {
    id: 'tem-enduro-90',
    category: 'tempo',
    difficulty: 'advanced',
    titleVi: 'Tempo bền bỉ 90p (3×20p)',
    titleEn: '90m Tempo Triple 3x20m',
    focusVi: 'Một giờ thực chất vùng Z3 giúp tăng dự trữ glycogen cơ',
    focusEn: 'Complete 60 minutes at Z3 pace inside a 90m aerobic session',
    coachNoteVi: 'Uống nước carb đều mỗi 15 phút; mục tiêu cuối tổ 3 không tụt guồng.',
    coachNoteEn: 'Fuel consistently every 15m so set three holds target cadence cleanly.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 10, 50, 66),
      ...rep('t8', 3, 20 * 60, 78, 83, 'Tempo 20p', '20m Tempo', '86-90 rpm', 5 * 60, 54, 58, '88 rpm'),
      cd('c', 10, 45, 56),
    ],
  },

  // 4. SWEET SPOT (8)
  {
    id: 'ss-intro-3x8',
    category: 'sweet_spot',
    difficulty: 'beginner',
    titleVi: 'Sweet Spot cơ bản 3×8p',
    titleEn: 'Sweet Spot 3x8m Intro',
    focusVi: 'Làm quen ngưỡng Điểm Ngọt 88-92% nâng FTP ít mỏi',
    focusEn: 'Efficient 88-92% FTP building block for busy schedules',
    coachNoteVi: 'Giữ đều 85-90 rpm, không giật mạnh đầu tổ để sang tổ 3 vẫn sung sức.',
    coachNoteEn: 'Pace opening minutes smoothly at 85-90 rpm so set three feels strong.',
    cadenceTarget: '85-90 rpm',
    blocks: [
      wu('w', 9, 50, 68),
      ...rep('ss1', 3, 8 * 60, 88, 92, 'Sweet Spot', 'Sweet Spot', '86-90 rpm', 3 * 60, 54, 58, '88 rpm'),
      cd('c', 6, 45, 56),
    ],
  },
  {
    id: 'ss-classic-3x10',
    category: 'sweet_spot',
    difficulty: 'beginner',
    titleVi: 'Sweet Spot chuẩn mực 3×10p',
    titleEn: 'Sweet Spot 3x10m Classic',
    focusVi: '30 phút Điểm Ngọt cốt lõi cân bằng công suất và hồi phục',
    focusEn: 'Core 30m Sweet Spot volume with short active recoveries',
    coachNoteVi: 'Nhả nhẹ vai, hít thở bụng sâu và duy trì Watt ổn định ở 90%.',
    coachNoteEn: 'Relax your upper body and settle squarely on 90% FTP.',
    cadenceTarget: '85-90 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...rep('ss2', 3, 10 * 60, 88, 92, 'Sweet Spot', 'Sweet Spot', '85-90 rpm', 3 * 60, 52, 58, '88 rpm'),
      cd('c', 7, 45, 56),
    ],
  },
  {
    id: 'ss-twin-2x15',
    category: 'sweet_spot',
    difficulty: 'intermediate',
    titleVi: 'Sweet Spot kép 2×15p',
    titleEn: 'Sweet Spot 2x15m Sustained',
    focusVi: 'Kéo dài mỗi tổ lên 15 phút rèn tâm lý giữ đều lực',
    focusEn: 'Longer 15m continuous Sweet Spot segments',
    coachNoteVi: 'Nghỉ 4 phút giữa hai tổ để bổ sung nước và sẵn sàng cho nhịp ổn định.',
    coachNoteEn: 'Use the 4m recovery to hydrate before locking into block two.',
    cadenceTarget: '85-90 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...rep('ss3', 2, 15 * 60, 89, 93, 'Sweet Spot 15p', '15m Sweet Spot', '85-90 rpm', 4 * 60, 52, 58, '88 rpm'),
      cd('c', 8, 45, 56),
    ],
  },
  {
    id: 'ss-quad-4x8',
    category: 'sweet_spot',
    difficulty: 'intermediate',
    titleVi: 'Sweet Spot 4×8p nhanh gọn',
    titleEn: 'Sweet Spot 4x8m Builder',
    focusVi: 'Tích luỹ 32 phút vùng SS với quãng nghỉ ngắn 2 phút 30 giây',
    focusEn: 'Accumulate 32m Sweet Spot time using compact 2.5m breaks',
    coachNoteVi: 'Nghỉ ngắn giúp duy trì áp lực hiếu khí cao mà vẫn bảo toàn chân.',
    coachNoteEn: 'Short rests maintain aerobic demand while guarding muscular freshness.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...rep('ss4', 4, 8 * 60, 88, 93, 'Sweet Spot', 'Sweet Spot', '86-90 rpm', 150, 54, 58, '88 rpm'),
      cd('c', 7, 45, 56),
    ],
  },
  {
    id: 'ss-triple-3x12',
    category: 'sweet_spot',
    difficulty: 'intermediate',
    titleVi: 'Sweet Spot 3×12p nâng nền',
    titleEn: 'Sweet Spot 3x12m Progressor',
    focusVi: '36 phút chất lượng nâng trần công suất cận ngưỡng',
    focusEn: 'Step up to 36 minutes at 89-93% FTP',
    coachNoteVi: 'Nếu dùng chế độ ERG hãy tắt tính năng giảm đột ngột và giữ guồng trên 84 rpm.',
    coachNoteEn: 'Stay above 84 rpm in ERG mode so trainer resistance stays smooth.',
    cadenceTarget: '85-92 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...rep('ss5', 3, 12 * 60, 89, 93, 'Sweet Spot 12p', '12m Sweet Spot', '85-90 rpm', 3 * 60, 54, 58, '88 rpm'),
      cd('c', 8, 45, 56),
    ],
  },
  {
    id: 'ss-two-twenty',
    category: 'sweet_spot',
    difficulty: 'advanced',
    titleVi: 'Sweet Spot kinh điển 2×20p',
    titleEn: 'Sweet Spot 2x20m Classic',
    focusVi: 'Bài chủ lực kinh điển 40 phút vùng 88-94% nâng FTP nhanh',
    focusEn: 'Benchmark 40m Sweet Spot stimulus for strong FTP adaptation',
    coachNoteVi: 'Quạt mạnh + uống 500ml nước carb trong suốt 65 phút để không trôi nhịp tim.',
    coachNoteEn: 'Run strong cooling and fuel steadily to prevent cardiac drift.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...rep('ss6', 2, 20 * 60, 88, 94, 'Sweet Spot 20p', '20m Sweet Spot', '86-92 rpm', 5 * 60, 54, 58, '88 rpm'),
      cd('c', 10, 45, 56),
    ],
  },
  {
    id: 'ss-progressive-60',
    category: 'sweet_spot',
    difficulty: 'intermediate',
    titleVi: 'Sweet Spot bậc thang 60p',
    titleEn: '60m Step-Up Sweet Spot',
    focusVi: 'Tăng dần 88% → 91% → 94% FTP trong hai tổ 16 phút',
    focusEn: 'Ramp internally from 88% to 94% across two 16m blocks',
    coachNoteVi: 'Khởi đầu êm 88% ở 6 phút đầu để chân nóng đều trước khi siết lên 94%.',
    coachNoteEn: 'Open conservatively at 88% before finishing each block at 94%.',
    cadenceTarget: '86-92 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      seg('a1', 'work', 'SS Mở đầu (88%)', 'SS Open (88%)', 6 * 60, 87, 89, '88 rpm'),
      seg('a2', 'work', 'SS Giữa (91%)', 'SS Mid (91%)', 5 * 60, 90, 92, '88 rpm'),
      seg('a3', 'work', 'SS Đỉnh (94%)', 'SS Finish (94%)', 5 * 60, 93, 95, '90 rpm'),
      seg('r1', 'rest', 'Nghỉ giữa hai tổ', 'Mid recovery', 6 * 60, 52, 58, '88 rpm'),
      seg('b1', 'work', 'SS Mở đầu (88%)', 'SS Open (88%)', 6 * 60, 87, 89, '88 rpm'),
      seg('b2', 'work', 'SS Giữa (91%)', 'SS Mid (91%)', 5 * 60, 90, 92, '88 rpm'),
      seg('b3', 'work', 'SS Đỉnh (94%)', 'SS Finish (94%)', 5 * 60, 93, 95, '90 rpm'),
      cd('c', 12, 45, 56),
    ],
  },
  {
    id: 'ss-endurance-mix-90',
    category: 'sweet_spot',
    difficulty: 'advanced',
    titleVi: 'Sweet Spot 3×15p + Nền Z2 90p',
    titleEn: '90m Sweet Spot 3x15m + Endurance',
    focusVi: '45 phút Điểm Ngọt kèm 20 phút Z2 kết buổi rèn sức bền đường dài',
    focusEn: 'Pair 45m Sweet Spot work with an aerobic Z2 fatigue tail',
    coachNoteVi: 'Cần chuẩn bị ít nhất 60g tinh bột để đoạn Z2 cuối không bị hụt đường.',
    coachNoteEn: 'Pack at least 60g carbs so the closing Z2 block finishes strong.',
    cadenceTarget: '85-92 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...rep('ss8', 3, 15 * 60, 88, 93, 'Sweet Spot 15p', '15m Sweet Spot', '86-90 rpm', 4 * 60, 54, 58, '88 rpm'),
      seg('end', 'steady', 'Kéo dài Z2 cuối', 'Closing Z2 finish', 19 * 60, 68, 72, '88 rpm'),
      cd('c', 8, 45, 56),
    ],
  },

  // 5. OVER-UNDERS (8)
  {
    id: 'ou-intro-3x6',
    category: 'over_unders',
    difficulty: 'beginner',
    titleVi: 'Trên-Dưới ngưỡng nhập môn 3×6p',
    titleEn: 'Over-Under 3x6m Starter',
    focusVi: 'Tập xả lactate ngay trong lúc đạp ở 90% ↔ 102% FTP',
    focusEn: 'Train lactate clearance shifting between 90% and 102%',
    coachNoteVi: 'Giữ phần dưới ngưỡng đều lực; tránh thả chân làm mất kích thích đào thải.',
    coachNoteEn: 'Stay firm during each 90% under phase instead of coasting.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 10, 50, 70),
      ...overUnderBlocks('ou1', 3, 3, 60, 89, 92, 60, 100, 104, 4 * 60),
      cd('c', 8, 45, 56),
    ],
  },
  {
    id: 'ou-classic-3x8',
    category: 'over_unders',
    difficulty: 'intermediate',
    titleVi: 'Trên-Dưới ngưỡng chuẩn 3×8p',
    titleEn: 'Over-Under 3x8m 2m/1m',
    focusVi: 'Hai phút 92% rồi tăng 1 phút 105% xử lý cơn rát chân',
    focusEn: '2m at 92% into 1m at 105% surges for clearance capacity',
    coachNoteVi: 'Đoạn Over 1 phút tăng guồng nhẹ 2-4 rpm thay vì gồng đùi nặng.',
    coachNoteEn: 'Lift cadence 2-4 rpm for each 105% surge rather than mashing.',
    cadenceTarget: '88-95 rpm',
    blocks: [
      wu('w', 10, 50, 70),
      ...overUnderBlocks('ou2', 3, 2, 120, 90, 93, 60, 103, 106, 4 * 60),
      seg('f', 'steady', 'Giữ chân Z2', 'Z2 settle', 10 * 60, 65, 70, '88 rpm'),
      cd('c', 7, 45, 56),
    ],
  },
  {
    id: 'ou-twin-2x12',
    category: 'over_unders',
    difficulty: 'intermediate',
    titleVi: 'Trên-Dưới ngưỡng 2×12p',
    titleEn: 'Over-Under 2x12m Endurance Clear',
    focusVi: 'Tổ 12 phút kéo dài rèn khả năng hồi ngay giữa nhịp đua',
    focusEn: 'Extended 12m over-under blocks for sustained race tempo',
    coachNoteVi: 'Thở sâu có nhịp ở mỗi lần quay về 90% FTP để đưa nhịp tim xuống.',
    coachNoteEn: 'Take two deep breaths right as power settles back to 90%.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 10, 50, 70),
      ...overUnderBlocks('ou3', 2, 4, 120, 88, 92, 60, 102, 106, 5 * 60),
      cd('c', 9, 45, 56),
    ],
  },
  {
    id: 'ou-quad-4x6',
    category: 'over_unders',
    difficulty: 'intermediate',
    titleVi: 'Trên-Dưới ngưỡng 4×6p tốc độ',
    titleEn: 'Over-Under 4x6m Brisk',
    focusVi: 'Chuyển nhanh 90s dưới / 30s bứt 110% theo nhịp kéo peloton',
    focusEn: 'Rapid 90s under / 30s 110% surges matching pack accelerations',
    coachNoteVi: 'Phù hợp chuẩn bị nhóm tốc độ cao hay có pha bứt dốc ngắn.',
    coachNoteEn: 'Ideal prep for fast group rides with punchy mid-climb surges.',
    cadenceTarget: '90-96 rpm',
    blocks: [
      wu('w', 10, 50, 70),
      ...overUnderBlocks('ou4', 4, 3, 90, 90, 93, 30, 108, 112, 3 * 60),
      cd('c', 7, 45, 56),
    ],
  },
  {
    id: 'ou-step-ladder-60',
    category: 'over_unders',
    difficulty: 'intermediate',
    titleVi: 'Bậc thang Trên-Dưới 60p',
    titleEn: '60m Progressive Over-Unders',
    focusVi: 'Độ cao nhịp Over tăng dần qua từng tổ 3×9 phút',
    focusEn: 'Three 9m sets raising the over target from 103% to 108%',
    coachNoteVi: 'Giữ sạch kỹ thuật đạp khi độ gắt tăng lên ở tổ cuối.',
    coachNoteEn: 'Stay smooth through the dead spots when set three climbs to 108%.',
    cadenceTarget: '88-95 rpm',
    blocks: [
      wu('w', 12, 50, 70),
      ...overUnderBlocks('oul1', 1, 3, 120, 90, 92, 60, 102, 104, 0),
      seg('r1', 'rest', 'Nghỉ tổ 1', 'Rest 1', 5 * 60, 52, 56, '88 rpm'),
      ...overUnderBlocks('oul2', 1, 3, 120, 90, 93, 60, 104, 106, 0),
      seg('r2', 'rest', 'Nghỉ tổ 2', 'Rest 2', 5 * 60, 52, 56, '88 rpm'),
      ...overUnderBlocks('oul3', 1, 3, 120, 91, 94, 60, 106, 109, 0),
      cd('c', 11, 45, 56),
    ],
  },
  {
    id: 'ou-3x9-flush',
    category: 'over_unders',
    difficulty: 'advanced',
    titleVi: 'Trên-Dưới ngưỡng 3×9p xả gắt',
    titleEn: 'Over-Under 3x9m 93/106%',
    focusVi: 'Ép sát ngưỡng LT2 bằng pha dưới 93% và pha trên 106%',
    focusEn: 'High-pressure 93% unders paired with 106% overs',
    coachNoteVi: 'Độ chênh nhỏ nhưng áp lực liên tục cao; ưu tiên phòng mát và đủ nước.',
    coachNoteEn: 'High continuous load across 27 work minutes; maximize cooling.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...overUnderBlocks('ou6', 3, 3, 120, 92, 94, 60, 105, 108, 4 * 60),
      cd('c', 9, 45, 56),
    ],
  },
  {
    id: 'ou-race-surge-70',
    category: 'over_unders',
    difficulty: 'advanced',
    titleVi: 'Bắt nhịp thoát nhóm 70p',
    titleEn: '70m Breakaway Over-Unders',
    focusVi: 'Bùng nổ 45s @ 112% rồi giữ tốc 2m15s @ 94% cắt đuôi',
    focusEn: '45s @ 112% attacks into 2m15s @ 94% breakaway tempo',
    coachNoteVi: 'Giống hệt tình huống tấn công rồi giữ nhịp ổn định giữ khoảng cách.',
    coachNoteEn: 'Rehearses surging off the front then settling immediately at 94%.',
    cadenceTarget: '90-98 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...overUnderBlocks('ou7', 3, 3, 135, 92, 95, 45, 110, 114, 5 * 60),
      seg('fin', 'steady', 'Z2 hạ nhiệt', 'Z2 cool cruise', 13 * 60, 64, 68, '88 rpm'),
      cd('c', 10, 45, 56),
    ],
  },
  {
    id: 'ou-championship-75',
    category: 'over_unders',
    difficulty: 'advanced',
    titleVi: 'Trên-Dưới ngưỡng 3×12p nâng cao',
    titleEn: 'Over-Under 3x12m Peak Clearance',
    focusVi: '36 phút Trên-Dưới nâng cao rèn sức bền ngưỡng cực đại',
    focusEn: '36m peak threshold clearance session with 3m/1m cycles',
    coachNoteVi: 'Chỉ chạy khi đã hồi phục tốt (readiness xanh) và ngủ đủ đêm trước.',
    coachNoteEn: 'Save for well-rested green readiness days to hit all surges cleanly.',
    cadenceTarget: '88-95 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...overUnderBlocks('ou8', 3, 3, 180, 90, 93, 60, 105, 108, 5 * 60),
      cd('c', 9, 45, 56),
    ],
  },

  // 6. THRESHOLD (8)
  {
    id: 'thr-intro-4x5',
    category: 'threshold',
    difficulty: 'beginner',
    titleVi: 'Ngưỡng FTP khởi đầu 4×5p',
    titleEn: 'Threshold 4x5m Opener',
    focusVi: 'Đạp 20 phút ở 96-100% FTP chia tổ ngắn dễ kiểm soát',
    focusEn: 'Accumulate 20m at 96-100% FTP via manageable 5m blocks',
    coachNoteVi: 'Giữ nhịp tim lên tự nhiên qua 2 phút đầu, không nhảy số quá gắt.',
    coachNoteEn: 'Let heart rate rise naturally across the first two minutes.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...rep('th1', 4, 5 * 60, 96, 100, 'Ngưỡng Z4', 'Z4 Threshold', '88-92 rpm', 150, 52, 58, '88 rpm'),
      cd('c', 7, 45, 56),
    ],
  },
  {
    id: 'thr-triple-3x8',
    category: 'threshold',
    difficulty: 'intermediate',
    titleVi: 'Ngưỡng Z4 3×8p',
    titleEn: 'Threshold 3x8m Steady',
    focusVi: '24 phút ngay sát FTP nâng trần công suất bền',
    focusEn: '24 minutes right at FTP for solid lactate threshold gains',
    coachNoteVi: 'Thả vai và tập trung lực kéo đều ở nửa sau từng tổ 8 phút.',
    coachNoteEn: 'Keep form tight through minutes 5 to 8 when fatigue builds.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...rep('th2', 3, 8 * 60, 97, 102, 'Ngưỡng Z4', 'Z4 Threshold', '88-92 rpm', 4 * 60, 52, 58, '88 rpm'),
      cd('c', 8, 45, 56),
    ],
  },
  {
    id: 'thr-twin-2x12',
    category: 'threshold',
    difficulty: 'intermediate',
    titleVi: 'Ngưỡng FTP 2×12p',
    titleEn: 'Threshold 2x12m Cruise',
    focusVi: 'Hai đoạn 12 phút kéo dài rèn nhịp Time Trial',
    focusEn: 'Paired 12m FTP intervals building sustained TT rhythm',
    coachNoteVi: 'Mỗi đoạn chỉ chạy một mức ổn định 98%, tiết kiệm sức để hoàn thành tròn.',
    coachNoteEn: 'Hold an even 98% FTP lock cleanly through both 12m efforts.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...rep('th3', 2, 12 * 60, 96, 100, 'Z4 12 phút', '12m Threshold', '88-92 rpm', 5 * 60, 52, 58, '88 rpm'),
      cd('c', 8, 45, 56),
    ],
  },
  {
    id: 'thr-cruise-3x10',
    category: 'threshold',
    difficulty: 'intermediate',
    titleVi: 'Ngưỡng chuẩn 3×10p',
    titleEn: 'Threshold 3x10m Benchmark',
    focusVi: 'Nửa giờ tổng tải ở 98-102% nâng TTE hiệu quả',
    focusEn: '30m cumulative threshold volume stretching Time to Exhaustion',
    coachNoteVi: 'Giữ nhịp thở 2 giây hít - 2 giây thở đều khi bước sang tổ 3.',
    coachNoteEn: 'Maintain a rhythmic 2-in 2-out breathing cadence into set three.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...rep('th4', 3, 10 * 60, 97, 102, 'Z4 10 phút', '10m Threshold', '88-92 rpm', 4 * 60, 52, 58, '88 rpm'),
      cd('c', 7, 45, 56),
    ],
  },
  {
    id: 'thr-long-2x15',
    category: 'threshold',
    difficulty: 'intermediate',
    titleVi: 'Ngưỡng dài 2×15p (98% FTP)',
    titleEn: 'Threshold 2x15m at 98%',
    focusVi: 'Kéo dài đoạn giữ ngưỡng sát FTP lên 15 phút liên tục',
    focusEn: 'Extend uninterrupted threshold duration to 15m blocks',
    coachNoteVi: 'Ngồi ổn định trên yên và giữ guồng quanh 90 rpm để giảm tải gân gối.',
    coachNoteEn: 'Stay seated around 90 rpm to keep muscular load sustainable.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...rep('th5', 2, 15 * 60, 96, 100, 'Z4 15 phút', '15m Threshold', '88-92 rpm', 5 * 60, 52, 58, '88 rpm'),
      cd('c', 10, 45, 56),
    ],
  },
  {
    id: 'thr-classic-2x20',
    category: 'threshold',
    difficulty: 'advanced',
    titleVi: 'Ngưỡng kinh điển 2×20p',
    titleEn: 'Classic 2x20m FTP',
    focusVi: 'Bài rèn TT/Leo đèo 40 phút ngay sát FTP (96-100%)',
    focusEn: 'Iconic 40m threshold anchor for time-trial and climbing fitness',
    coachNoteVi: 'Chia mỗi 20 phút thành 4 đoạn 5 phút tâm lý giúp giữ phong độ đến cuối.',
    coachNoteEn: 'Break each 20m effort mentally into four smooth 5m checkpoints.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 12, 50, 72),
      ...rep('th6', 2, 20 * 60, 96, 100, 'FTP 20 phút', '20m FTP', '88-92 rpm', 6 * 60, 52, 58, '88 rpm'),
      cd('c', 7, 45, 56),
    ],
  },
  {
    id: 'thr-quad-4x8',
    category: 'threshold',
    difficulty: 'advanced',
    titleVi: 'Ngưỡng mật độ cao 4×8p',
    titleEn: 'Threshold 4x8m High Density',
    focusVi: '32 phút 98-103% nâng chịu đựng axit lactic',
    focusEn: '32 minutes between 98% and 103% for high threshold stamina',
    coachNoteVi: 'Bốn phút nghỉ rất quý giá: thả lỏng cổ tay và uống ngụm nước mát.',
    coachNoteEn: 'Use the 4m recovery to shake tension from hands and cool down.',
    cadenceTarget: '88-94 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...rep('th7', 4, 8 * 60, 98, 103, 'Z4 cao 8p', '8m High Threshold', '90 rpm', 4 * 60, 52, 58, '88 rpm'),
      cd('c', 9, 45, 56),
    ],
  },
  {
    id: 'thr-ramp-steps-60',
    category: 'threshold',
    difficulty: 'advanced',
    titleVi: 'Ngưỡng tăng nấc 95→104%',
    titleEn: '60m Stepped Threshold 95-104%',
    focusVi: 'Hai tổ 15 phút chia 3 nấc tăng đều chạm trần trên FTP',
    focusEn: 'Two 15m stepped blocks climbing from 95% to 104% FTP',
    coachNoteVi: 'Không vội đẩy quá 96% trong 5 phút đầu; dành lực cho 5 phút chót 104%.',
    coachNoteEn: 'Hold back at 95% early so you nail the closing 104% surge.',
    cadenceTarget: '88-95 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      seg('a1', 'work', 'Z4 95%', 'Threshold 95%', 5 * 60, 94, 96, '88 rpm'),
      seg('a2', 'work', 'Z4 100%', 'Threshold 100%', 5 * 60, 99, 101, '90 rpm'),
      seg('a3', 'work', 'Z4+ 104%', 'Threshold+ 104%', 5 * 60, 103, 105, '92 rpm'),
      seg('r1', 'rest', 'Nghỉ 6 phút', '6m rest', 6 * 60, 52, 56, '88 rpm'),
      seg('b1', 'work', 'Z4 95%', 'Threshold 95%', 5 * 60, 94, 96, '88 rpm'),
      seg('b2', 'work', 'Z4 100%', 'Threshold 100%', 5 * 60, 99, 101, '90 rpm'),
      seg('b3', 'work', 'Z4+ 104%', 'Threshold+ 104%', 5 * 60, 103, 105, '92 rpm'),
      cd('c', 14, 45, 56),
    ],
  },

  // 7. VO2MAX (8)
  {
    id: 'vo2-classic-5x3',
    category: 'vo2max',
    difficulty: 'intermediate',
    titleVi: 'VO2max cổ điển 5×3p',
    titleEn: 'VO2max 5x3m at 112%',
    focusVi: '15 phút vùng Z5 mở rộng trần hấp thụ oxy tối đa',
    focusEn: '15 total Z5 minutes pushing aerobic oxygen ceiling',
    coachNoteVi: 'Guồng chân nhanh 95-102 rpm giúp giảm mỏi cơ đùi và đẩy nhịp tim nhanh.',
    coachNoteEn: 'Spin 95-102 rpm to raise breathing rate quickly without bogging legs down.',
    cadenceTarget: '94-102 rpm',
    blocks: [
      wu('w', 12, 50, 74),
      ...rep('v1', 5, 3 * 60, 110, 115, 'VO2max 3p', '3m VO2max', '96-102 rpm', 3 * 60, 50, 56, '88 rpm'),
      cd('c', 11, 45, 56),
    ],
  },
  {
    id: 'vo2-nordic-4x4',
    category: 'vo2max',
    difficulty: 'advanced',
    titleVi: 'VO2max 4×4p (110% FTP)',
    titleEn: 'VO2max 4x4m Nordic Block',
    focusVi: 'Bốn hiệp 4 phút tối đa thời gian nhịp tim nằm vùng Z5',
    focusEn: 'Four 4m pushes maximizing time at peak oxygen uptake',
    coachNoteVi: 'Khởi đầu mỗi tổ quanh 109-111% để trụ vững đủ cả 4 phút trọn vẹn.',
    coachNoteEn: 'Open around 109-111% so the final minute of each rep stays solid.',
    cadenceTarget: '94-100 rpm',
    blocks: [
      wu('w', 12, 50, 74),
      ...rep('v2', 4, 4 * 60, 108, 112, 'VO2max 4p', '4m VO2max', '94-100 rpm', 4 * 60, 50, 56, '88 rpm'),
      cd('c', 11, 45, 56),
    ],
  },
  {
    id: 'vo2-six-25m',
    category: 'vo2max',
    difficulty: 'intermediate',
    titleVi: 'VO2max 6×2,5p (115% FTP)',
    titleEn: 'VO2max 6x2.5m at 115%',
    focusVi: 'Cường độ cao hơn chút với 6 tổ gọn 2 phút 30 giây',
    focusEn: 'Six snappy 150s repetitions at 115% FTP',
    coachNoteVi: 'Giữ đồng đều cả 6 lần lên đỉnh; tránh bung quá 125% ở 2 tổ đầu.',
    coachNoteEn: 'Keep power uniform across all six reps rather than blowing up early.',
    cadenceTarget: '95-102 rpm',
    blocks: [
      wu('w', 12, 50, 74),
      ...rep('v3', 6, 150, 113, 118, 'VO2max 2.5p', '2.5m VO2', '95-102 rpm', 150, 50, 56, '88 rpm'),
      cd('c', 10, 45, 56),
    ],
  },
  {
    id: 'vo2-micro-30-30',
    category: 'vo2max',
    difficulty: 'beginner',
    titleVi: 'Biến tốc 30/30s (3×8p)',
    titleEn: '30/30s Micro-Intervals (3x8m)',
    focusVi: 'Tích luỹ VO2max êm bằng chuỗi 30s nhanh / 30s thả nhẹ',
    focusEn: 'Accumulate high VO2 minutes smoothly via 30s on / 30s off loops',
    coachNoteVi: 'Nghỉ chủ động 30s giữ mức 58% FTP giúp tim duy trì trạng thái cao.',
    coachNoteEn: 'Keep the 30s off segments spinning smoothly at ~58% FTP.',
    cadenceTarget: '92-102 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...overUnderBlocks('m30s1', 1, 8, 30, 116, 122, 30, 56, 60, 0, {
        aVi: '30s VO2max',
        aEn: '30s VO2 On',
        aCad: '98-104 rpm',
        bVi: '30s thả nhẹ',
        bEn: '30s Easy Float',
        bCad: '86-90 rpm',
      }),
      seg('mr1', 'rest', 'Nghỉ tổ 1', 'Set rest 1', 4 * 60, 50, 54, '88 rpm'),
      ...overUnderBlocks('m30s2', 1, 8, 30, 116, 122, 30, 56, 60, 0, {
        aVi: '30s VO2max',
        aEn: '30s VO2 On',
        aCad: '98-104 rpm',
        bVi: '30s thả nhẹ',
        bEn: '30s Easy Float',
        bCad: '86-90 rpm',
      }),
      seg('mr2', 'rest', 'Nghỉ tổ 2', 'Set rest 2', 4 * 60, 50, 54, '88 rpm'),
      ...overUnderBlocks('m30s3', 1, 8, 30, 116, 122, 30, 56, 60, 0, {
        aVi: '30s VO2max',
        aEn: '30s VO2 On',
        aCad: '98-104 rpm',
        bVi: '30s thả nhẹ',
        bEn: '30s Easy Float',
        bCad: '86-90 rpm',
      }),
      cd('c', 8, 45, 55),
    ],
  },
  {
    id: 'vo2-billat-40-20',
    category: 'vo2max',
    difficulty: 'advanced',
    titleVi: 'Chuỗi 40/20s (3×7p)',
    titleEn: '40/20s VO2 Series (3x7m)',
    focusVi: 'Tỉ lệ 2:1 (40s @ 120% / 20s @ 55%) ép nhịp tim đỉnh',
    focusEn: 'Classic 2:1 40/20 VO2max intervals holding sustained peak uptake',
    coachNoteVi: 'Đoạn 20s chỉ nhả nhẹ chứ không ngưng đạp; dùng tốc độ guồng cao suốt set.',
    coachNoteEn: 'Keep legs turning smoothly through every 20s float without braking.',
    cadenceTarget: '95-104 rpm',
    blocks: [
      wu('w', 12, 50, 74),
      ...overUnderBlocks('b40a', 1, 7, 40, 118, 122, 20, 52, 56, 0, {
        aVi: '40s VO2max',
        aEn: '40s VO2 On',
        aCad: '98-104 rpm',
        bVi: '20s thả nhẹ',
        bEn: '20s Easy Float',
        bCad: '86-90 rpm',
      }),
      seg('br1', 'rest', 'Nghỉ tổ 1', 'Set rest 1', 4 * 60, 48, 54, '88 rpm'),
      ...overUnderBlocks('b40b', 1, 7, 40, 118, 122, 20, 52, 56, 0, {
        aVi: '40s VO2max',
        aEn: '40s VO2 On',
        aCad: '98-104 rpm',
        bVi: '20s thả nhẹ',
        bEn: '20s Easy Float',
        bCad: '86-90 rpm',
      }),
      seg('br2', 'rest', 'Nghỉ tổ 2', 'Set rest 2', 4 * 60, 48, 54, '88 rpm'),
      ...overUnderBlocks('b40c', 1, 7, 40, 118, 122, 20, 52, 56, 0, {
        aVi: '40s VO2max',
        aEn: '40s VO2 On',
        aCad: '98-104 rpm',
        bVi: '20s thả nhẹ',
        bEn: '20s Easy Float',
        bCad: '86-90 rpm',
      }),
      cd('c', 9, 45, 55),
    ],
  },
  {
    id: 'vo2-pyramid-50',
    category: 'vo2max',
    difficulty: 'intermediate',
    titleVi: 'Kim tự tháp VO2max 50p',
    titleEn: '50m VO2max Pyramid (1-2-3-2-1m)',
    focusVi: 'Đổi chiều dài 1→2→3→2→1 phút tránh đơn điệu tâm lý',
    focusEn: 'Vary interval length up and down the 1-2-3-2-1m pyramid',
    coachNoteVi: 'Ở các tổ 1p đẩy lên 120%; sang tổ 3p hạ còn 112% giữ đều sức.',
    coachNoteEn: 'Hit 120% on 1m spikes and settle to 112% across the 3m peak.',
    cadenceTarget: '94-102 rpm',
    blocks: [
      wu('w', 12, 50, 74),
      seg('p1', 'work', 'VO2 1p (120%)', '1m @ 120%', 60, 118, 122, '98 rpm'),
      seg('pr1', 'rest', 'Nghỉ 1p', '1m rest', 60, 50, 55, '88 rpm'),
      seg('p2', 'work', 'VO2 2p (115%)', '2m @ 115%', 120, 113, 117, '96 rpm'),
      seg('pr2', 'rest', 'Nghỉ 2p', '2m rest', 120, 50, 55, '88 rpm'),
      seg('p3', 'work', 'VO2 3p (112%)', '3m @ 112%', 180, 110, 114, '95 rpm'),
      seg('pr3', 'rest', 'Nghỉ 3p', '3m rest', 180, 50, 55, '88 rpm'),
      seg('p4', 'work', 'VO2 2p (115%)', '2m @ 115%', 120, 113, 117, '96 rpm'),
      seg('pr4', 'rest', 'Nghỉ 2p', '2m rest', 120, 50, 55, '88 rpm'),
      seg('p5', 'work', 'VO2 1p (120%)', '1m @ 120%', 60, 118, 122, '98 rpm'),
      seg('end', 'steady', 'Giữ chân Z2', 'Z2 cool down prep', 10 * 60, 62, 68, '88 rpm'),
      cd('c', 11, 45, 55),
    ],
  },
  {
    id: 'vo2-hard-start-55',
    category: 'vo2max',
    difficulty: 'advanced',
    titleVi: 'Khởi phát bứt tốc VO2 4×4p',
    titleEn: 'Hard-Start VO2max 4x4m',
    focusVi: 'Bứt 30s @ 126% đầu hiệp rồi giữ 3p30s @ 108% chạm VO2 nhanh',
    focusEn: '30s @ 126% launch straight into 3.5m @ 108% aerobic peak',
    coachNoteVi: 'Pha mở 30s giúp kéo nhịp tim lên sát trần ngay lập tức thay vì mất 90s trễ.',
    coachNoteEn: 'Fast start brings oxygen consumption to peak within 45 seconds.',
    cadenceTarget: '95-102 rpm',
    blocks: [
      wu('w', 12, 50, 74),
      ...overUnderBlocks('hs', 4, 1, 30, 124, 128, 210, 107, 110, 4 * 60, {
        aVi: '30s khởi phát',
        aEn: '30s Hard Start',
        aCad: '100-105 rpm',
        bVi: '3p30s VO2max',
        bEn: '3.5m VO2 Hold',
        bCad: '94-98 rpm',
      }),
      cd('c', 11, 45, 55),
    ],
  },
  {
    id: 'vo2-endurance-65',
    category: 'vo2max',
    difficulty: 'advanced',
    titleVi: 'VO2max 5×3,5p + Nền 65p',
    titleEn: '65m VO2max 5x3.5m + Z2 Base',
    focusVi: '17,5 phút chất lượng Z5 kèm nền Z2 giữ ổn định cuối buổi',
    focusEn: '17.5m of 113% Z5 repeats backed by Z2 aerobic finishing work',
    coachNoteVi: 'Đoạn Z2 12p cuối buổi tận dụng độ nhạy oxy vừa mở rộng xong.',
    coachNoteEn: 'Closing Z2 minutes lock in aerobic efficiency after high-rate work.',
    cadenceTarget: '90-100 rpm',
    blocks: [
      wu('w', 11, 50, 74),
      ...rep('v8', 5, 210, 111, 115, 'VO2max 3.5p', '3.5m VO2', '95-100 rpm', 180, 50, 56, '88 rpm'),
      seg('tail', 'steady', 'Kéo dài Z2', 'Z2 cool extension', 14 * 60, 66, 70, '88 rpm'),
      cd('c', 10, 45, 55),
    ],
  },

  // 8. CLIMBING & TORQUE (8)
  {
    id: 'clm-torque-tempo-4x6',
    category: 'climbing',
    difficulty: 'beginner',
    titleVi: 'Lực đạp leo dốc 4×6p',
    titleEn: 'Seated Torque Tempo 4x6m',
    focusVi: 'Quay guồng chậm 62-68 rpm vùng Z3 mô phỏng dốc 6-8%',
    focusEn: 'Low-cadence 62-68 rpm Z3 torque building climbing force',
    coachNoteVi: 'Giữ chắc hông, tránh lắc vai khi kéo số nặng; ngưng nếu thấy nhói đầu gối.',
    coachNoteEn: 'Anchor your hips smoothly; spin up immediately if knees complain.',
    cadenceTarget: '62-68 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...rep('c1', 4, 6 * 60, 80, 84, 'Lực leo dốc 65 rpm', '65 rpm climb', '62-68 rpm', 3 * 60, 52, 58, '90-95 rpm'),
      cd('c', 11, 45, 56),
    ],
  },
  {
    id: 'clm-ss-grind-3x10',
    category: 'climbing',
    difficulty: 'intermediate',
    titleVi: 'Leo đèo Sweet Spot 3×10p',
    titleEn: 'Sweet Spot Grind 3x10m (65 rpm)',
    focusVi: 'Phát lực bền 88-92% FTP ở guồng leo dốc 64-70 rpm',
    focusEn: 'Muscular Sweet Spot endurance at 64-70 rpm climbing cadence',
    coachNoteVi: 'Mỗi đoạn nghỉ 4 phút nhớ quay nhanh 92 rpm cho máu thoát hết axit lactic.',
    coachNoteEn: 'Spin smoothly at 92+ rpm during recoveries to flush heavy quads.',
    cadenceTarget: '64-70 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...rep('c2', 3, 10 * 60, 88, 92, 'Leo dốc SS 66 rpm', '66 rpm SS climb', '64-70 rpm', 4 * 60, 52, 58, '92 rpm'),
      cd('c', 8, 45, 56),
    ],
  },
  {
    id: 'clm-alpine-2x15',
    category: 'climbing',
    difficulty: 'intermediate',
    titleVi: 'Chinh phục đèo 2×15p',
    titleEn: 'Alpine Ascent 2x15m',
    focusVi: 'Hai đoạn leo dốc kéo dài 86-94% kèm đứng nhổm thoát yên mỗi 3 phút',
    focusEn: 'Dual 15m sustained climbs at 86-94% FTP at controlled rpm',
    coachNoteVi: 'Giữ tay nắm trên ghi-đông ngang, mở ngực hít sâu suốt con dốc.',
    coachNoteEn: 'Hold the tops lightly and keep chest open while seated climbing.',
    cadenceTarget: '68-76 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...rep('c3', 2, 15 * 60, 86, 94, 'Đèo dài 15p', '15m alpine climb', '68-75 rpm', 5 * 60, 52, 58, '92 rpm'),
      cd('c', 10, 45, 56),
    ],
  },
  {
    id: 'clm-switchbacks-3x8',
    category: 'climbing',
    difficulty: 'intermediate',
    titleVi: 'Cua tay áo leo đèo 3×8p',
    titleEn: 'Switchback Attacks 3x8m',
    focusVi: 'Đạp ngồi 90s @ 88% xen 30s đứng bứt 110% qua khúc cua gắt',
    focusEn: 'Alternate 90s seated climbing with 30s out-of-saddle 110% pitches',
    coachNoteVi: 'Mỗi pha đứng nhổm nhớ trả lên 1-2 líp nặng hơn để chân không bị hụt.',
    coachNoteEn: 'Click down one or two harder cogs before standing at 110%.',
    cadenceTarget: '70-85 rpm',
    blocks: [
      wu('w', 10, 50, 70),
      ...overUnderBlocks('sw', 3, 4, 90, 87, 90, 30, 108, 112, 4 * 60, {
        aVi: 'Ngồi leo dốc',
        aEn: 'Seated Climb',
        aCad: '70-74 rpm',
        bVi: 'Đứng bứt cua',
        bEn: 'Out-of-Saddle Surge',
        bCad: '78-84 rpm',
      }),
      cd('c', 8, 45, 56),
    ],
  },
  {
    id: 'clm-cadence-contrast-3x10',
    category: 'climbing',
    difficulty: 'intermediate',
    titleVi: 'Chuyển guồng leo dốc 3×10p',
    titleEn: '60/95 Cadence Contrast Climbs',
    focusVi: '2 phút lực nặng 60 rpm đổi ngay 2 phút thoát guồng 95 rpm ở 88% FTP',
    focusEn: 'Shift directly between 60 rpm torque and 95 rpm spin at 88%',
    coachNoteVi: 'Cảm giác chân nhẹ bẫng khi đổi từ 60 sang 95 rpm sẽ tăng sức bền leo dốc.',
    coachNoteEn: 'Switching immediately from 60 to 95 rpm teaches fast metabolic clearing.',
    cadenceTarget: '60-95 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      ...overUnderBlocks('cc', 3, 2, 150, 86, 90, 150, 88, 92, 4 * 60, {
        aVi: 'Lực nặng 60 rpm',
        aEn: '60 rpm Torque',
        aCad: '60 rpm',
        bVi: 'Thoát guồng 95 rpm',
        bEn: '95 rpm Spin',
        bCad: '95 rpm',
      }),
      cd('c', 7, 45, 56),
    ],
  },
  {
    id: 'clm-steep-ramps-4x5',
    category: 'climbing',
    difficulty: 'advanced',
    titleVi: 'Dốc đứng Z4/Z5 4×5p',
    titleEn: 'Steep Gradient 4x5m Ramp',
    focusVi: 'Bốn phút leo ngưỡng Z4 và phút cuối đẩy dốc 108% cán đỉnh',
    focusEn: '4m threshold climb kicking up to 108% over the final minute',
    coachNoteVi: 'Chủ động đẩy hông nhẹ ra sau yên khi lực kéo tăng cao ở phút thứ 5.',
    coachNoteEn: 'Slide slightly back on the saddle to recruit glutes in minute five.',
    cadenceTarget: '70-82 rpm',
    blocks: [
      wu('w', 10, 50, 72),
      ...overUnderBlocks('sr', 4, 1, 240, 95, 99, 60, 107, 110, 4 * 60, {
        aVi: 'Leo ngưỡng 4p',
        aEn: '4m Threshold Climb',
        aCad: '70-74 rpm',
        bVi: 'Dốc đỉnh 1p',
        bEn: '1m Summit Kick',
        bCad: '78-84 rpm',
      }),
      cd('c', 8, 45, 56),
    ],
  },
  {
    id: 'clm-summit-2x18',
    category: 'climbing',
    difficulty: 'advanced',
    titleVi: 'Chạm đỉnh dài 2×18p',
    titleEn: '2x18m Mountain Summit Push',
    focusVi: 'Tổ leo dốc liên tục 85→98% mô phỏng chinh phục đèo 700m cao độ',
    focusEn: 'Sustained 18m progressive ascents mirroring major mountain climbs',
    coachNoteVi: 'Tiết chế sức 6 phút đầu mỗi tổ; ăn 1 gói gel ngay trước tổ leo thứ hai.',
    coachNoteEn: 'Ride within yourself early and take quick carbs before climb two.',
    cadenceTarget: '70-84 rpm',
    blocks: [
      wu('w', 10, 50, 70),
      seg('ca1', 'work', 'Chân dốc 85%', 'Base grade 85%', 6 * 60, 84, 87, '72 rpm'),
      seg('ca2', 'work', 'Thân dốc 91%', 'Mid grade 91%', 6 * 60, 90, 92, '74 rpm'),
      seg('ca3', 'work', 'Đỉnh đèo 97%', 'Summit 97%', 6 * 60, 96, 99, '78 rpm'),
      seg('cr1', 'rest', 'Xuống dốc thả chân', 'Descent spin', 6 * 60, 50, 55, '90 rpm'),
      seg('cb1', 'work', 'Chân dốc 85%', 'Base grade 85%', 6 * 60, 84, 87, '72 rpm'),
      seg('cb2', 'work', 'Thân dốc 91%', 'Mid grade 91%', 6 * 60, 90, 92, '74 rpm'),
      seg('cb3', 'work', 'Đỉnh đèo 97%', 'Summit 97%', 6 * 60, 96, 99, '78 rpm'),
      cd('c', 12, 45, 56),
    ],
  },
  {
    id: 'clm-enduro-75',
    category: 'climbing',
    difficulty: 'advanced',
    titleVi: 'Đèo dài 75p về đích Z4',
    titleEn: '75m Valley-to-Summit Finish',
    focusVi: '35 phút nền Z2 thung lũng dẫn thẳng vào 22 phút leo ngưỡng',
    focusEn: '35m valley Z2 approach followed by a 22m climbing threshold',
    coachNoteVi: 'Tập trung tích luỹ năng lượng ở thung lũng trước khi vào chân đèo.',
    coachNoteEn: 'Keep effort calm in the valley Z2 stretch before opening on the climb.',
    cadenceTarget: '72-90 rpm',
    blocks: [
      wu('w', 9, 50, 66),
      seg('val', 'steady', 'Thung lũng Z2', 'Valley Z2 ride', 34 * 60, 68, 73, '88-90 rpm'),
      seg('sub1', 'work', 'Leo dốc 90%', 'Lower climb 90%', 12 * 60, 89, 92, '74 rpm'),
      seg('sub2', 'work', 'Leo ngưỡng 98%', 'Upper climb 98%', 10 * 60, 96, 100, '76 rpm'),
      cd('c', 10, 45, 56),
    ],
  },

  // 9. ANAEROBIC & TESTING (8)
  {
    id: 'tst-ramp-30',
    category: 'anaerobic_testing',
    difficulty: 'beginner',
    titleVi: 'Ramp Test đo ngưỡng 30p',
    titleEn: '30m Progressive Ramp Test',
    focusVi: 'Tăng 5% FTP mỗi phút tới cạn lực; lấy 75% phút cao nhất làm FTP',
    focusEn: 'Step +5% FTP every minute to exhaustion (75% max 1m = FTP)',
    coachNoteVi: 'Ngồi yên giữ guồng trên 70 rpm; dừng ngay khi không giữ nổi công suất.',
    coachNoteEn: 'Stay seated above 70 rpm and stop as soon as cadence drops.',
    cadenceTarget: '88-95 rpm',
    blocks: rampBlocks(15),
  },
  {
    id: 'tst-coggan-20m',
    category: 'anaerobic_testing',
    difficulty: 'intermediate',
    titleVi: 'Test FTP 20 phút chuẩn',
    titleEn: '50m Classic 20m FTP Test',
    focusVi: 'Bài test kinh điển: 5p xả kỵ khí + 20p hết sức đều (× 0,95 = FTP)',
    focusEn: 'Classic 5m blowout + 20m steady all-out TT (95% avg = FTP)',
    coachNoteVi: 'Tắt ERG ở đoạn 20 phút TT hoặc chọn dốc vừa; giữ sức 5 phút đầu.',
    coachNoteEn: 'Switch to slope/level mode for the 20m effort; avoid starting too hot.',
    cadenceTarget: '88-95 rpm',
    blocks: [
      wu('w', 10, 50, 68),
      seg('blow', 'work', '5p xả kỵ khí', '5m blowout', 5 * 60, 105, 112, '94 rpm'),
      seg('rest', 'rest', '5p thả nhẹ', '5m easy recovery', 5 * 60, 48, 55, '88 rpm'),
      seg('tt', 'work', '20p hết sức đều', '20m steady TT effort', 20 * 60, 100, 105, '90 rpm'),
      cd('c', 10, 45, 56),
    ],
  },
  {
    id: 'tst-sustained-tte',
    category: 'anaerobic_testing',
    difficulty: 'advanced',
    titleVi: 'Test ngưỡng bền TTE 53p',
    titleEn: '53m Sustained TTE Baseline Test',
    focusVi: 'Đo ngưỡng thực kèm thời gian chịu đựng TTE mà không nhiễu kỵ khí',
    focusEn: 'Measure true threshold + Time to Exhaustion without sprint bias',
    coachNoteVi: 'Đạp phẳng 92% -> 100% -> đẩy dần 105% đến cạn sức 35-45 phút.',
    coachNoteEn: 'Settle cleanly into 92% then 100% before ramping cleanly to failure.',
    cadenceTarget: '85-92 rpm',
    blocks: [
      wu('w', 10, 50, 66),
      seg('t1', 'work', 'Ổn định 92%', 'Settle 92%', 10 * 60, 90, 94, '88 rpm'),
      seg('t2', 'work', 'Giữ chuẩn 100%', 'Hold 100%', 15 * 60, 99, 101, '88 rpm'),
      seg('t3', 'work', 'Đẩy hết sức 104%', 'Final push 104%', 10 * 60, 103, 107, '90 rpm'),
      cd('c', 8, 45, 56),
    ],
  },
  {
    id: 'ana-fast-surges-45',
    category: 'anaerobic_testing',
    difficulty: 'beginner',
    titleVi: 'Bứt nhóm tốc độ 45p',
    titleEn: '45m Pack Surge Repeats',
    focusVi: 'Tám pha tăng tốc 20s @ 140% ghép vào nền Z2 ổn định',
    focusEn: 'Eight sharp 20s 140% accelerations embedded in steady Z2',
    coachNoteVi: 'Vào tốc mượt 2 giây đầu để không giật xích, giữ nhịp Z2 giữa các pha.',
    coachNoteEn: 'Build into each 20s surge smoothly and hold firm Z2 in between.',
    cadenceTarget: '88-105 rpm',
    blocks: [
      wu('w', 10, 50, 70),
      ...rep('as', 8, 20, 136, 144, 'Bứt 20s Z6', '20s surge', '100-108 rpm', 100, 62, 68, '88 rpm'),
      seg('end', 'steady', 'Giữ chân Z2', 'Z2 cool cruise', 14 * 60, 64, 68, '88 rpm'),
      cd('c', 7, 45, 55),
    ],
  },
  {
    id: 'ana-capacity-6x1m',
    category: 'anaerobic_testing',
    difficulty: 'intermediate',
    titleVi: 'Kỵ khí 6×1p (130% FTP)',
    titleEn: 'Anaerobic 6x1m at 130%',
    focusVi: 'Nâng sức chứa bình W-prime cho các đoạn vượt dốc 1 phút',
    focusEn: 'Expand W-prime capacity for punchy 60s climbs and gaps',
    coachNoteVi: 'Tắt ERG nếu máy kéo nặng chậm; giữ số cơ học cho phản hồi 1p nhạy nhất.',
    coachNoteEn: 'Slope mode gives faster ramp-in on 60s anaerobic intervals.',
    cadenceTarget: '95-105 rpm',
    blocks: [
      wu('w', 12, 50, 72),
      ...rep('an1', 6, 60, 126, 134, 'Kỵ khí 1p', '1m Anaerobic', '96-105 rpm', 4 * 60, 48, 54, '88 rpm'),
      cd('c', 12, 45, 55),
    ],
  },
  {
    id: 'ana-crit-2x6-20s',
    category: 'anaerobic_testing',
    difficulty: 'advanced',
    titleVi: 'Crit nước rút 2×(6×20s)',
    titleEn: 'Crit Snapper 2x(6x20s@150%)',
    focusVi: 'Tập lặp lại pha vọt 150% chỉ nghỉ 40s như vòng đua Crit',
    focusEn: 'Repeat 150% corner-exit bursts on short 40s recoveries',
    coachNoteVi: 'Đứng bứt 5 giây đầu lấy đà rồi ngồi xoay nhanh nốt 15 giây còn lại.',
    coachNoteEn: 'Stand briefly for the 5s snap then sit and spin through 20s.',
    cadenceTarget: '95-110 rpm',
    blocks: [
      wu('w', 12, 50, 72),
      ...overUnderBlocks('cr1', 1, 6, 20, 146, 154, 40, 50, 56, 0, {
        aVi: '20s nước rút',
        aEn: '20s Crit Sprint',
        aCad: '102-110 rpm',
        bVi: '40s hồi nhịp',
        bEn: '40s Easy Spin',
        bCad: '86-90 rpm',
      }),
      seg('crrest', 'rest', 'Nghỉ 8 phút', '8m mid reset', 8 * 60, 48, 54, '88 rpm'),
      ...overUnderBlocks('cr2', 1, 6, 20, 146, 154, 40, 50, 56, 0, {
        aVi: '20s nước rút',
        aEn: '20s Crit Sprint',
        aCad: '102-110 rpm',
        bVi: '40s hồi nhịp',
        bEn: '40s Easy Spin',
        bCad: '86-90 rpm',
      }),
      cd('c', 13, 45, 55),
    ],
  },
  {
    id: 'ana-attack-chase-45',
    category: 'anaerobic_testing',
    difficulty: 'advanced',
    titleVi: 'Tấn công rồi giữ tốc 6×1p',
    titleEn: 'Attack-to-Chase 6x(15s+45s)',
    focusVi: 'Nước rút 15s @ 175% chuyển thẳng sang 45s @ 105% đuổi nhóm',
    focusEn: '15s 175% sprint straight into 45s 105% chase speed',
    coachNoteVi: 'Học cách kiểm soát hơi thở khi phải tiếp tục đạp gắt ngay sau cú rút.',
    coachNoteEn: 'Control breathing immediately after each max snap to hold chase watts.',
    cadenceTarget: '95-112 rpm',
    blocks: [
      wu('w', 12, 50, 72),
      ...overUnderBlocks('ac', 6, 1, 15, 170, 180, 45, 102, 108, 3 * 60, {
        aVi: '15s tấn công',
        aEn: '15s Attack',
        aCad: '105-112 rpm',
        bVi: '45s đuổi nhóm',
        bEn: '45s Chase Hold',
        bCad: '92-98 rpm',
      }),
      cd('c', 12, 45, 55),
    ],
  },
  {
    id: 'ana-hill-punch-60',
    category: 'anaerobic_testing',
    difficulty: 'intermediate',
    titleVi: 'Nền dài + 6×30s nước rút 60p',
    titleEn: '60m Endurance + 6x30s Punches',
    focusVi: 'Đạp nền nửa tiếng trước khi thực hiện 6 pha đánh dốc 30s @ 145%',
    focusEn: 'Pre-fatigue legs with 30m Z2 before firing six 30s @ 145% punches',
    coachNoteVi: 'Rèn độ bén bắp chân khi đã mệt vào cuối chặng đua phong trào.',
    coachNoteEn: 'Builds sharp late-race sprinting once aerobic fatigue sets in.',
    cadenceTarget: '90-108 rpm',
    blocks: [
      wu('w', 8, 50, 68),
      seg('pre', 'steady', 'Đạp nền trước 28p', '28m Z2 pre-load', 28 * 60, 68, 72, '88 rpm'),
      ...rep('hp', 6, 30, 142, 150, 'Đánh dốc 30s', '30s hill punch', '98-108 rpm', 120, 50, 56, '88 rpm'),
      cd('c', 11, 45, 55),
    ],
  },
];

function derivePrimaryZone(blocks: WorkoutBlock[]): PowerZoneId {
  const secByZone = new Map<PowerZoneId, number>();
  for (const b of blocks) {
    if (b.kind === 'warmup' || b.kind === 'cooldown' || b.kind === 'rest') continue;
    const weight = b.kind === 'work' ? b.durationSec * 1.3 : b.durationSec;
    secByZone.set(b.zoneId, (secByZone.get(b.zoneId) ?? 0) + weight);
  }
  if (secByZone.size === 0) {
    for (const b of blocks) {
      if (b.kind === 'warmup' || b.kind === 'cooldown') continue;
      secByZone.set(b.zoneId, (secByZone.get(b.zoneId) ?? 0) + b.durationSec);
    }
  }
  if (secByZone.size === 0) {
    return blocks[0]?.zoneId ?? 'Z2';
  }
  let topZone: PowerZoneId = 'Z2';
  let topWeight = -1;
  for (const [z, w] of secByZone.entries()) {
    if (w > topWeight) {
      topWeight = w;
      topZone = z;
    }
  }
  return topZone;
}

export const WORKOUT_LIBRARY: readonly LibraryWorkout[] = RAW_LIBRARY.map((raw) => {
  const metrics = computeBlockMetrics(raw.blocks);
  return {
    id: raw.id,
    category: raw.category,
    difficulty: raw.difficulty,
    titleVi: raw.titleVi,
    titleEn: raw.titleEn,
    focusVi: raw.focusVi,
    focusEn: raw.focusEn,
    coachNoteVi: raw.coachNoteVi,
    coachNoteEn: raw.coachNoteEn,
    cadenceTarget: raw.cadenceTarget,
    durationMin: Math.max(15, Math.round(metrics.totalSec / 60)),
    plannedIf: metrics.plannedIf,
    plannedTss: metrics.plannedTss,
    primaryZone: derivePrimaryZone(raw.blocks),
    blocks: raw.blocks,
  };
});

export function getLibraryWorkoutById(id: string): LibraryWorkout | undefined {
  return WORKOUT_LIBRARY.find((w) => w.id === id);
}

function normalizeSearch(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

export function filterWorkoutLibrary(options: {
  category?: WorkoutLibraryCategory | 'all';
  durationBucket?: 'all' | 'short' | 'medium' | 'long';
  difficulty?: WorkoutDifficulty | 'all';
  query?: string;
}): LibraryWorkout[] {
  const cat = options.category ?? 'all';
  const dur = options.durationBucket ?? 'all';
  const diff = options.difficulty ?? 'all';
  const q = normalizeSearch(options.query ?? '');

  return WORKOUT_LIBRARY.filter((w) => {
    if (cat !== 'all' && w.category !== cat) return false;
    if (diff !== 'all' && w.difficulty !== diff) return false;
    if (dur === 'short' && w.durationMin > 45) return false;
    if (dur === 'medium' && (w.durationMin <= 45 || w.durationMin > 70)) return false;
    if (dur === 'long' && w.durationMin <= 70) return false;
    if (q) {
      const hay = normalizeSearch(
        `${w.titleVi} ${w.titleEn} ${w.focusVi} ${w.focusEn} ${w.primaryZone} ${w.category}`,
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function libraryWorkoutToOverride(
  workout: LibraryWorkout,
  dateIso: string,
  lang: Language,
): ImportedWorkoutOverride {
  return {
    id: `wf-lib-${workout.id}-${dateIso}`,
    date: dateIso,
    name: lang === 'vi' ? workout.titleVi : workout.titleEn,
    description: lang === 'vi'
      ? `${workout.focusVi}. ${workout.coachNoteVi}`
      : `${workout.focusEn}. ${workout.coachNoteEn}`,
    source: 'wattflow_library',
    isIndoor: true,
    durationMin: workout.durationMin,
    blocks: workout.blocks,
    plannedIf: workout.plannedIf,
    plannedTss: workout.plannedTss,
    cadenceTarget: workout.cadenceTarget,
    externalId: `wattflow-lib:${workout.id}`,
    syncedAt: new Date().toISOString(),
  };
}
