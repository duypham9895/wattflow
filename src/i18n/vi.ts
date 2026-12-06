import type {
  DayOfWeekIndex,
  HrZoneId,
  PhaseId,
  PowerZoneId,
  WorkoutArchetype,
} from '../types/wattflow';

export interface TranslationSchema {
  app: {
    name: string;
    subtitle: string;
    langLabelVi: string;
    langLabelEn: string;
    langSwitchAria: string;
  };
  tabs: {
    today: string;
    plan: string;
    zones: string;
    progress: string;
  };
  weekdaysShort: Record<DayOfWeekIndex, string>;
  weekdaysFull: Record<DayOfWeekIndex, string>;
  phases: Record<PhaseId, { name: string; focus: string }>;
  today: {
    weekLabel: string;
    ofTotalWeeks: string;
    deloadBadge: string;
    ftpTestBadge: string;
    preStartBanner: string;
    postEndBanner: string;
    backToToday: string;
    prevWeek: string;
    nextWeek: string;
    todayTag: string;
    typeBadges: {
      indoor: string;
      outdoor: string;
      rest: string;
    };
    guideHeading: string;
    myWhooshPathLabel: string;
    gearingLabel: string;
    cadenceLabel: string;
    distanceLabel: string;
    durationLabel: string;
    structureLabel: string;
    fuelReminderLabel: string;
    zoneTargetsHeading: string;
    powerLabel: string;
    hrLabel: string;
    rpeLabel: string;
    noFtpHint: string;
    enterFtpLink: string;
    wheelSwapHeading: string;
    wheelSwapMount: string;
    wheelSwapDismount: string;
    checklistHeading: string;
    markCompleted: string;
    completedState: string;
    fatigueLabel: string;
    fatigueScale: Record<1 | 2 | 3 | 4 | 5, string>;
    noteLabel: string;
    notePlaceholder: string;
    savedFeedback: string;
  };
  checklists: Record<string, string>;
  workouts: Record<
    WorkoutArchetype,
    {
      title: string;
      gearing?: string;
      structure?: string;
      fuelReminder?: string;
      rpeText: string;
      coachTip: string;
    }
  >;
  plan: {
    heading: string;
    overallProgress: string;
    ridesCompleted: string;
    jumpToCurrent: string;
    weekPrefix: string;
    targetWeightLabel: string;
    deloadTag: string;
    ftpTag: string;
    currentWeekTag: string;
    toggleRideAria: string;
  };
  zones: {
    heading: string;
    ftpCardTitle: string;
    currentFtpLabel: string;
    notMeasuredYet: string;
    wPerKgLabel: string;
    ftpInputLabel: string;
    ftpInputPlaceholder: string;
    ftpDateLabel: string;
    ftpMilestoneLabel: string;
    milestones: {
      week1: string;
      week9: string;
      week16: string;
      custom: string;
    };
    saveFtpBtn: string;
    ftpHistoryTitle: string;
    deleteEntry: string;
    powerZonesTitle: string;
    powerZonesSub: string;
    enterFtpPrompt: string;
    hrZonesTitle: string;
    hrZonesSub: string;
    maxHrInlineLabel: string;
    bpmUnit: string;
    nutritionTitle: string;
    nutritionSub: string;
    bmrLabel: string;
    tdeeLabel: string;
    targetCalLabel: string;
    proteinLabel: string;
    kcalPerDay: string;
    deficitNote: string;
    proteinNote: string;
    powerZoneMeta: Record<PowerZoneId, { name: string; benefit: string }>;
    hrZoneMeta: Record<HrZoneId, { name: string; feel: string }>;
  };
  progress: {
    heading: string;
    kpiWeight: string;
    kpiLost: string;
    kpiLostRemaining: string;
    kpiCompletion: string;
    kpiWPerKg: string;
    noFtpShort: string;
    logWeightTitle: string;
    weightDateLabel: string;
    weightValueLabel: string;
    saveWeightBtn: string;
    recentWeightsTitle: string;
    chartTitle: string;
    chartSub: string;
    chartActual: string;
    chartTarget: string;
    chartWeekPrefix: string;
    settingsTitle: string;
    languageLabel: string;
    startDateLabel: string;
    startWeightLabel: string;
    targetWeightLabel: string;
    maxHrLabel: string;
    heightLabel: string;
    ageLabel: string;
    equipmentTitle: string;
    equipmentSummary: string;
    backupTitle: string;
    exportBtn: string;
    importBtn: string;
    importSuccess: string;
    importError: string;
    resetBtn: string;
    resetDialogTitle: string;
    resetDialogBody: string;
    resetCancel: string;
    resetConfirm: string;
  };
}

