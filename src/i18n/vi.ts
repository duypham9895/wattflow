import type {
  CycleType,
  DayOfWeekIndex,
  Gender,
  HrZoneId,
  IndoorApp,
  PhaseId,
  PowerZoneId,
  RideMode,
  SensorTier,
  WorkoutArchetype,
} from '../types/wattflow';

export interface TranslationSchema {
  app: {
    name: string;
    langLabelVi: string;
    langLabelEn: string;
    langSwitchAria: string;
    cloudBadge: string;
    guestBadge: string;
    syncingAria: string;
    loadingTab: string;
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
  cycleTypes: Record<
    CycleType,
    { title: string; subtitle: string; badge: string }
  >;
  genders: Record<Gender, string>;
  sensorTiers: Record<SensorTier, { title: string; desc: string }>;
  rideModes: Record<RideMode, { title: string; desc: string }>;
  indoorApps: Record<IndoorApp, string>;
  auth: {
    heroTitle: string;
    heroSub: string;
    googleBtn: string;
    orDivider: string;
    googleUnavailable: string;
    googleRedirecting: string;
    magicLinkLabel: string;
    magicLinkPlaceholder: string;
    magicLinkBtn: string;
    magicLinkSending: string;
    magicLinkSent: string;
    otpCodeLabel: string;
    otpCodePlaceholder: string;
    otpVerifyBtn: string;
    otpVerifying: string;
    otpResendBtn: string;
    otpResendWait: string;
    otpChangeEmailBtn: string;
    otpInvalidError: string;
    iosInstallTitle: string;
    iosInstallBody: string;
    guestBtn: string;
    guestNote: string;
    supabaseMissingNote: string;
    signOutBtn: string;
    signInPromptBtn: string;
    errorCancelled: string;
    errorGeneric: string;
  };
  onboarding: {
    stepLabel: string;
    nextBtn: string;
    backBtn: string;
    finishBtn: string;
    step1Title: string;
    step1Sub: string;
    genderLabel: string;
    heightLabel: string;
    birthYearLabel: string;
    currentWeightLabel: string;
    targetWeightLabel: string;
    step2Title: string;
    step2Sub: string;
    weeklyDaysLabel: string;
    weeklyDaysHint: string;
    rideModeLabel: string;
    clusterLabel: string;
    clusterHint: string;
    indoorAppLabel: string;
    sensorTierLabel: string;
    bikeInfoLabel: string;
    bikeInfoPlaceholder: string;
    step3Title: string;
    step3Sub: string;
    selectCycleLabel: string;
    startDateLabel: string;
  };
  today: {
    weekLabel: string;
    loopLabel: string;
    ofTotalWeeks: string;
    streakLabel: string;
    streakWeeks: string;
    deloadBadge: string;
    ftpTestBadge: string;
    preStartBanner: string;
    postEndBanner: string;
    backToToday: string;
    prevWeek: string;
    nextWeek: string;
    typeBadges: {
      indoor: string;
      outdoor: string;
      rest: string;
    };
    adaptiveHeading: string;
    adaptiveToggleOpen: string;
    adaptiveToggleClose: string;
    swapDayBtn: string;
    undoSwapBtn: string;
    swapPickerPrompt: string;
    swapBlockedLogged: string;
    noRestDaysToSwap: string;
    rainIndoorBtn: string;
    quick30Btn: string;
    restoreWorkoutBtn: string;
    timer: {
      openBtn: string;
      collapseBtn: string;
      startBtn: string;
      pauseBtn: string;
      resumeBtn: string;
      resetBtn: string;
      finishBtn: string;
      elapsedLabel: string;
      plannedLabel: string;
      wakeLockActive: string;
    };
    stravaSyncedBadge: string;
    stravaDuration: string;
    stravaDistance: string;
    stravaAvgHr: string;
    stravaAvgWatts: string;
    stravaCalories: string;
    guideHeading: string;
    indoorInstructionLabel: string;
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
    seasonRecapTitle: string;
    seasonRecapSub: string;
    recapCompletion: string;
    recapWeight: string;
    recapFtp: string;
    startNewCycleBtn: string;
    viewPlanSeasonAria: string;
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
    seasonLabel: string;
    newCycleBtn: string;
    exportIcsBtn: string;
    overallProgress: string;
    ridesCompleted: string;
    jumpToCurrent: string;
    weekPrefix: string;
    targetWeightLabel: string;
    deloadTag: string;
    ftpTag: string;
    currentWeekTag: string;
    swappedTag: string;
    toggleRideAria: string;
    statusActive: string;
    statusCompleted: string;
    statusArchived: string;
    newCycleModalTitle: string;
    newCycleNameLabel: string;
    newCycleTargetWeightLabel: string;
    newCycleStartDateLabel: string;
    createCycleBtn: string;
    cancelBtn: string;
    seasonMetaFixed: string;
    seasonMetaRepeating: string;
    afterCycleHeading: string;
    afterCycleBody: string;
    afterCycleCta: string;
    repeatingLoopHeading: string;
    repeatingLoopBody: string;
    newCycleClosingNotice: string;
    newCycleHistoryNote: string;
    filters: {
      groupAria: string;
      all: string;
      remaining: string;
      indoor: string;
      outdoor: string;
      emptyFiltered: string;
      ridesShort: string;
    };
  };
  zones: {
    heading: string;
    rpeNotice: string;
    hrOnlyNotice: string;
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
    ftpValidationError: string;
    toggleFtpFormOpen: string;
    toggleFtpFormClose: string;
    ftpHistoryTitle: string;
    deleteEntry: string;
    powerZonesTitle: string;
    powerZonesSub: string;
    spectrumTitle: string;
    enterFtpPrompt: string;
    hrZonesTitle: string;
    hrZonesSub: string;
    maxHrInlineLabel: string;
    nutritionTitle: string;
    nutritionSubCut: string;
    nutritionSubMaint: string;
    nutritionSubPerf: string;
    bmrLabel: string;
    tdeeLabel: string;
    targetCalLabel: string;
    proteinLabel: string;
    kcalPerDay: string;
    deficitNoteCut: string;
    deficitNoteMaint: string;
    deficitNotePerf: string;
    proteinNote: string;
    powerZoneMeta: Record<PowerZoneId, { name: string; benefit: string }>;
    hrZoneMeta: Record<HrZoneId, { name: string; feel: string }>;
  };
  progress: {
    heading: string;
    subTabs: {
      analytics: string;
      settings: string;
    };
    scopeCurrent: string;
    scopeAllTime: string;
    scopeGroupAria: string;
    shareCardBtn: string;
    shareModalTitle: string;
    downloadPngBtn: string;
    shareNativeBtn: string;
    closeBtn: string;
    stravaTitle: string;
    stravaConnectedStatus: string;
    stravaNotConnectedStatus: string;
    stravaConnectBtn: string;
    stravaSyncBtn: string;
    stravaSyncing: string;
    stravaLastSync: string;
    stravaSyncedCount: string;
    stravaGuestNotice: string;
    stravaPopupNote: string;
    kpiWeight: string;
    kpiWeightDelta: string;
    kpiLost: string;
    kpiLostRemaining: string;
    kpiCompletion: string;
    kpiWPerKg: string;
    noFtpShort: string;
    paceLabel: string;
    paceUnit: string;
    paceOnTrack: string;
    paceBehind: string;
    pacePreStart: string;
    paceMaintSteady: string;
    paceMaintDrifting: string;
    paceNeedMore: string;
    projectedGoalLabel: string;
    ftpGainLabel: string;
    logWeightTitle: string;
    weightDateLabel: string;
    weightValueLabel: string;
    saveWeightBtn: string;
    recentWeightsTitle: string;
    chartTitle: string;
    chartSub: string;
    chartActual: string;
    chartTarget: string;
    settingsTitle: string;
    accountTitle: string;
    signedInAs: string;
    guestModeLabel: string;
    iosHomeScreenTip: string;
    languageLabel: string;
    genderLabel: string;
    birthYearLabel: string;
    heightLabel: string;
    maxHrLabel: string;
    rideModeLabel: string;
    clusterHybridLabel: string;
    indoorAppLabel: string;
    sensorTierLabel: string;
    weeklyDaysLabel: string;
    bikeInfoLabel: string;
    trainerInfoLabel: string;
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
    langLabelVi: 'VI',
    langLabelEn: 'EN',
    langSwitchAria: 'Chuyển đổi ngôn ngữ Việt hoặc Anh',
    cloudBadge: 'Đồng bộ',
    guestBadge: 'Máy này',
    syncingAria: 'Đang cập nhật dữ liệu',
    loadingTab: 'Đang mở...',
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
      name: 'Giai đoạn 1: Base & Làm quen nhịp',
      focus: 'Xây nền hiếu khí, làm quen cảm giác chân và giữ nhịp tuần ổn định.',
    },
    2: {
      name: 'Giai đoạn 2: Aerobic Build',
      focus: 'Tăng dần khối lượng Sweet Spot và kéo dài buổi đạp đường dài cuối tuần.',
    },
    3: {
      name: 'Giai đoạn 3: Power & VO2max',
      focus: 'Đẩy ngưỡng công suất với bài Threshold và VO2 Max, kiểm tra lại FTP.',
    },
    4: {
      name: 'Giai đoạn 4: Consolidate & Đỉnh điểm',
      focus: 'Củng cố sức bền đường dài Z2, xả tải hợp lý và chốt bài kiểm tra cuối chu kỳ.',
    },
  },
  cycleTypes: {
    base_cut_16w: {
      title: 'Nền tảng & Giảm cân 16 Tuần',
      subtitle: '4 khối × 4 tuần · Deload tuần 4/8/12/16 · Đo FTP tuần 1/9/16',
      badge: '16 tuần',
    },
    cut_8w: {
      title: 'Siết mỡ nhanh 8 Tuần',
      subtitle: '3 tuần tăng tải + 1 tuần Deload · Giảm ~0.5 kg/tuần',
      badge: '8 tuần',
    },
    cut_12w: {
      title: 'Siết mỡ 12 Tuần',
      subtitle: '3 khối × 4 tuần · Sweet Spot & Z2 đốt mỡ đều',
      badge: '12 tuần',
    },
    maintenance_4w: {
      title: 'Duy trì Phong độ (Lặp 4 tuần)',
      subtitle: '3 tuần đều + 1 tuần xả tải lặp lại · Calo bằng đúng TDEE',
      badge: 'Lặp 4 tuần',
    },
    performance_12w: {
      title: 'Nâng FTP & Gran Fondo 12 Tuần',
      subtitle: 'Threshold/VO2max + Đường dài 50–100 km · Deload tuần 4/8/12',
      badge: '12 tuần',
    },
  },
  genders: {
    male: 'Nam',
    female: 'Nữ',
  },
  sensorTiers: {
    rpe: {
      title: 'Không cảm biến (RPE)',
      desc: 'Tập theo nhịp thở và thang gắng sức 1–10.',
    },
    hr: {
      title: 'Dây nhịp tim (HR)',
      desc: 'Tính 5 vùng nhịp tim (bpm) chuẩn xác để giữ cường độ ngoài trời.',
    },
    power: {
      title: 'Smart Trainer / Power Meter',
      desc: 'Hiện đủ cả vùng công suất Watt lẫn nhịp tim và W/kg.',
    },
  },
  rideModes: {
    indoor: {
      title: 'Chỉ tập Indoor',
      desc: '100% bài tập trên Smart Trainer tại nhà.',
    },
    outdoor: {
      title: 'Chỉ đạp Outdoor',
      desc: '100% bài tập ngoài đường vào sáng sớm hoặc cuối tuần.',
    },
    hybrid: {
      title: 'Kết hợp Indoor + Outdoor',
      desc: 'Trong tuần tập máy gọn nhẹ, cuối tuần đạp đường dài ngoài trời.',
    },
  },
  indoorApps: {
    MyWhoosh: 'MyWhoosh',
    Zwift: 'Zwift',
    Rouvy: 'Rouvy',
    TrainerRoad: 'TrainerRoad',
    BikeComputer: 'Đồng hồ đạp xe / Tự chỉnh lực',
  },
  auth: {
    heroTitle: 'Lên lịch đạp xe, theo dõi cân nặng.',
    heroSub:
      'Xếp buổi tập trong nhà và ngoài trời theo lịch rảnh, tự chia vùng Watt, nhịp tim, calo và đồng bộ Strava.',
    googleBtn: 'Tiếp tục với Google',
    orDivider: 'hoặc',
    googleUnavailable:
      'Đăng nhập bằng Google tạm chưa sẵn sàng. Bạn hãy đăng nhập qua email.',
    googleRedirecting: 'Đang chuyển sang Google...',
    magicLinkLabel: 'Đăng nhập bằng mã qua email',
    magicLinkPlaceholder: 'ban@example.com',
    magicLinkBtn: 'Gửi mã đăng nhập',
    magicLinkSending: 'Đang gửi mã...',
    magicLinkSent:
      'Đã gửi mã 6 số tới {email}. Nhập mã vào ô bên dưới (hoặc bấm liên kết trong thư nếu đang dùng trình duyệt).',
    otpCodeLabel: 'Mã xác nhận 6 số',
    otpCodePlaceholder: '000000',
    otpVerifyBtn: 'Xác nhận và đăng nhập',
    otpVerifying: 'Đang xác nhận...',
    otpResendBtn: 'Gửi lại mã',
    otpResendWait: 'Gửi lại sau {s}s',
    otpChangeEmailBtn: 'Đổi email',
    otpInvalidError: 'Mã chưa đúng hoặc đã hết hạn. Kiểm tra thư mới nhất hoặc bấm gửi lại mã.',
    iosInstallTitle: 'Mở từ Màn hình chính iPhone',
    iosInstallBody:
      'Biểu tượng ngoài Màn hình chính lưu phiên riêng với Safari. Bấm Chia sẻ rồi chọn Thêm vào Màn hình chính trước, sau đó đăng nhập một lần trong biểu tượng đó.',
    guestBtn: 'Dùng thử không cần đăng nhập',
    guestNote: 'Dữ liệu lưu ngay trên máy này và chạy mượt khi mất mạng.',
    supabaseMissingNote:
      'Đăng nhập và đồng bộ hiện chưa khả dụng. Bạn vẫn có thể dùng và lưu dữ liệu trên máy này.',
    signOutBtn: 'Đăng xuất',
    signInPromptBtn: 'Đăng nhập để đồng bộ & nối Strava',
    errorCancelled:
      'Bạn đã huỷ đăng nhập Google. Chọn lại nếu muốn tiếp tục.',
    errorGeneric: 'Chưa thể đăng nhập lúc này. Thử lại sau vài giây.',
  },
  onboarding: {
    stepLabel: 'Bước {step} / 3',
    nextBtn: 'Tiếp tục',
    backBtn: 'Quay lại',
    finishBtn: 'Tạo lộ trình',
    step1Title: 'Thể trạng & Mục tiêu',
    step1Sub: 'Ước tính lượng calo, đạm mỗi ngày và mục tiêu cân nặng từng tuần.',
    genderLabel: 'Giới tính',
    heightLabel: 'Chiều cao (cm)',
    birthYearLabel: 'Năm sinh',
    currentWeightLabel: 'Cân nặng hiện tại (kg)',
    targetWeightLabel: 'Cân nặng mục tiêu (kg)',
    step2Title: 'Lịch rảnh & Thiết bị',
    step2Sub: 'Chọn 3 đến 6 ngày rảnh trong tuần cùng thiết bị bạn đang dùng.',
    weeklyDaysLabel: 'Các ngày có thể đạp trong tuần',
    weeklyDaysHint: 'Chọn tối thiểu 3 ngày và tối đa 6 ngày.',
    rideModeLabel: 'Hình thức tập',
    clusterLabel: 'Gom cụm ngày Indoor liền nhau & Outdoor liền nhau',
    clusterHint: 'Giảm số lần tháo lắp bánh sau khi dùng chung 1 xe cho Smart Trainer.',
    indoorAppLabel: 'Ứng dụng tập Indoor',
    sensorTierLabel: 'Cảm biến đang có',
    bikeInfoLabel: 'Tên xe / ghi chú thiết bị (tuỳ chọn)',
    bikeInfoPlaceholder: 'Ví dụ: Xe road hoặc gravel, Smart Trainer...',
    step3Title: 'Chọn Chu kỳ đầu tiên',
    step3Sub: 'Bạn có thể tạo thêm hoặc đổi chu kỳ bất kỳ lúc nào sau khi hoàn tất.',
    selectCycleLabel: 'Loại chu kỳ',
    startDateLabel: 'Ngày bắt đầu (Thứ 2)',
  },
  today: {
    weekLabel: 'Tuần',
    loopLabel: 'Vòng lặp',
    ofTotalWeeks: '/ {total}',
    streakLabel: 'Chuỗi tuần',
    streakWeeks: '{n} tuần',
    deloadBadge: 'Tuần Xả Tải',
    ftpTestBadge: 'Ngày Đo FTP',
    preStartBanner: 'Còn {days} ngày tới ngày bắt đầu ({date}). Bên dưới là lịch tuần 1.',
    postEndBanner: 'Chu kỳ đã kết thúc ngày {date}. Xem lại tổng kết bên dưới.',
    backToToday: 'Về hôm nay',
    prevWeek: 'Tuần trước',
    nextWeek: 'Tuần sau',
    typeBadges: {
      indoor: 'TRONG NHÀ · ERG',
      outdoor: 'NGOÀI TRỜI',
      rest: 'NGHỈ PHỤC HỒI',
    },
    adaptiveHeading: 'Điều chỉnh linh hoạt hôm nay',
    adaptiveToggleOpen: 'Điều chỉnh lịch / Thời tiết',
    adaptiveToggleClose: 'Thu gọn điều chỉnh',
    swapDayBtn: 'Đổi ngày',
    undoSwapBtn: 'Huỷ đổi ngày',
    swapPickerPrompt: 'Chuyển bài này sang ngày nghỉ nào trong tuần?',
    swapBlockedLogged: 'Không thể đổi ngày vì buổi tập hoặc ngày nghỉ đã có dữ liệu ghi nhận.',
    noRestDaysToSwap: 'Tuần này không có ngày nghỉ trống để hoán đổi.',
    rainIndoorBtn: 'Trời mưa → Đổi Indoor',
    quick30Btn: 'Rút gọn 30p',
    restoreWorkoutBtn: 'Khôi phục bài gốc',
    timer: {
      openBtn: 'Bấm giờ buổi tập',
      collapseBtn: 'Ẩn đồng hồ',
      startBtn: 'Bắt đầu',
      pauseBtn: 'Tạm dừng',
      resumeBtn: 'Tiếp tục',
      resetBtn: 'Đặt lại',
      finishBtn: 'Chốt hoàn thành',
      elapsedLabel: 'Đã đạp',
      plannedLabel: 'Mục tiêu',
      wakeLockActive: 'Giữ màn hình luôn sáng',
    },
    stravaSyncedBadge: 'Đã nhập từ Strava',
    stravaDuration: 'Thời gian',
    stravaDistance: 'Quãng đường',
    stravaAvgHr: 'HR TB',
    stravaAvgWatts: 'Watt TB',
    stravaCalories: 'Calo',
    guideHeading: 'Hướng dẫn thực hiện',
    indoorInstructionLabel: 'Bài tập / Thư mục gợi ý',
    gearingLabel: 'Đĩa & líp gợi ý',
    cadenceLabel: 'Guồng chân mục tiêu',
    distanceLabel: 'Cự ly mục tiêu',
    durationLabel: 'Thời lượng',
    structureLabel: 'Cấu trúc buổi đạp',
    fuelReminderLabel: 'Dinh dưỡng trước giờ đạp',
    zoneTargetsHeading: 'Vùng tập cho bạn',
    powerLabel: 'Công suất (Power)',
    hrLabel: 'Nhịp tim (HR)',
    rpeLabel: 'Cảm giác RPE',
    noFtpHint: 'Chưa có FTP: tập theo nhịp tim và cảm giác bên dưới.',
    enterFtpLink: 'Nhập FTP sau Ramp Test',
    wheelSwapHeading: 'Nhắc chuẩn bị xe & bánh sau',
    wheelSwapMount:
      'Chiều/tối nay: Lắp xe lên Smart Trainer để giữ nguyên suốt cụm buổi Indoor trong tuần.',
    wheelSwapDismount:
      'Tối nay: Tháo xe khỏi trainer, lắp lại bánh sau (trục 12×142mm) & sạc đồng hồ cho buổi Outdoor sớm.',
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
    seasonRecapTitle: 'Tổng kết Chu kỳ',
    seasonRecapSub: 'Chu kỳ này đã kết thúc. Xem lại những buổi đã đạp.',
    recapCompletion: 'Buổi hoàn thành',
    recapWeight: 'Thay đổi cân nặng',
    recapFtp: 'FTP & W/kg',
    startNewCycleBtn: 'Bắt đầu Chu kỳ mới',
    viewPlanSeasonAria: 'Mở lộ trình và các chu kỳ',
  },
  checklists: {
    indoor_fan: 'Bật quạt thổi thẳng vào người',
    indoor_towel: 'Phủ khăn chống mồ hôi lên khung xe',
    indoor_c606: 'Tắt điều khiển trainer trên đồng hồ ngoài trời (nếu dùng)',
    outdoor_snack: 'Ăn nhẹ 1 quả chuối hoặc lát bánh mì trước 20 phút',
    outdoor_water: 'Mang đủ 2 bình nước + viên/gói điện giải',
    outdoor_charge: 'Kiểm tra pin đồng hồ & cảm biến HR/Cadence',
    rest_stretch: 'Giãn cơ đùi trước, gân kheo, hông và lưng 15 phút',
    rest_sleep: 'Ngủ sớm trước 22:00 để cơ bắp hồi phục và đốt mỡ tốt hơn',
    rest_wheel_prep: 'Lắp xong bánh sau và siết trục vừa tay',
  },
  workouts: {
    ramp_test: {
      title: 'Ramp Test (Đo ngưỡng FTP)',
      gearing: 'Đĩa nhỏ, líp giữa (ít ồn, đường xích thẳng)',
      rpeText: 'Bắt đầu rất nhẹ, nặng dần mỗi phút tới khi không giữ nổi guồng chân (RPE 9-10).',
      coachTip: 'Khởi động kỹ 10 phút. Dừng khi guồng tụt dưới 65 rpm, rồi nhập FTP vào tab Vùng tập.',
    },
    sweet_spot: {
      title: 'Sweet Spot Intervals',
      gearing: 'Đĩa nhỏ, líp giữa (để trainer tự giữ lực ERG)',
      rpeText: 'Nặng vừa nhưng bền (RPE 7/10): thở sâu thành nhịp, nói được từng câu ngắn.',
      coachTip: 'Chọn bài 45-50 phút, tăng dần độ khó qua từng tuần. Giữ vai và tay thả lỏng.',
    },
    threshold: {
      title: 'Threshold Intervals (Z4)',
      gearing: 'Đĩa nhỏ, líp giữa (ERG mode)',
      rpeText: 'Khá căng (RPE 8/10): chân mỏi rõ cuối mỗi hiệp nhưng chưa kiệt sức.',
      coachTip: 'Chọn bài Threshold 45-50 phút mức cơ bản. Giữ guồng chân đều khi lực tăng.',
    },
    vo2max: {
      title: 'VO2 Max Intervals (Z5)',
      gearing: 'Đĩa nhỏ, líp giữa (ERG mode)',
      rpeText: 'Rất nặng trong 2-3 phút ngắn (RPE 9/10), thở dốc mạnh, quay nhẹ lúc nghỉ giữa hiệp.',
      coachTip: 'Chọn bài VO2 Max 45 phút. Hít sâu hết cỡ ở các đoạn nghỉ giữa tổ.',
    },
    deload_indoor_mon: {
      title: 'Đạp nhẹ Xả tải (Deload)',
      gearing: 'Đĩa nhỏ, líp nhẹ-giữa (ERG mode)',
      rpeText: 'Nhẹ chân, êm nhịp (RPE 4/10), không ép nhịp tim.',
      coachTip: 'Tuần xả tải giúp cơ thể hồi phục sau các tuần nặng trước khi bước vào khối mới.',
    },
    endurance_tue: {
      title: 'Endurance Z2 Đều chân',
      gearing: 'Đĩa nhỏ, líp giữa (ERG mode)',
      rpeText: 'Dễ chịu (RPE 4-5/10): nói chuyện trọn câu tự nhiên, mồ hôi ra đều.',
      coachTip: 'Giữ guồng chân tròn 85-95 rpm để đốt mỡ đều và đỡ mỏi khớp gối.',
    },
    rest_wed: {
      title: 'Nghỉ đạp & Chuẩn bị xe',
      rpeText: 'Không lên xe hôm nay, chỉ giãn cơ nhẹ và thở sâu.',
      coachTip: 'Nếu đạp Hybrid 1 xe, tối nay lắp lại bánh sau để sáng mai ra đường ngay.',
    },
    outdoor_thu_tempo: {
      title: 'Sáng sớm: Z2 + 2×10p Tempo',
      structure: '15p khởi động nhẹ + đạp Z2 xen kẽ 2 hiệp 10p Tempo (Z3) + 10p thả lỏng',
      fuelReminder: 'Uống 200ml nước và ăn 1 quả chuối hoặc lát bánh mì trước 20 phút.',
      rpeText: 'Đoạn Z2 nói chuyện thoải mái; 2 hiệp Tempo Z3 cảm thấy hơi gắt và đều chân (RPE 6-7/10).',
      coachTip: 'Theo dõi nhịp tim ổn định, tránh bứt tốc quá mạnh khi gặp gió ngược hoặc dốc cầu.',
    },
    outdoor_thu_deload: {
      title: 'Sáng sớm Xả tải: 20 km Z2 nhẹ',
      structure: '10p khởi động + giữ trọn Z2 nhẹ chân + 5p thả lỏng',
      fuelReminder: 'Ăn nhẹ 1 quả chuối trước 20 phút, giữ bụng nhẹ.',
      rpeText: 'Rất dễ chịu (RPE 3-4/10), bỏ toàn bộ đoạn Tempo Z3 trong tuần xả tải.',
      coachTip: 'Đạp thong thả buổi sáng, giữ guồng chân đều trên 85 rpm.',
    },
    rest_fri: {
      title: 'Nghỉ hẳn & Ngủ sớm',
      rpeText: 'Giữ chân thật tươi cho buổi đường dài cuối tuần.',
      coachTip: 'Uống đủ nước cả ngày, giãn cơ 15 phút buổi tối và đi ngủ trước 22:00.',
    },
    outdoor_sat_long: {
      title: 'Long Ride Z2 Đốt mỡ Chủ lực',
      structure: '15p khởi động chậm + giữ trọn nhịp tim Z2 đều đặn + 10p thả lỏng cuối buổi',
      fuelReminder: 'Ăn sáng nhẹ trước 25-30p (chuối + bánh mì); nạp thêm ở phút 60 nếu đi > 40 km.',
      rpeText: 'Ổn định từ đầu đến cuối (RPE 4-5/10): nói được trọn câu suốt cung đường.',
      coachTip: 'Đây là buổi đốt mỡ chủ lực trong tuần. Đừng đua tốc độ với nhóm khác; giữ đúng vùng Z2.',
    },
    outdoor_sat_deload: {
      title: 'Long Ride Xả tải (~25 km Z2)',
      structure: '10p khởi động + đạp thư giãn Z1-Z2 khoảng 25 km + 5p thả lỏng',
      fuelReminder: 'Ăn nhẹ trước khi xuất phát 20p và mang 2 bình nước điện giải.',
      rpeText: 'Nhẹ nhàng (RPE 3-4/10), về nhà vẫn thấy còn dư sức.',
      coachTip: 'Giữ nhịp tim thấp hơn mọi tuần 5-8 bpm để chân hồi phục hẳn.',
    },
    gran_fondo_sat: {
      title: 'Gran Fondo Endurance (50–100 km)',
      structure: '20p khởi động Z1-Z2 + giữ Z2 bền có chèn 2 đoạn Tempo nhẹ + 10p thả lỏng',
      fuelReminder: 'Ăn sáng đủ tinh bột trước 40p; ăn bổ sung 30-45g carb mỗi giờ trên yên.',
      rpeText: 'Bền bỉ đường dài (RPE 5-6/10): phân phối sức đều để 20 km cuối không bị tụt lực.',
      coachTip: 'Uống từng ngụm nước nhỏ mỗi 15 phút để giữ nhịp tim không bị trôi lên cao.',
    },
    recovery_sun: {
      title: 'Phục hồi nhẹ trên Trainer',
      gearing: 'Đĩa nhỏ, líp lớn/giữa (ERG mode rất nhẹ)',
      rpeText: 'Rất nhẹ (RPE 2-3/10): xoay chân xả axit lactic, không thở dốc.',
      coachTip: 'Đạp tròn chân, nhịp thở êm như đi bộ nhanh để tái tạo năng lượng cho tuần mới.',
    },
    indoor_tempo_equiv: {
      title: 'Trời mưa: Indoor Tempo 50p',
      gearing: 'Đĩa nhỏ, líp giữa (ERG mode)',
      rpeText: 'Tương đương buổi sáng ngoài trời: 10p khởi động + 2×12p Z3 Tempo (nghỉ 6p) + 10p thả lỏng (RPE 6-7/10).',
      coachTip: 'Mở quạt mạnh vì đạp trong nhà không có gió trời làm mát.',
    },
    indoor_long_equiv: {
      title: 'Trời mưa: Indoor Z2 60p thay Long Ride',
      gearing: 'Đĩa nhỏ, líp giữa (ERG mode)',
      rpeText: 'Đều chân Z2 liên tục 60 phút (RPE 4-5/10), bù cho buổi đường dài ngoài trời.',
      coachTip: 'Đứng nhổm khỏi yên 15 giây mỗi 15 phút để giảm tê yên khi đạp máy lâu.',
    },
    quick_30m_hiit: {
      title: 'Bài Rút Gọn 30 Phút (Sweet Spot)',
      gearing: 'Đĩa nhỏ, líp giữa (ERG mode)',
      rpeText: 'Gọn mà chất (RPE 7/10): 5p khởi động + 2×8p Sweet Spot (nghỉ 2p) + 7p thả lỏng.',
      coachTip: 'Chỉ có 30 phút hôm nay? Tập gọn bài này để giữ nhịp.',
    },
  },
  plan: {
    heading: 'Lộ trình & Chu kỳ',
    seasonLabel: 'Chu kỳ đang theo dõi',
    newCycleBtn: '+ Tạo chu kỳ mới',
    exportIcsBtn: 'Xuất tệp lịch (.ics)',
    overallProgress: 'Tiến độ chu kỳ',
    ridesCompleted: 'buổi đã tập',
    jumpToCurrent: 'Tới tuần hiện tại',
    weekPrefix: 'Tuần',
    targetWeightLabel: 'Mục tiêu',
    deloadTag: 'Xả tải',
    ftpTag: 'Đo FTP',
    currentWeekTag: 'Hiện tại',
    swappedTag: 'Đã đổi',
    toggleRideAria: 'Đánh dấu hoàn thành buổi tập',
    statusActive: 'Đang chạy',
    statusCompleted: 'Hoàn tất',
    statusArchived: 'Lưu trữ',
    newCycleModalTitle: 'Bắt đầu Chu kỳ mới',
    newCycleNameLabel: 'Tên chu kỳ (tuỳ chọn)',
    newCycleTargetWeightLabel: 'Cân nặng mục tiêu (kg)',
    newCycleStartDateLabel: 'Ngày bắt đầu (Thứ 2)',
    createCycleBtn: 'Tạo & Kích hoạt',
    cancelBtn: 'Huỷ',
    seasonMetaFixed: '{start} – {end} · {from} → {to} kg',
    seasonMetaRepeating: 'Từ {start} · Lặp 4 tuần · Giữ {weight} kg',
    afterCycleHeading: 'Sau tuần {weeks} (từ {date})',
    afterCycleBody:
      'Chu kỳ hiện tại khép lại nhưng toàn bộ lịch sử tập, cân nặng và FTP vẫn giữ nguyên. Khi xong mùa này, bạn có thể nối tiếp bằng Duy trì 4 tuần lặp, Siết mỡ thêm hoặc Nâng FTP 12 tuần.',
    afterCycleCta: 'Chọn chu kỳ tiếp theo',
    repeatingLoopHeading: 'Tự lặp lại mỗi 4 tuần',
    repeatingLoopBody:
      'Chu kỳ Duy trì tự xoay vòng liên tục không giới hạn và vẫn giữ toàn bộ lịch sử cân nặng, FTP. Bạn có thể mở chu kỳ mới bất cứ lúc nào nếu đổi mục tiêu.',
    newCycleClosingNotice:
      'Tạo chu kỳ mới lúc này sẽ chuyển "{name}" sang Hoàn tất. Toàn bộ buổi đã tập, cân nặng và FTP vẫn được giữ nguyên.',
    newCycleHistoryNote:
      'Mùa cũ được lưu trong mục Lộ trình; toàn bộ lịch sử tập, cân nặng và FTP nối tiếp sang mùa mới.',
    filters: {
      groupAria: 'Lọc buổi tập theo loại',
      all: 'Tất cả',
      remaining: 'Chưa đạp',
      indoor: 'Indoor',
      outdoor: 'Outdoor',
      emptyFiltered: 'Không có buổi phù hợp bộ lọc này.',
      ridesShort: 'buổi',
    },
  },
  zones: {
    heading: 'Vùng tập & Dinh dưỡng',
    rpeNotice:
      'Bạn đang chọn cấp độ Không cảm biến (RPE). Các vùng bên dưới dùng để tham khảo khi bạn gắn thêm dây HR hoặc Power Meter.',
    hrOnlyNotice:
      'Bạn đang dùng cảm biến Nhịp tim (HR). Tập trung vào bảng 5 vùng HR bên dưới; bảng Power sẽ kích hoạt khi bạn nâng cấp Power Meter.',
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
    ftpValidationError: 'Nhập FTP từ 50 đến 600 W.',
    toggleFtpFormOpen: 'Cập nhật FTP',
    toggleFtpFormClose: 'Đóng biểu mẫu',
    ftpHistoryTitle: 'Lịch sử các lần đo FTP',
    deleteEntry: 'Xoá',
    powerZonesTitle: '6 Vùng Công Suất (Power)',
    powerZonesSub: 'Tính tự động theo FTP và khớp với mục bài tập trong {app}.',
    spectrumTitle: 'Phổ phân bổ vùng tập',
    enterFtpPrompt: 'Nhập FTP ở trên để hiện dải Watt chính xác từng vùng.',
    hrZonesTitle: '5 Vùng Nhịp Tim (HR)',
    hrZonesSub: 'Dùng để kiểm soát cường độ trên đồng hồ hoặc dây đo nhịp tim.',
    maxHrInlineLabel: 'Max HR',
    nutritionTitle: 'Dinh dưỡng & Calo theo Chu kỳ',
    nutritionSubCut: 'Mifflin-St Jeor theo giới tính & cân nặng hiện tại để giảm ~0.5 kg/tuần.',
    nutritionSubMaint: 'Chu kỳ Duy trì: mục tiêu nạp bằng đúng TDEE để giữ cân và phong độ.',
    nutritionSubPerf: 'Chu kỳ Nâng FTP & Đường dài: cộng nhẹ +150 kcal giúp hồi phục glycogen tốt.',
    bmrLabel: 'BMR (Chuyển hoá cơ bản)',
    tdeeLabel: 'TDEE (theo lịch tuần)',
    targetCalLabel: 'Calo mục tiêu mỗi ngày',
    proteinLabel: 'Mục tiêu Đạm (Protein)',
    kcalPerDay: 'kcal/ngày',
    deficitNoteCut: 'Thâm hụt ~550 kcal/ngày giúp giảm mỡ đều mà vẫn đủ sức đạp.',
    deficitNoteMaint: 'Cân bằng 0 kcal thâm hụt giúp duy trì sức mạnh ổn định quanh năm.',
    deficitNotePerf: 'Thặng dư nhẹ +150 kcal nuôi cơ bắp cho các buổi Threshold và Gran Fondo.',
    proteinNote: 'Đạt đủ lượng đạm mỗi ngày để bảo vệ khối cơ khi tập cường độ cao.',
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
        benefit: 'Cải thiện ngưỡng FTP hiệu quả mà ít gây quá tải.',
      },
      Z4: {
        name: 'Z4 · Ngưỡng Lactate (Threshold)',
        benefit: 'Nâng công suất giữ đều suốt 30-60 phút.',
      },
      Z5: {
        name: 'Z5 · VO2max',
        benefit: 'Mở rộng trần hấp thụ oxy tối đa bằng các tổ kéo dài 2-4 phút.',
      },
    },
    hrZoneMeta: {
      Z1: {
        name: 'Z1 · Khởi động / Hồi phục',
        feel: 'Rất nhẹ, thở bằng mũi thoải mái.',
      },
      Z2: {
        name: 'Z2 · Đốt mỡ nền tảng',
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
    subTabs: {
      analytics: 'Tiến độ',
      settings: 'Cài đặt',
    },
    scopeCurrent: 'Chu kỳ hiện tại',
    scopeAllTime: 'Tất cả thời gian',
    scopeGroupAria: 'Phạm vi thống kê',
    shareCardBtn: 'Chia sẻ thành tích (Story 9:16)',
    shareModalTitle: 'Thẻ thành tích 9:16',
    downloadPngBtn: 'Lưu ảnh PNG',
    shareNativeBtn: 'Chia sẻ ngay',
    closeBtn: 'Đóng',
    stravaTitle: 'Đồng bộ Strava',
    stravaConnectedStatus: 'Đã kết nối Strava',
    stravaNotConnectedStatus: 'Chưa kết nối Strava',
    stravaConnectBtn: 'Kết nối Strava',
    stravaSyncBtn: 'Đồng bộ Strava ngay',
    stravaSyncing: 'Đang kéo hoạt động...',
    stravaLastSync: 'Đồng bộ gần nhất',
    stravaSyncedCount: 'Đã cập nhật {n} buổi tập từ Strava.',
    stravaGuestNotice: 'Đăng nhập tài khoản để nối Strava.',
    stravaPopupNote: 'Đồng bộ 14 ngày gần nhất (Ride, VirtualRide, GravelRide).',
    kpiWeight: 'Cân nặng hiện tại',
    kpiWeightDelta: 'Biến động cân',
    kpiLost: 'Đã giảm',
    kpiLostRemaining: 'Còn {kg} kg tới mục tiêu',
    kpiCompletion: 'Hoàn thành',
    kpiWPerKg: 'Chỉ số W/kg',
    noFtpShort: 'Chưa đo FTP',
    paceLabel: 'Nhịp cân (14 ngày)',
    paceUnit: 'kg/tuần',
    paceOnTrack: 'Đúng nhịp mục tiêu',
    paceBehind: 'Chậm hơn mục tiêu',
    pacePreStart: 'Chu kỳ chưa bắt đầu',
    paceMaintSteady: 'Cân nặng đang giữ ổn định',
    paceMaintDrifting: 'Cân nặng đang nhích khỏi mốc',
    paceNeedMore: 'Ghi ít nhất 2 lần cân cách nhau 3 ngày trong 14 ngày gần nhất để tính nhịp cân.',
    projectedGoalLabel: 'Dự kiến chạm đích',
    ftpGainLabel: 'Tăng FTP',
    logWeightTitle: 'Ghi cân nặng',
    weightDateLabel: 'Ngày cân',
    weightValueLabel: 'Cân nặng (kg)',
    saveWeightBtn: 'Ghi cân nặng',
    recentWeightsTitle: 'Lịch sử cân nặng',
    chartTitle: 'Biểu đồ cân nặng',
    chartSub: 'So sánh cân nặng thực tế với đường mục tiêu.',
    chartActual: 'Thực tế',
    chartTarget: 'Mục tiêu lý tưởng',
    settingsTitle: 'Hồ sơ & Lịch tập',
    accountTitle: 'Tài khoản & Đồng bộ',
    signedInAs: 'Đang đăng nhập',
    guestModeLabel: 'Lưu trên máy',
    iosHomeScreenTip:
      'Mở từ Màn hình chính iPhone chạy phiên riêng với Safari: đăng nhập lại một lần trong biểu tượng đó để tải toàn bộ dữ liệu đã lưu.',
    languageLabel: 'Ngôn ngữ hiển thị',
    genderLabel: 'Giới tính',
    birthYearLabel: 'Năm sinh',
    heightLabel: 'Chiều cao (cm)',
    maxHrLabel: 'Max HR (bpm)',
    rideModeLabel: 'Hình thức tập',
    clusterHybridLabel: 'Gom cụm Indoor / Outdoor',
    indoorAppLabel: 'App Indoor',
    sensorTierLabel: 'Cảm biến',
    weeklyDaysLabel: 'Các ngày đạp trong tuần',
    bikeInfoLabel: 'Xe đạp',
    trainerInfoLabel: 'Smart Trainer',
    backupTitle: 'Sao lưu & Khôi phục dữ liệu',
    exportBtn: 'Xuất file JSON sao lưu',
    importBtn: 'Nhập file JSON',
    importSuccess: 'Đã khôi phục dữ liệu thành công.',
    importError: 'File JSON không hợp lệ hoặc sai định dạng WattFlow.',
    resetBtn: 'Đặt lại toàn bộ dữ liệu',
    resetDialogTitle: 'Xoá toàn bộ dữ liệu đã lưu?',
    resetDialogBody:
      'Tất cả lịch sử tập, cân nặng, FTP và ghi chú trên máy này sẽ quay về mặc định ban đầu. Bạn nên xuất JSON sao lưu trước khi xoá.',
    resetCancel: 'Giữ lại dữ liệu',
    resetConfirm: 'Xoá và reset',
  },
};