export const vi: TranslationSchema = {
  app: {
    name: 'WattFlow',
    subtitle: 'Lộ trình 16 tuần',
    langLabelVi: 'VI',
    langLabelEn: 'EN',
    langSwitchAria: 'Chuyển đổi ngôn ngữ Việt hoặc Anh',
  },
  tabs: {
    today: 'Hôm nay',
    plan: 'Lộ trình',
    zones: 'Vùng tập',
    progress: 'Tiến độ',
  },
  weekdaysShort: {
    1: 'T2',
    2: 'T3',
    3: 'T4',
    4: 'T5',
    5: 'T6',
    6: 'T7',
    7: 'CN',
  },
  weekdaysFull: {
    1: 'Thứ 2',
    2: 'Thứ 3',
    3: 'Thứ 4',
    4: 'Thứ 5',
    5: 'Thứ 6',
    6: 'Thứ 7',
    7: 'Chủ Nhật',
  },
  phases: {
    1: {
      name: 'Giai đoạn 1: Base & Làm quen ERG',
      focus: 'Xây nền hiếu khí, làm quen ERG mode trên X2Max và giữ nhịp tuần ổn định.',
    },
    2: {
      name: 'Giai đoạn 2: Aerobic Build',
      focus: 'Tăng dần khối lượng Sweet Spot và kéo dài buổi đạp đường dài T7 lên 35-42 km.',
    },
    3: {
      name: 'Giai đoạn 3: Power & VO2max',
      focus: 'Đo lại FTP tuần 9, đưa bài Threshold và VO2 Max vào Thứ 2 để đẩy ngưỡng công suất.',
    },
    4: {
      name: 'Giai đoạn 4: Consolidate',
      focus: 'Củng cố sức bền Z2 đạt 45-55 km vào Thứ 7, xả tải và kiểm tra Final FTP tuần 16.',
    },
  },
  today: {
    weekLabel: 'Tuần',
    ofTotalWeeks: '/ 16',
    deloadBadge: 'Tuần Xả Tải',
    ftpTestBadge: 'Ngày Đo FTP',
    preStartBanner: 'Lộ trình bắt đầu sau {days} ngày ({date}). Đang xem trước Tuần 1.',
    postEndBanner: 'Lộ trình 16 tuần đã hoàn tất vào {date}. Đang xem Tuần 16.',
    backToToday: 'Về hôm nay',
    prevWeek: 'Tuần trước',
    nextWeek: 'Tuần sau',
    todayTag: 'Hôm nay',
    typeBadges: {
      indoor: 'INDOOR · MyWhoosh ERG',
      outdoor: 'OUTDOOR · Magene C606 V2',
      rest: 'NGHỈ PHỤC HỒI',
    },
    guideHeading: 'Hướng dẫn thực hiện',
    myWhooshPathLabel: 'Đường dẫn MyWhoosh',
    gearingLabel: 'Đĩa & líp gợi ý',
    cadenceLabel: 'Guồng chân mục tiêu',
    distanceLabel: 'Cự ly mục tiêu',
    durationLabel: 'Thời lượng',
    structureLabel: 'Cấu trúc buổi đạp',
    fuelReminderLabel: 'Dinh dưỡng trước giờ đạp',
    zoneTargetsHeading: 'Vùng tập cá nhân hoá',
    powerLabel: 'Công suất (ERG)',
    hrLabel: 'Nhịp tim (HR)',
    rpeLabel: 'Cảm giác RPE',
    noFtpHint: 'Chưa có FTP: tập theo nhịp tim và cảm giác bên dưới.',
    enterFtpLink: 'Nhập FTP sau Ramp Test',
    wheelSwapHeading: 'Nhắc chuẩn bị xe & bánh sau',
    wheelSwapMount:
      'Chiều/tối CN: Lắp xe Marin Nicasio 2 lên ThinkRider X2Max (giữ nguyên trên trainer cho CN → T2 → T3).',
    wheelSwapDismount:
      'Tối T4: Tháo xe khỏi trainer, lắp bánh sau (trục 12×142mm) & sạc Magene C606 V2 cho sáng T5.',
    checklistHeading: 'Checklist trước khi lên xe',
    markCompleted: 'Hoàn thành buổi tập',
    completedState: 'Đã hoàn thành buổi tập',
    fatigueLabel: 'Cảm giác mệt (1 nhẹ · 5 rất mệt)',
    fatigueScale: {
      1: '1 · Rất khoẻ',
      2: '2 · Nhẹ',
      3: '3 · Vừa',
      4: '4 · Nặng',
      5: '5 · Kiệt sức',
    },
    noteLabel: 'Ghi chú buổi tập',
    notePlaceholder: 'Ví dụ: giữ nhịp tim ổn định, chân hơi mỏi đoạn cuối...',
    savedFeedback: 'Đã lưu',
  },
  checklists: {
    indoor_fan: 'Bật quạt thổi thẳng vào người',
    indoor_towel: 'Phủ khăn chống mồ hôi lên khung thép Marin',
    indoor_c606: 'Tắt điều khiển trainer trên Magene C606 V2',
    outdoor_snack: 'Ăn nhẹ 1 quả chuối hoặc lát bánh mì trước 20 phút',
    outdoor_water: 'Mang đủ 2 bình nước + viên/gói điện giải',
    outdoor_charge: 'Kiểm tra pin C606 V2 & cảm biến HR/Cadence',
    rest_stretch: 'Giãn cơ đùi trước, gân kheo, hông và lưng 15 phút',
    rest_sleep: 'Ngủ sớm trước 22:00 để cơ bắp hồi phục và đốt mỡ tốt hơn',
    rest_wheel_prep: 'Lắp xong bánh sau trục 12×142mm và siết lực vừa tay',
  },
  workouts: {
    ramp_test: {
      title: 'Ramp Test (Đo ngưỡng FTP)',
      gearing: 'Đĩa nhỏ 30T, líp giữa (ít ồn, đường xích thẳng)',
      rpeText: 'Bắt đầu rất nhẹ, nặng dần mỗi phút tới khi không giữ nổi guồng chân (RPE 9-10 ở phút cuối).',
      coachTip: 'Khởi động kỹ 10 phút. Dừng ngay khi guồng tụt dưới 65 rpm, rồi nhập FTP vào tab Vùng tập.',
    },
    sweet_spot: {
      title: 'Sweet Spot Intervals',
      gearing: 'Đĩa nhỏ 30T, líp giữa (để ThinkRider X2Max tự giữ lực ERG)',
      rpeText: 'Nặng vừa nhưng bền (RPE 7/10): thở sâu thành nhịp, nói được từng câu ngắn 3-4 từ.',
      coachTip: 'Chọn bài 45-50 phút, tăng dần từ bài #1 qua từng tuần. Giữ thân trên thả lỏng khi vào block chính.',
    },
    threshold: {
      title: 'Threshold Intervals (Z4)',
      gearing: 'Đĩa nhỏ 30T, líp giữa (ERG mode)',
      rpeText: 'Khá căng (RPE 8/10): chân mỏi rõ ở cuối mỗi hiệp nhưng không hụt hơi hoàn toàn.',
      coachTip: 'Chọn bài Threshold 45-50 phút mức cơ bản. Giữ guồng chân đều khi ERG tăng lực.',
    },
    vo2max: {
      title: 'VO2 Max Intervals (Z5)',
      gearing: 'Đĩa nhỏ 30T, líp giữa (ERG mode)',
      rpeText: 'Rất nặng trong 2-3 phút ngắn (RPE 9/10), nhịp thở dốc mạnh, nghỉ hồi giữa hiệp.',
      coachTip: 'Chọn bài VO2 Max 45-50 phút mức nhập môn. Hít sâu hết cỡ ở các đoạn nghỉ.',
    },
    deload_indoor_mon: {
      title: 'Đạp nhẹ Xả tải (Deload)',
      gearing: 'Đĩa nhỏ 30T, líp nhẹ-giữa (ERG mode)',
      rpeText: 'Thoải mái, êm chân (RPE 4/10), hoàn toàn không ép nhịp tim.',
      coachTip: 'Tuần xả tải giúp cơ thể hấp thụ buổi tập cũ và chuẩn bị cho chu kỳ tăng tải mới.',
    },
    endurance_tue: {
      title: 'Endurance Z2 Đều chân',
      gearing: 'Đĩa nhỏ 30T, líp giữa (ERG mode)',
      rpeText: 'Dễ chịu (RPE 4-5/10): có thể nói chuyện bình thường trọn câu, mồ hôi ra đều.',
      coachTip: 'Giữ guồng chân nhẹ và tròn 85-95 rpm để tối ưu đốt mỡ và giảm áp lực khớp gối.',
    },
    rest_wed: {
      title: 'Nghỉ hoàn toàn & Chuẩn bị xe',
      rpeText: 'Nghỉ đạp 100%, chỉ giãn cơ nhẹ và hít thở sâu.',
      coachTip: 'Tối T4 dành 10 phút lắp lại bánh sau vào khung Marin Nicasio 2 để sáng T5 ra đường sớm.',
    },
    outdoor_thu_tempo: {
      title: 'Sáng sớm: Z2 + 2×10p Tempo',
      structure: '15p khởi động nhẹ + đạp Z2 xen kẽ 2 hiệp 10p Tempo (Z3) + 10p thả lỏng',
      fuelReminder: 'Uống 200ml nước và ăn 1 quả chuối hoặc bánh mì nhỏ lúc 04:40.',
      rpeText: 'Đoạn Z2 nói chuyện thoải mái; 2 hiệp Tempo Z3 cảm thấy hơi gắt và đều chân (RPE 6-7/10).',
      coachTip: 'Theo dõi nhịp tim trên Magene C606 V2, tránh bứt tốc quá mạnh khi gặp gió ngược hoặc dốc cầu.',
    },
    outdoor_thu_deload: {
      title: 'Sáng sớm Xả tải: 20 km Z2 nhẹ',
      structure: '10p khởi động + duy trì hoàn toàn Z2 êm chân + 5p thả lỏng',
      fuelReminder: 'Ăn nhẹ 1 quả chuối trước 20 phút, giữ bụng nhẹ.',
      rpeText: 'Rất dễ chịu (RPE 3-4/10), bỏ toàn bộ đoạn Tempo Z3 trong tuần xả tải.',
      coachTip: 'Tận hưởng không khí buổi sáng 05:00, tập trung giữ guồng chân đều 85+ rpm.',
    },
    rest_fri: {
      title: 'Nghỉ hoàn toàn & Ngủ sớm',
      rpeText: 'Nghỉ ngơi hoàn toàn để tích sức cho buổi Long Ride Thứ 7.',
      coachTip: 'Uống đủ nước cả ngày, giãn cơ 15 phút buổi tối và đi ngủ trước 22:00.',
    },
    outdoor_sat_long: {
      title: 'Long Ride Z2 Đốt mỡ Chủ lực',
      structure: '15p khởi động chậm + giữ trọn nhịp tim Z2 đều đặn + 10p thả lỏng cuối buổi',
      fuelReminder: 'Ăn sáng nhẹ trước 25-30p (chuối + bánh mì); nạp thêm 1 miếng năng lượng ở phút 60 nếu đi > 40 km.',
      rpeText: 'Ổn định, bền bỉ (RPE 4-5/10): luôn nói chuyện được từng câu trọn vẹn suốt cả cung đường.',
      coachTip: 'Buổi quan trọng nhất để đốt mỡ bền vững. Đừng đua tốc độ với nhóm khác; giữ đúng vùng HR Z2 trên C606 V2.',
    },
    outdoor_sat_deload: {
      title: 'Long Ride Xả tải (~25 km Z2)',
      structure: '10p khởi động + đạp thư giãn Z1-Z2 khoảng 25 km + 5p thả lỏng',
      fuelReminder: 'Ăn nhẹ trước khi xuất phát 20p và mang 2 bình nước điện giải.',
      rpeText: 'Thư thái (RPE 3-4/10), cảm giác kết thúc buổi vẫn còn dư sức.',
      coachTip: 'Giữ nhịp tim thấp hơn thường lệ 5-8 bpm để cơ thể phục hồi hoàn toàn.',
    },
    recovery_sun: {
      title: 'Phục hồi nhẹ trên Trainer',
      gearing: 'Đĩa nhỏ 30T, líp lớn/giữa (ERG mode rất nhẹ)',
      rpeText: 'Rất nhẹ (RPE 2-3/10): xoay chân xả axit lactic, không thở dốc.',
      coachTip: 'Lắp xe lên ThinkRider X2Max trước buổi tập. Giữ nguyên xe trên trainer đến hết tối Thứ 3.',
    },
  },
  plan: {
    heading: 'Lộ trình 16 tuần',
    overallProgress: 'Tiến độ tổng',
    ridesCompleted: 'buổi đã tập',
    jumpToCurrent: 'Tới tuần hiện tại',
    weekPrefix: 'Tuần',
    targetWeightLabel: 'Mục tiêu',
    deloadTag: 'Xả tải',
    ftpTag: 'Đo FTP',
    currentWeekTag: 'Hiện tại',
    toggleRideAria: 'Đánh dấu hoàn thành buổi tập',
  },
  zones: {
    heading: 'Vùng tập & Dinh dưỡng',
    ftpCardTitle: 'Ngưỡng công suất FTP',
    currentFtpLabel: 'FTP hiện tại',
    notMeasuredYet: 'Chưa đo FTP',
    wPerKgLabel: 'Chỉ số W/kg',
    ftpInputLabel: 'Nhập FTP mới (Watt)',
    ftpInputPlaceholder: 'Ví dụ: 195',
    ftpDateLabel: 'Ngày đo',
    ftpMilestoneLabel: 'Mốc kiểm tra',
    milestones: {
      week1: 'Tuần 1 · Ramp Test',
      week9: 'Tuần 9 · Re-test FTP',
      week16: 'Tuần 16 · Final FTP',
      custom: 'Đo bổ sung',
    },
    saveFtpBtn: 'Lưu FTP',
    ftpHistoryTitle: 'Lịch sử các lần đo FTP',
    deleteEntry: 'Xoá',
    powerZonesTitle: '6 Vùng Công Suất (Indoor ERG)',
    powerZonesSub: 'Tính tự động theo FTP để đối chiếu với ThinkRider X2Max & MyWhoosh.',
    enterFtpPrompt: 'Nhập FTP ở trên để hiện dải Watt chính xác từng vùng.',
    hrZonesTitle: '5 Vùng Nhịp Tim (Outdoor C606 V2)',
    hrZonesSub: 'Dùng để kiểm soát cường độ trên đồng hồ Magene C606 V2 khi đạp ngoài trời.',
    maxHrInlineLabel: 'Max HR',
    bpmUnit: 'bpm',
    nutritionTitle: 'Dinh dưỡng & Calo Giảm cân',
    nutritionSub: 'Tính theo công thức Mifflin-St Jeor và cân nặng hiện tại để giảm ~0.5 kg/tuần.',
    bmrLabel: 'BMR (Chuyển hoá cơ bản)',
    tdeeLabel: 'TDEE (5 buổi đạp/tuần)',
    targetCalLabel: 'Calo mục tiêu mỗi ngày',
    proteinLabel: 'Mục tiêu Đạm (Protein)',
    kcalPerDay: 'kcal/ngày',
    deficitNote: 'Thâm hụt ~550 kcal/ngày giúp giảm mỡ đều mà vẫn đủ sức đạp.',
    proteinNote: 'Giữ đủ 125-135 g đạm/ngày để bảo vệ khối cơ khi thâm hụt calo.',
    powerZoneMeta: {
      Z1: {
        name: 'Z1 · Hồi phục chủ động',
        benefit: 'Lưu thông máu, xả mỏi sau buổi nặng mà không tạo thêm mệt mỏi.',
      },
      Z2: {
        name: 'Z2 · Nền hiếu khí & Đốt mỡ',
        benefit: 'Đốt mỡ chủ lực (FatMax), tăng ty thể và sức bền tim mạch.',
      },
      Z3: {
        name: 'Z3 · Tempo (Nhịp đều)',
        benefit: 'Tăng sức chịu đựng cơ bắp cho các đoạn gió ngược hoặc đường trường.',
      },
      SS: {
        name: 'Sweet Spot (Điểm ngọt)',
        benefit: 'Hiệu suất cao nhất giữa kích thích tăng FTP và mức mệt tích luỹ.',
      },
      Z4: {
        name: 'Z4 · Ngưỡng Lactate (Threshold)',
        benefit: 'Đẩy trần công suất bền vững trong 30-60 phút.',
      },
      Z5: {
        name: 'Z5 · VO2max',
        benefit: 'Mở rộng trần hấp thụ oxy tối đa bằng các tổ chạy nước rút dài 2-4 phút.',
      },
    },
    hrZoneMeta: {
      Z1: {
        name: 'Z1 · Khởi động / Hồi phục',
        feel: 'Rất nhẹ, thở bằng mũi thoải mái.',
      },
      Z2: {
        name: 'Z2 · Đốt mỡ bền vững',
        feel: 'Nói chuyện trọn câu tự nhiên, đạp nhiều giờ không đuối.',
      },
      Z3: {
        name: 'Z3 · Tempo',
        feel: 'Hơi thở sâu hơn, nói từng câu ngắn 4-5 từ.',
      },
      Z4: {
        name: 'Z4 · Ngưỡng',
        feel: 'Căng cơ rõ, chỉ nói được 1-2 từ.',
      },
      Z5: {
        name: 'Z5 · Tối đa',
        feel: 'Thở dốc mạnh, chỉ duy trì được vài phút.',
      },
    },
  },
  progress: {
    heading: 'Tiến độ & Cài đặt',
    kpiWeight: 'Cân nặng hiện tại',
    kpiLost: 'Đã giảm',
    kpiLostRemaining: 'Còn {kg} kg tới mục tiêu',
    kpiCompletion: 'Hoàn thành giáo án',
    kpiWPerKg: 'Chỉ số W/kg',
    noFtpShort: 'Chưa đo FTP',
    logWeightTitle: 'Cân sáng Thứ 2',
    weightDateLabel: 'Ngày cân',
    weightValueLabel: 'Cân nặng (kg)',
    saveWeightBtn: 'Ghi cân nặng',
    recentWeightsTitle: 'Lịch sử cân nặng',
    chartTitle: 'Biểu đồ cân nặng 16 tuần',
    chartSub: 'So sánh cân nặng thực tế với đường mục tiêu thẳng từ mốc đầu xuống đích.',
    chartActual: 'Thực tế',
    chartTarget: 'Mục tiêu lý tưởng',
    chartWeekPrefix: 'T',
    settingsTitle: 'Thông số cá nhân & Giao diện',
    languageLabel: 'Ngôn ngữ hiển thị',
    startDateLabel: 'Ngày bắt đầu (Thứ 2)',
    startWeightLabel: 'Cân nặng ban đầu (kg)',
    targetWeightLabel: 'Cân nặng mục tiêu (kg)',
    maxHrLabel: 'Max HR (bpm)',
    heightLabel: 'Chiều cao (cm)',
    ageLabel: 'Tuổi',
    equipmentTitle: 'Thiết bị đang đồng bộ',
    equipmentSummary:
      'Marin Nicasio 2 (GRX 46/30T · 11-36T · 12×142mm) · ThinkRider X2Max · MyWhoosh · Magene C606 V2',
    backupTitle: 'Sao lưu & Khôi phục dữ liệu',
    exportBtn: 'Xuất file JSON sao lưu',
    importBtn: 'Nhập file JSON',
    importSuccess: 'Đã khôi phục dữ liệu thành công.',
    importError: 'File JSON không hợp lệ hoặc sai định dạng WattFlow.',
    resetBtn: 'Reset toàn bộ dữ liệu',
    resetDialogTitle: 'Xoá toàn bộ dữ liệu đã lưu?',
    resetDialogBody:
      'Tất cả lịch sử tập, cân nặng, FTP và ghi chú trên máy này sẽ quay về mặc định ban đầu. Bạn nên xuất JSON sao lưu trước khi xoá.',
    resetCancel: 'Giữ lại dữ liệu',
    resetConfirm: 'Xoá và reset',
  },
};
