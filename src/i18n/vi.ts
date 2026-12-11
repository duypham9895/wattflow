import type {
  BaselineVolume,
  ClimateMode,
  CycleType,
  DayOfWeekIndex,
  DeloadCadence,
  FtpTestProtocol,
  FuelingDayTier,
  Gender,
  HrZoneId,
  HrZoneMethod,
  IndoorApp,
  NeatLevel,
  PhaseId,
  PlanSource,
  PowerZoneId,
  RideMode,
  SensorTier,
  TidModel,
  WorkoutArchetype,
  WorkoutDifficulty,
  WorkoutLibraryCategory,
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
  planSources: Record<PlanSource, { title: string; desc: string }>;
  baselineVolumes: Record<BaselineVolume, { title: string; desc: string }>;
  deloadCadences: Record<DeloadCadence, string>;
  tidModels: Record<TidModel, { title: string; desc: string }>;
  neatLevels: Record<NeatLevel, string>;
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
    homeLink: string;
    privacyLink: string;
    termsLink: string;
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
    weekdayCapLabel: string;
    weekendCapLabel: string;
    baselineVolumeLabel: string;
    rideModeLabel: string;
    clusterLabel: string;
    clusterHint: string;
    indoorAppLabel: string;
    planSourceLabel: string;
    sensorTierLabel: string;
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
    lthrTestBadge: string;
    rpeTestBadge: string;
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
      upNextLabel: string;
      blockTargetLabel: string;
      blockRemainingLabel: string;
    };
    plannedTssLabel: string;
    progressionLabel: string;
    blocksHeading: string;
    ftpProtocolLabel: string;
    ftpProtocolOutdoorHint: string;
    ftpProtocolCapWarning: string;
    exportZwoBtn: string;
    exportErgBtn: string;
    exportFitBtn: string;
    readinessRedTitle: string;
    readinessYellowTitle: string;
    readinessSwitchZ2Btn: string;
    readinessSwapBtn: string;
    syncedFromMyWhooshBadge: string;
    libraryBadge: string;
    revertImportedBtn: string;
    revertLibraryBtn: string;
    pickFromLibraryBtn: string;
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
    powerIndoorLabel: string;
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
    climateLabel: string;
    climateOptions: Record<ClimateMode, string>;
    heatDeratingBadge: string;
    dailyFuelHeading: string;
    dailyFuelTierLabels: Record<FuelingDayTier, string>;
    dailyFuelCarbsLabel: string;
    dailyFuelProteinLabel: string;
    dailyFuelFatLabel: string;
    dailyFuelProtectedNote: string;
    dailyFuelRedsNote: string;
    dailyFuelEaCautionNote: string;
    dailyFuelRideBurn: string;
    dailyFuelRestTag: string;
    onBikeFuelHeading: string;
    onBikeCarbsLabel: string;
    onBikeFluidLabel: string;
    onBikeSodiumLabel: string;
    onBikeBottlesSuffix: string;
    onBikeDualSourceNote: string;
    onBikeWaterOnlyNote: string;
    offBikeHeading: string;
    offBikeStrengthTag: string;
    offBikeMobilityTag: string;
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
    subTabs: Record<'schedule' | 'library', string>;
    libraryTag: string;
    seasonLabel: string;
    newCycleBtn: string;
    exportIcsBtn: string;
    pushIntervalsBtn: string;
    pushIntervalsBusy: string;
    pushIntervalsSuccess: string;
    pushIntervalsError: string;
    myWhooshSyncBanner: string;
    pullIntervalsBtn: string;
    pullIntervalsBusy: string;
    pullIntervalsSuccess: string;
    pullIntervalsEmpty: string;
    pullIntervalsError: string;
    importMyWhooshBtn: string;
    importMyWhooshSuccess: string;
    importMyWhooshError: string;
    syncedMyWhooshTag: string;
    overallProgress: string;
    ridesCompleted: string;
    jumpToCurrent: string;
    weekPrefix: string;
    targetWeightLabel: string;
    deloadTag: string;
    ftpTag: string;
    lthrTag: string;
    rpeTag: string;
    currentWeekTag: string;
    swappedTag: string;
    strengthTag: string;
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
    seasonMetaEndurance: string;
    seasonMetaRepeating: string;
    weeklyTssShort: string;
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
    indoorFtpLabel: string;
    indoorFtpPlaceholder: string;
    ftpProtocolLabel: string;
    ftpProtocols: Record<
      FtpTestProtocol,
      {
        label: string;
        duration: string;
        formula: string;
        hint: string;
      }
    >;
    previewOutdoor: string;
    previewIndoor: string;
    powerZonesTitle: string;
    powerZonesSub: string;
    spectrumTitle: string;
    enterFtpPrompt: string;
    hrZonesTitle: string;
    hrZonesSub: string;
    maxHrInlineLabel: string;
    lthrLabel: string;
    restingHrLabel: string;
    hrOptionalPlaceholder: string;
    hrMethodLabels: Record<HrZoneMethod, string>;
    hrFallbackHint: string;
    nutritionTitle: string;
    nutritionSubCut: string;
    nutritionSubMaint: string;
    nutritionSubPerf: string;
    nutritionSubEndurance: string;
    bmrLabel: string;
    tdeeLabel: string;
    tdeeBreakdown: string;
    tdeeMeasuredBadge: string;
    targetCalLabel: string;
    proteinLabel: string;
    kcalPerDay: string;
    deficitNoteCutDynamic: string;
    aggressiveCutNote: string;
    deficitNoteMaint: string;
    deficitNotePerf: string;
    deficitNoteEndurance: string;
    proteinNote: string;
    heatDeratingNote: string;
    periodizedTiersTitle: string;
    periodizedTiersSub: string;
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
    stravaConnectError: string;
    stravaNotConfigured: string;
    stravaSyncError: string;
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
    genderLabel: string;
    birthYearLabel: string;
    heightLabel: string;
    rideModeLabel: string;
    clusterHybridLabel: string;
    hybridOutdoorDaysLabel: string;
    hybridSplitSummary: string;
    hybridPresetMostlyIndoor: string;
    hybridPresetBalanced: string;
    hybridDayInShort: string;
    hybridDayOutShort: string;
    hybridOutdoorDaysHint: string;
    indoorAppLabel: string;
    planSourceLabel: string;
    sensorTierLabel: string;
    weeklyDaysLabel: string;
    weekdayCapLabel: string;
    weekendCapLabel: string;
    baselineVolumeLabel: string;
    deloadCadenceLabel: string;
    tidModelLabel: string;
    tidModelHint: string;
    reversePeriodizationLabel: string;
    reversePeriodizationHint: string;
    includeStrengthLabel: string;
    includeStrengthHint: string;
    mastersHint: string;
    nutritionProfileTitle: string;
    nutritionProfileNote: string;
    neatLevelLabel: string;
    zonesLinkHint: string;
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
    diagTitle: string;
    diagConfidence: Record<'none' | 'early' | 'building' | 'high', string>;
    diagReadinessLabels: Record<'green' | 'yellow' | 'red', string>;
    diagActionImport: string;
    diagActionToday: string;
    diagActionZones: string;
    pmcTitle: string;
    pmcSub: string;
    pmcCtlLabel: string;
    pmcAtlLabel: string;
    pmcTsbLabel: string;
    pmcRampLabel: string;
    tidTitle: string;
    tidSub: string;
    tidZ1Label: string;
    tidZ2Label: string;
    tidZ3Label: string;
    tidGreyWarning: string;
    tidHealthy: string;
    tidSweetSpotAligned: string;
    deload21Title: string;
    deload21AcceptBtn: string;
    deload21DismissBtn: string;
    durabilityTitle: string;
    durabilitySub: string;
    durabilityPwHrLabel: string;
    durabilityEfLabel: string;
    durabilityHeatNote: string;
    durabilityNoData: string;
    profileTitle: string;
    profileSub: string;
    profilePhenotypes: Record<'puncheur_sprinter' | 'all_rounder' | 'diesel_tt' | 'unknown', string>;
    profileLabels: Record<'s5' | 'm1' | 'm5' | 'm20', string>;
    fitImportTitle: string;
    fitImportSub: string;
    fitImportBtn: string;
    fitImportBusy: string;
    fitImportReceipt: string;
    fitImportError: string;
    fitGuideMagene: string;
    fitGuidePlatforms: string;
    ridesLedgerTitle: string;
    ridesLedgerEmpty: string;
    rideSourceLabels: Record<
      'fit_file' | 'tcx_file' | 'gpx_file' | 'intervals' | 'wahoo' | 'garmin' | 'strava' | 'manual',
      string
    >;
    wellnessTitle: string;
    wellnessHrvLabel: string;
    wellnessRhrLabel: string;
    wellnessSleepLabel: string;
    wellnessBaselineUnit: string;
    intervalsTitle: string;
    intervalsSub: string;
    intervalsConnectedStatus: string;
    intervalsDisconnectedStatus: string;
    intervalsTokenLabel: string;
    intervalsTokenPlaceholder: string;
    intervalsAthleteIdLabel: string;
    intervalsHelper: string;
    intervalsConnectBtn: string;
    intervalsOAuthBtn: string;
    intervalsSyncBtn: string;
    intervalsPushBtn: string;
    intervalsDisconnectBtn: string;
    intervalsBusy: string;
    intervalsGuestNotice: string;
    intervalsSyncReceipt: string;
    intervalsPushReceipt: string;
    intervalsError: string;
    myWhooshSyncTitle: string;
    myWhooshSyncSub: string;
    myWhooshPullIntervalsBtn: string;
    myWhooshPullBusy: string;
    myWhooshPullReceipt: string;
    myWhooshPullEmpty: string;
    myWhooshPullError: string;
    myWhooshImportBtn: string;
    myWhooshImportStartLabel: string;
    myWhooshImportReceipt: string;
    myWhooshImportError: string;
    myWhooshClearImportedBtn: string;
    myWhooshSyncedCount: string;
    myWhooshConnectIntervalsHint: string;
    directSyncTitle: string;
    directSyncSub: string;
    garminTitle: string;
    wahooTitle: string;
    providerReadyViaBridge: string;
    providerConnectedStatus: string;
    providerConnectBtn: string;
    providerSyncBtn: string;
    providerPushBtn: string;
    providerDisconnectBtn: string;
    providerActionDone: string;
    providerActionError: string;
  };
  library: {
    heading: string;
    subheading: string;
    searchPlaceholder: string;
    searchAria: string;
    categoryGroupAria: string;
    allCategories: string;
    categories: Record<WorkoutLibraryCategory, string>;
    durationLabel: string;
    durationOptions: Record<'all' | 'short' | 'medium' | 'long', string>;
    difficultyLabel: string;
    difficulties: Record<'all' | WorkoutDifficulty, string>;
    resultsCount: string;
    emptyState: string;
    resetFiltersBtn: string;
    targetBanner: string;
    clearTargetBtn: string;
    assignDateLabel: string;
    assignBtn: string;
    assignedSuccess: string;
    openInTodayBtn: string;
    pushIntervalsBtn: string;
    pushIntervalsBusy: string;
    pushIntervalsSuccess: string;
    pushIntervalsError: string;
    stepsHeading: string;
    estimatedKjLabel: string;
    expandAria: string;
    collapseAria: string;
    coachNoteLabel: string;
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
      subtitle: '4 giai đoạn xây nền & đốt mỡ bền · Đo ngưỡng tuần 1/9/16',
      badge: '16 tuần',
    },
    cut_8w: {
      title: 'Siết mỡ nhanh 8 Tuần',
      subtitle: 'Tăng tải tập trung + Z2 đốt mỡ · Nhịp giảm ổn định',
      badge: '8 tuần',
    },
    cut_12w: {
      title: 'Siết mỡ 12 Tuần',
      subtitle: '3 khối tăng tiến · Sweet Spot & Z2 đốt mỡ đều',
      badge: '12 tuần',
    },
    maintenance_4w: {
      title: 'Duy trì Phong độ (Lặp 4 tuần)',
      subtitle: 'Nhịp tập đều + xả tải định kỳ · Calo bằng đúng TDEE',
      badge: 'Lặp 4 tuần',
    },
    performance_12w: {
      title: 'Nâng FTP & Gran Fondo 12 Tuần',
      subtitle: 'Threshold/VO2max + Đường dài 50–160 km · Đo ngưỡng tuần 1/7/12',
      badge: '12 tuần',
    },
    endurance_build_12w: {
      title: 'Xây Sức Bền & Thể Lực 12 Tuần',
      subtitle: 'Tăng nền hiếu khí Z2, Sweet Spot & VO2max · Không ép giảm cân',
      badge: '12 tuần',
    },
    time_crunched_8w: {
      title: 'Đạp Ít Giờ 8 Tuần (3–5h/tuần)',
      subtitle: 'Tối ưu 3–4 buổi ngắn 45–60p/tuần · Sweet Spot & VO2max gọn lực',
      badge: '8 tuần',
    },
    climbing_8w: {
      title: 'Leo Đèo & Lực Đạp 8 Tuần',
      subtitle: 'Chuỗi leo dốc guồng thấp 55–65 rpm tăng mô-men xoắn & chỉ số W/kg',
      badge: '8 tuần',
    },
    group_ride_8w: {
      title: 'Đua Nhóm & Bứt Tốc 8 Tuần',
      subtitle: 'Chuỗi bứt tốc 30s Z6 + bám tốp 90s Sweet Spot chuẩn bị tốp nhanh cuối tuần',
      badge: '8 tuần',
    },
    return_to_ride_4w: {
      title: 'Phục Hồi Trở Lại 4 Tuần',
      subtitle: 'Tăng dần từ Z1–Z2 sau nghỉ ốm/gián đoạn · Chặn sốc VO2 trong 2 tuần đầu',
      badge: '4 tuần',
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
      desc: 'Hiện đủ 7 vùng công suất Watt + Sweet Spot, nhịp tim và W/kg.',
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
      desc: 'Mặc định chủ yếu Indoor (1 buổi Outdoor cuối tuần), chạm chọn ngày ngoài trời tuỳ ý.',
    },
  },
  indoorApps: {
    MyWhoosh: 'MyWhoosh',
    Zwift: 'Zwift',
    Rouvy: 'Rouvy',
    TrainerRoad: 'TrainerRoad',
    BikeComputer: 'Đồng hồ đạp xe / Tự chỉnh lực',
  },
  planSources: {
    wattflow: {
      title: 'Giáo án tự động WattFlow',
      desc: 'Tự xếp khối bài tuần theo mục tiêu và thiết bị của bạn.',
    },
    mywhoosh_sync: {
      title: 'Đồng bộ lịch tập từ MyWhoosh',
      desc: 'Kéo lịch từ Intervals.icu hoặc nhập tệp .JSON / .ZWO / .ERG từ MyWhoosh.',
    },
  },
  baselineVolumes: {
    low: {
      title: '< 3 giờ / tuần',
      desc: 'Mới bắt đầu hoặc mới quay lại đạp.',
    },
    moderate: {
      title: '3–6 giờ / tuần',
      desc: 'Đang duy trì đạp đều hàng tuần.',
    },
    high: {
      title: '> 6 giờ / tuần',
      desc: 'Đã quen khối lượng cao và bài dài.',
    },
  },
  deloadCadences: {
    '3:1': '3:1 · Chuẩn (xả mỗi tuần 4)',
    '2:1': '2:1 · Hồi phục / Masters 40+ (xả mỗi tuần 3)',
  },
  tidModels: {
    auto: {
      title: 'Tự động theo quỹ giờ (Auto)',
      desc: 'Sweet Spot nếu rảnh <4,5h/tuần; Polarized nếu tập >=5 buổi từ 7h/tuần; Pyramidal ở mức vừa.',
    },
    polarized: {
      title: 'Phân cực 80/20 (Polarized)',
      desc: '80% Z1–Z2 thật nhẹ và 20% Z4–Z5 sắc nét; loại bỏ hoàn toàn Tempo vùng xám.',
    },
    pyramidal: {
      title: 'Kim tự tháp (Pyramidal)',
      desc: 'Nền Z2 vững kèm Tempo/Sweet Spot tăng dần và đỉnh Threshold/VO2max.',
    },
    sweet_spot: {
      title: 'Ngọt Ngưỡng (Sweet Spot Base)',
      desc: 'Tập trung 88–94% FTP tối đa hoá hiệu quả khi ít thời gian, giữ Z2 ở ngày phụ.',
    },
  },
  neatLevels: {
    sedentary: 'Ngồi nhiều (văn phòng)',
    moderate: 'Đi lại vừa phải',
    active: 'Vận động nhiều ngoài xe',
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
    homeLink: 'Giới thiệu',
    privacyLink: 'Chính sách bảo mật',
    termsLink: 'Điều khoản sử dụng',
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
    weekdayCapLabel: 'Thời lượng ngày thường',
    weekendCapLabel: 'Thời lượng cuối tuần',
    baselineVolumeLabel: 'Tải đạp hiện tại (4 tuần qua)',
    rideModeLabel: 'Hình thức tập',
    clusterLabel: 'Nhắc tháo lắp bánh sau khi đổi Indoor / Outdoor',
    clusterHint: 'Tự báo ngày tháo xe khỏi Smart Trainer và lắp lại khi bạn dùng chung 1 xe.',
    indoorAppLabel: 'Ứng dụng tập Indoor',
    planSourceLabel: 'Nguồn giáo án ưu tiên',
    sensorTierLabel: 'Cảm biến đang có',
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
    lthrTestBadge: 'Ngày Đo LTHR',
    rpeTestBadge: 'Ngày Test Nhịp thở',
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
      upNextLabel: 'Kế tiếp',
      blockTargetLabel: 'Nhịp hiện tại',
      blockRemainingLabel: 'Còn lại',
    },
    plannedTssLabel: 'Tải dự kiến',
    progressionLabel: 'Cấp bài',
    blocksHeading: 'Cấu trúc từng pha công suất',
    ftpProtocolLabel: 'Giao thức đo FTP',
    ftpProtocolOutdoorHint: 'Buổi ngoài trời tự dùng 20p Coggan để đảm bảo an toàn giao thông.',
    ftpProtocolCapWarning: 'Bài test dài {dur}p (vượt trần {cap}p hôm nay): chọn Ramp Test hoặc dời sang cuối tuần bằng Đổi ngày.',
    exportZwoBtn: 'Tải .ZWO (Zwift / MyWhoosh)',
    exportErgBtn: 'Tải .ERG (Trainer / Đồng hồ)',
    exportFitBtn: 'Tải .FIT (Garmin / Wahoo / Magene)',
    readinessRedTitle: 'Cảnh báo tải cao: Nên hạ sang Z2 hoặc nghỉ',
    readinessYellowTitle: 'Cơ thể đang mỏi nhẹ: Giữ chặt vùng dễ',
    readinessSwitchZ2Btn: 'Đổi sang bài 30p gọn',
    readinessSwapBtn: 'Dời sang ngày nghỉ',
    syncedFromMyWhooshBadge: 'Đồng bộ từ MyWhoosh',
    libraryBadge: 'Thư viện WattFlow',
    revertImportedBtn: 'Khôi phục bài WattFlow',
    revertLibraryBtn: 'Khôi phục bài mặc định',
    pickFromLibraryBtn: 'Đổi bài từ Thư viện',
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
    powerIndoorLabel: 'Công suất (Indoor)',
    hrLabel: 'Nhịp tim (HR)',
    rpeLabel: 'Cảm giác RPE',
    noFtpHint: 'Chưa có FTP: tập theo nhịp tim và cảm giác bên dưới.',
    enterFtpLink: 'Nhập FTP sau bài test',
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
    climateLabel: 'Nhiệt độ & Môi trường',
    climateOptions: {
      cool: 'Mát (<26°C)',
      warm_humid: 'Ấm ẩm (-3%)',
      indoor_warm: 'Indoor kín (-5%)',
      hot_humid: 'Nóng ẩm (-8%)',
    },
    heatDeratingBadge: 'Giảm {pct}% do nhiệt: {base} W → {eff} W',
    dailyFuelHeading: 'Nạp năng lượng hôm nay',
    dailyFuelTierLabels: {
      rest: 'Ngày nghỉ',
      easy_z2: 'Z2 Nhẹ',
      key_intensity: 'Bài nặng',
      long_ride: 'Đường dài',
    },
    dailyFuelCarbsLabel: 'Tinh bột',
    dailyFuelProteinLabel: 'Đạm',
    dailyFuelFatLabel: 'Béo',
    dailyFuelProtectedNote: 'Giữ cao tinh bột cho buổi nặng hoặc đường dài để không hụt lực.',
    dailyFuelRedsNote: 'Sàn an toàn chống RED-S (≥ 30 kcal/kg khối nạc) đã tự giữ calo để bảo vệ hồi phục và nội tiết.',
    dailyFuelEaCautionNote: 'Vùng giảm cân thận trọng (EA ~{ea} kcal/kg nạc): ngủ đủ giấc và không bỏ tinh bột quanh buổi tập.',
    dailyFuelRideBurn: 'Đạp ~{kcal} kcal',
    dailyFuelRestTag: 'Nghỉ đạp',
    onBikeFuelHeading: 'Nạp trên yên & Bù nước',
    onBikeCarbsLabel: 'Tinh bột',
    onBikeFluidLabel: 'Nước uống',
    onBikeSodiumLabel: 'Muối Na',
    onBikeBottlesSuffix: '{n} bình 500ml',
    onBikeDualSourceNote: 'Trên 60 g/h: phối hợp glucose:fructose tỉ lệ 1:0,8 để bụng hấp thu êm.',
    onBikeWaterOnlyNote: 'Buổi nhẹ dưới 55 phút: chỉ cần nước lọc hoặc chút điện giải.',
    offBikeHeading: 'Ngoài yên xe hôm nay',
    offBikeStrengthTag: 'Rønnestad Sức mạnh',
    offBikeMobilityTag: 'Giãn cơ Phục hồi',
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
      structure: '10p khởi động tăng dần + Đạp tăng từng nấc 1 phút tới khi guồng tụt dưới 65 rpm (75% công suất phút cao nhất = FTP)',
      fuelReminder: 'Ăn nhẹ 1 quả chuối trước 25 phút và mang đủ nước.',
      rpeText: 'Bắt đầu rất nhẹ, nặng dần mỗi phút tới khi không giữ nổi guồng chân (RPE 9-10).',
      coachTip: 'Khởi động kỹ 10 phút. Dừng khi guồng tụt dưới 65 rpm, rồi nhập FTP vào tab Vùng tập.',
    },
    outdoor_ftp_test: {
      title: 'Test FTP 20 phút (Coggan)',
      gearing: 'Líp vừa, giữ đều chân trên đường thoáng hoặc trainer',
      structure: '10p khởi động + 5p xả kỵ khí (105-112%) + 5p thả nhẹ + 20p đạp hết sức đều (95% công suất TB = FTP) + 10p thả lỏng',
      fuelReminder: 'Ăn nhẹ 1 quả chuối trước 25 phút và mang 2 bình nước điện giải.',
      rpeText: 'Duy trì nhịp căng hết mức giữ đều trọn 20 phút (RPE 9/10), không bứt sớm 3 phút đầu.',
      coachTip: 'Lưu công suất trung bình 20 phút trên đồng hồ, nhân 0,95 rồi nhập vào tab Vùng tập.',
    },
    kolie_moore_ftp_test: {
      title: 'Test FTP Kolie Moore (Baseline)',
      gearing: 'Chế độ slope/resistance hoặc đường bằng dài, giữ 85-92 rpm',
      structure: '10p khởi động + 10p ổn định 90-95% + 15p giữ 100% + 10p đẩy tới cạn lực + 8p thả lỏng (TB 35-45p = FTP)',
      fuelReminder: 'Nạp 25-35g carb dễ tiêu trước 30 phút và mang đủ nước điện giải.',
      rpeText: 'Vào bài êm ở ngưỡng (RPE 6-7), giữ nhịp thở đều suốt 15 phút giữa và nhích dần 10 phút cuối tới cạn lực (RPE 9-10).',
      coachTip: 'Giảm sai số do sức kỵ khí và đo luôn thời gian giữ lực thực tế tại ngưỡng (TTE).',
    },
    lthr_field_test: {
      title: 'Test LTHR 30 phút (Ngưỡng tim)',
      gearing: 'Đĩa nhỏ, líp vừa (nhấn Lap ở phút 10)',
      structure: '15p khởi động nhẹ + 30p đạp hết sức đều chân trên đường thoáng (nhấn Lap ở phút 10, lấy HR TB 20p cuối)',
      fuelReminder: 'Uống đủ nước và ăn nhẹ 1 quả chuối trước 25 phút.',
      rpeText: 'Giữ nhịp cao đều suốt 30 phút (RPE 8-9/10), không bứt quá sớm trong 5 phút đầu.',
      coachTip: 'Nhập nhịp tim trung bình 20 phút cuối vào mục LTHR ở tab Vùng tập.',
    },
    talk_test_benchmark: {
      title: 'Talk Test (Đo ngưỡng theo nhịp thở)',
      gearing: 'Đĩa nhỏ, tăng nhẹ mỗi 4 phút',
      structure: '10p khởi động + tăng dần tốc độ mỗi 4 phút cho tới khi không nói tròn câu + 10p thả lỏng',
      fuelReminder: 'Mang 1 bình nước và ăn nhẹ trước 20 phút.',
      rpeText: 'Đánh dấu mức lực lúc bắt đầu hụt hơi (RPE 6-7/10) làm trần Z2 và mức chỉ nói từng từ (RPE 8-9/10) làm ngưỡng.',
      coachTip: 'Dùng mốc nhịp thở này để giữ các buổi Z2 đúng vùng hiếu khí và đốt mỡ đều mà không quá tải.',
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
    outdoor_sweet_spot: {
      title: 'Ngoài trời: Sweet Spot Intervals',
      structure: '15p khởi động + 3×10p giữ lực Sweet Spot (88-93% FTP, nghỉ 3p) + 10p thả lỏng',
      fuelReminder: 'Ăn 1 quả chuối hoặc lát bánh mì trước 20 phút; mang đủ 2 bình nước.',
      rpeText: 'Nặng vừa nhưng đều chân (RPE 7/10): thở sâu thành nhịp, nói từng cụm 3-4 từ.',
      coachTip: 'Chọn đoạn đường thoáng ít đèn đỏ để giữ lực liên tục mỗi tổ 10 phút.',
    },
    outdoor_threshold: {
      title: 'Ngoài trời: Threshold Intervals (Z4)',
      structure: '15p khởi động + 3×8p vùng Ngưỡng Z4 (95-105% FTP, nghỉ 4p) + 10p thả lỏng',
      fuelReminder: 'Nạp nhẹ 20-30g tinh bột trước 25 phút và mang nước điện giải.',
      rpeText: 'Căng đều (RPE 8/10): chân mỏi rõ cuối mỗi hiệp nhưng giữ được guồng.',
      coachTip: 'Đừng dồn lực ngay phút đầu; chia đều sức để tổ thứ 3 giữ cùng công suất.',
    },
    outdoor_vo2max: {
      title: 'Ngoài trời: VO2 Max Intervals (Z5)',
      structure: '15p khởi động + 5×3p gắt vùng Z5 (108-115% FTP, nghỉ 3p quay nhẹ) + 10p thả lỏng',
      fuelReminder: 'Ăn nhẹ trước 25 phút để giữ đường huyết ổn định cho các tổ nặng.',
      rpeText: 'Rất nặng trong 3 phút (RPE 9/10), thở dốc mạnh và thả lỏng hoàn toàn giữa hiệp.',
      coachTip: 'Tập trên đoạn dốc thoai thoải hoặc đường vắng an toàn, ưu tiên quan sát giao thông.',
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
    outdoor_recovery: {
      title: 'Ngoài trời: Phục hồi nhẹ (Z1–Z2)',
      structure: '10p khởi động nhẹ + quay dẻo thư giãn Z1–Z2 + 5p thả lỏng',
      fuelReminder: 'Mang 1 bình nước và ăn nhẹ nếu cần trước khi lăn bánh.',
      rpeText: 'Rất nhẹ chân (RPE 3-4/10), thở mũi thoải mái và kết thúc vẫn còn dư sức.',
      coachTip: 'Giữ guồng chân dẻo trên 85 rpm để thả lỏng cơ mà không tạo thêm mệt mỏi.',
    },
    outdoor_endurance: {
      title: 'Ngoài trời: Đạp nền Z2 Đều chân',
      structure: '10p khởi động chậm + giữ trọn vùng hiếu khí Z2 + 5p thả lỏng',
      fuelReminder: 'Mang 1–2 bình nước và ăn nhẹ trước khi ra đường 20 phút.',
      rpeText: 'Đều sức vừa phải (RPE 4-5/10): nói chuyện trọn câu tự nhiên suốt buổi.',
      coachTip: 'Giữ công suất hoặc nhịp tim gọn trong Z2, không bứt tốc theo nhóm khác.',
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
      title: 'Gran Fondo Endurance (50–160 km)',
      structure: '20p khởi động Z1-Z2 + giữ Z2 bền có chèn 2 đoạn Tempo nhẹ + 10p thả lỏng',
      fuelReminder: 'Ăn sáng đủ tinh bột trước 40p; bổ sung 60–90g carb/giờ cùng nước điện giải.',
      rpeText: 'Bền bỉ đường dài (RPE 5-6/10): phân phối sức đều để 20 km cuối không bị tụt lực.',
      coachTip: 'Uống từng ngụm nước nhỏ mỗi 15 phút để giữ nhịp tim không bị trôi lên cao.',
    },
    climbing_torque: {
      title: 'Leo Dốc Mô-men (55–65 rpm)',
      gearing: 'Đĩa lớn líp vừa (ERG hoặc dốc giả lập nặng)',
      rpeText: 'Đạp guồng chậm 55–65 rpm giữ chặt Sweet Spot (RPE 7/10), thân trên thả lỏng tuyệt đối.',
      coachTip: 'Giữ hông yên trên yên, kéo tròn cả chu kỳ đạp để tăng lực bẩy cơ đùi mà không hại gối.',
    },
    outdoor_climbing_torque: {
      title: 'Ngoài trời: Leo Đèo Guồng Chậm (55–65 rpm)',
      structure: '10p khởi động + các tổ leo dốc 6–9p ở 86–94% FTP (55–65 rpm), thả nhẹ 4p quay 90 rpm + 8p thả lỏng',
      fuelReminder: 'Ăn nhẹ 1 quả chuối trước 25p và mang 2 bình nước điện giải.',
      rpeText: 'Căng cơ đều trong guồng nặng (RPE 7/10); ngừng lực ngay nếu thấy nhói đầu gối.',
      coachTip: 'Chọn dốc đều 4–7% hoặc đoạn ngược gió thoáng, luôn giữ lưng thẳng và vai mềm.',
    },
    group_ride_surge: {
      title: 'Tốp Nhanh: Bứt Tốc Z6 + Bám Nhịp SS',
      gearing: 'ERG bật nhanh hoặc Free Ride chuyển số tức thì',
      rpeText: 'Rút gắt 30 giây (RPE 9) rồi giữ đều 90 giây Sweet Spot không ngắt nhịp (RPE 7).',
      coachTip: 'Hít thở sâu ngay trong 90 giây giữ tốc để quen nhịp đổi tốc độ liên tục của tốp.',
    },
    outdoor_group_surge: {
      title: 'Ngoài trời: Bứt Tốc Z6 + Bám Tốp',
      structure: '10p khởi động + 2–3 tổ (4×[30s bứt tốc Z6 + 90s bám Sweet Spot]), nghỉ 5p Z2 giữa tổ + 8p thả lỏng',
      fuelReminder: 'Nạp 25–30g tinh bột dễ tiêu trước 20p và mang đủ nước mát.',
      rpeText: 'Sốc tốc 30 giây rồi hạ ngay vào ngưỡng ổn định để không rớt tốp sau cua.',
      coachTip: 'Quan sát giao thông trước khi tăng tốc 30 giây và thả guồng mượt khi kết thúc tổ.',
    },
    recovery_sun: {
      title: 'Phục hồi nhẹ trên Trainer',
      gearing: 'Đĩa nhỏ, líp lớn/giữa (ERG mode rất nhẹ)',
      rpeText: 'Rất nhẹ (RPE 2-3/10): quay dẻo thư giãn lưu thông máu, không thở dốc.',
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
    subTabs: {
      schedule: 'Lộ trình',
      library: 'Thư viện bài tập',
    },
    libraryTag: 'Thư viện',
    seasonLabel: 'Chu kỳ đang theo dõi',
    newCycleBtn: '+ Tạo chu kỳ mới',
    exportIcsBtn: 'Xuất tệp lịch (.ics)',
    pushIntervalsBtn: 'Đẩy 14 ngày lên Intervals.icu',
    pushIntervalsBusy: 'Đang đẩy bài lên Intervals.icu...',
    pushIntervalsSuccess: 'Đã đẩy {n} buổi tới lên Intervals.icu (MyWhoosh / Zwift / Garmin / Wahoo).',
    pushIntervalsError: 'Không đẩy được lịch lên Intervals.icu. Hãy kiểm tra lại kết nối.',
    myWhooshSyncBanner: 'Đang dùng chế độ đồng bộ lịch tập từ MyWhoosh ({n} buổi đã gắn vào chu kỳ).',
    pullIntervalsBtn: 'Kéo lịch từ MyWhoosh / Intervals',
    pullIntervalsBusy: 'Đang kéo lịch tập...',
    pullIntervalsSuccess: 'Đã đồng bộ {n} buổi tập từ lịch Intervals.icu.',
    pullIntervalsEmpty: 'Không có bài mới trong khoảng 7 ngày trước tới 35 ngày tới.',
    pullIntervalsError: 'Chưa kéo được lịch từ Intervals.icu. Kiểm tra kết nối ở Cài đặt.',
    importMyWhooshBtn: 'Nhập tệp MyWhoosh (.json/.zwo)',
    importMyWhooshSuccess: 'Đã gắn {n} bài tập từ tệp vào lịch.',
    importMyWhooshError: 'Tệp không đúng định dạng .json, .zwo, .erg hoặc .mrc.',
    syncedMyWhooshTag: 'MyWhoosh',
    overallProgress: 'Tiến độ chu kỳ',
    ridesCompleted: 'buổi đã tập',
    jumpToCurrent: 'Tới tuần hiện tại',
    weekPrefix: 'Tuần',
    targetWeightLabel: 'Mục tiêu',
    deloadTag: 'Xả tải',
    ftpTag: 'Đo FTP',
    lthrTag: 'Đo LTHR',
    rpeTag: 'Test nhịp thở',
    currentWeekTag: 'Hiện tại',
    swappedTag: 'Đã đổi',
    strengthTag: '+ Tạ Rønnestad',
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
    seasonMetaEndurance: '{start} – {end} · Tập trung Sức bền & Thể lực',
    seasonMetaRepeating: 'Từ {start} · Lặp 4 tuần · Giữ {weight} kg',
    weeklyTssShort: 'TSS',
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
      week1: 'Tuần 1 · Test FTP',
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
    indoorFtpLabel: 'Indoor FTP (tuỳ chọn)',
    indoorFtpPlaceholder: 'Mặc định theo FTP chính',
    ftpProtocolLabel: 'Giao thức đo FTP ưu tiên',
    ftpProtocols: {
      ramp: {
        label: 'Ramp Test',
        duration: '30p',
        formula: '75% phút cuối',
        hint: 'Trong nhà (ERG): lấy 75% công suất phút cao nhất hoàn chỉnh. Phù hợp người mới; ngày test ngoài trời tự dùng 20p Coggan.',
      },
      coggan_20m: {
        label: '20p Coggan',
        duration: '50p',
        formula: '95% × 20p TT',
        hint: 'Trong nhà hoặc đường trường: 5p xả kỵ khí trước 20p hết sức đều, lấy 95% công suất trung bình làm FTP.',
      },
      kolie_moore: {
        label: 'Kolie Moore',
        duration: '53p',
        formula: 'TB 35-45p TTE',
        hint: 'Nền từ 8 tuần hoặc mạnh nước rút: đạp ổn định 90-100% rồi đẩy tới cạn lực, lấy TB 35-45p làm FTP và đo TTE thực.',
      },
    },
    previewOutdoor: 'Outdoor',
    previewIndoor: 'Indoor',
    powerZonesTitle: '7 Vùng Công Suất + Sweet Spot',
    powerZonesSub: 'Tính tự động theo FTP và khớp với mục bài tập trong {app}.',
    spectrumTitle: 'Phổ phân bổ vùng tập',
    enterFtpPrompt: 'Nhập FTP ở trên để hiện dải Watt chính xác từng vùng.',
    hrZonesTitle: '5 Vùng Nhịp Tim (HR)',
    hrZonesSub: 'Dùng để kiểm soát cường độ trên đồng hồ hoặc dây đo nhịp tim.',
    maxHrInlineLabel: 'Max HR (bpm)',
    lthrLabel: 'LTHR (bpm)',
    restingHrLabel: 'HR nghỉ (bpm)',
    hrOptionalPlaceholder: 'Tuỳ chọn',
    hrMethodLabels: {
      lthr: '%LTHR (Coggan)',
      hrr: '%HRR (Karvonen)',
      hrmax: '%HRmax (mặc định)',
    },
    hrFallbackHint: 'Nhập LTHR (test 30 phút) hoặc HR nghỉ để chia vùng Z2 và Z4 chuẩn hơn %HRmax.',
    nutritionTitle: 'Dinh dưỡng & Calo theo Chu kỳ',
    nutritionSubCut: 'Mifflin-St Jeor theo giới tính, NEAT và khối lượng đạp thực tế mỗi tuần.',
    nutritionSubMaint: 'Chu kỳ Duy trì: mục tiêu nạp bằng đúng TDEE để giữ cân và phong độ.',
    nutritionSubPerf: 'Chu kỳ Nâng FTP & Đường dài: cộng nhẹ +150 kcal giúp hồi phục glycogen tốt.',
    nutritionSubEndurance: 'Chu kỳ Xây Sức bền 12 tuần: nạp đủ bằng TDEE để tối ưu hồi phục và sức dẻo.',
    bmrLabel: 'BMR (Chuyển hoá cơ bản)',
    tdeeLabel: 'TDEE (ước tính tuần)',
    tdeeBreakdown: 'Nền {neat} + Đạp ~{ride} kcal',
    tdeeMeasuredBadge: 'Theo kJ thực tế {days} ngày gần đây',
    targetCalLabel: 'Calo mục tiêu mỗi ngày',
    proteinLabel: 'Mục tiêu Đạm (Protein)',
    kcalPerDay: 'kcal/ngày',
    deficitNoteCutDynamic: 'Thâm hụt {kcal} kcal/ngày hướng tới tốc độ giảm mỡ an toàn mà vẫn đủ sức đạp.',
    aggressiveCutNote: 'Mục tiêu giảm {pct}%/tuần hơi gấp. Đã tự giới hạn thâm hụt an toàn để giữ cơ và hồi phục.',
    deficitNoteMaint: 'Cân bằng 0 kcal thâm hụt giúp duy trì sức mạnh ổn định quanh năm.',
    deficitNotePerf: 'Thặng dư nhẹ +150 kcal nuôi cơ bắp cho các buổi Threshold và Gran Fondo.',
    deficitNoteEndurance: 'Ăn đủ TDEE và bù tinh bột trong buổi dài giúp nâng ngưỡng sức bền ổn định.',
    proteinNote: 'Đạt đủ lượng đạm mỗi ngày để bảo vệ khối cơ khi tập cường độ cao.',
    heatDeratingNote: 'Đang giảm {pct}% công suất vùng tập do nhiệt: {base} W → {eff} W.',
    periodizedTiersTitle: 'Chia calo & tinh bột theo loại ngày',
    periodizedTiersSub: 'Giảm sâu vào ngày nghỉ hoặc Z2 nhẹ, giữ cao tinh bột ở buổi nặng và đường dài.',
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
      Z6: {
        name: 'Z6 · Công suất Kỵ khí',
        benefit: 'Tăng dự trữ năng lượng bứt tốc 30 giây đến 2 phút qua dốc ngắn.',
      },
      Z7: {
        name: 'Z7 · Thần kinh cơ (Sprint)',
        benefit: 'Phát lực tối đa 5-15 giây khi rút đích hoặc xuất phát.',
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
    stravaPopupNote: 'Đồng bộ 7 ngày gần nhất (Ride, VirtualRide, GravelRide) và tự loại công suất ước tính thiếu Power Meter.',
    stravaConnectError: 'Chưa thể nối Strava lúc này. Kiểm tra kết nối và thử lại.',
    stravaNotConfigured: 'Kết nối Strava trực tiếp đang tạm đóng. Bạn vẫn đồng bộ được qua tệp .FIT hoặc Intervals.icu.',
    stravaSyncError: 'Chưa kéo được buổi đạp từ Strava. Thử lại sau vài giây.',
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
    settingsTitle: 'Lịch tập & Hồi phục',
    accountTitle: 'Tài khoản & Đồng bộ',
    signedInAs: 'Đang đăng nhập',
    guestModeLabel: 'Lưu trên máy',
    iosHomeScreenTip:
      'Mở từ Màn hình chính iPhone chạy phiên riêng với Safari: đăng nhập lại một lần trong biểu tượng đó để tải toàn bộ dữ liệu đã lưu.',
    genderLabel: 'Giới tính',
    birthYearLabel: 'Năm sinh',
    heightLabel: 'Chiều cao (cm)',
    rideModeLabel: 'Hình thức tập',
    clusterHybridLabel: 'Nhắc tháo lắp bánh sau (chung 1 xe)',
    hybridOutdoorDaysLabel: 'Ngày đạp ngoài trời (Outdoor)',
    hybridSplitSummary: '{in} Indoor · {out} Outdoor ({pct}% trong nhà)',
    hybridPresetMostlyIndoor: 'Chủ yếu Indoor (1 buổi ngoài)',
    hybridPresetBalanced: 'Cân bằng (2 buổi ngoài)',
    hybridDayInShort: 'In',
    hybridDayOutShort: 'Out',
    hybridOutdoorDaysHint:
      'Chạm từng ngày để đổi Indoor hoặc Outdoor. Khi có 0 hoặc 1 buổi ngoài trời, buổi Indoor giữa tuần tự nâng lên bài chất lượng thứ 2.',
    indoorAppLabel: 'App Indoor',
    planSourceLabel: 'Nguồn giáo án',
    sensorTierLabel: 'Cảm biến',
    weeklyDaysLabel: 'Các ngày đạp trong tuần',
    weekdayCapLabel: 'Rảnh ngày thường (phút)',
    weekendCapLabel: 'Rảnh cuối tuần (phút)',
    baselineVolumeLabel: 'Tải nền hiện tại',
    deloadCadenceLabel: 'Nhịp xả tải',
    tidModelLabel: 'Mô hình Phân bổ Cường độ (TID)',
    tidModelHint: 'Định hình cách xếp bài Z2, Tempo, Sweet Spot và VO2max xuyên suốt chu kỳ.',
    reversePeriodizationLabel: 'Phân kỳ Ngược mùa mưa (Tập máy trước → Bền sau)',
    reversePeriodizationHint: 'Ưu tiên bài cường độ ngắn trên trainer ở nửa đầu mùa mưa, bung đường dài ngoài trời ở nửa sau.',
    includeStrengthLabel: 'Ghép Sức mạnh Nặng Rønnestad (25p)',
    includeStrengthHint: 'Xếp 2×/tuần ở Nền và 1×/tuần ở Duy trì, luôn tránh xa ngày nặng và đường dài.',
    mastersHint: 'Từ 40 tuổi trở lên nên ưu tiên nhịp xả tải 2:1 để cơ bắp hồi phục đủ giữa các khối nặng.',
    nutritionProfileTitle: 'Dinh dưỡng & Chỉ số cơ thể',
    nutritionProfileNote: 'Dùng cho ước tính BMR/Calo ở tab Vùng tập và gợi ý hồi phục theo tuổi.',
    neatLevelLabel: 'Vận động ngoài xe (NEAT)',
    zonesLinkHint: 'Mốc FTP, Indoor FTP, LTHR, HR nghỉ và Max HR được cấu hình tập trung tại tab Vùng tập.',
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
    diagTitle: 'Chẩn đoán: Bạn đang thiếu gì & Cần gì?',
    diagConfidence: {
      none: 'Chưa có dữ liệu chạy thực tế',
      early: 'Dữ liệu mới (< 14 ngày)',
      building: 'Đang tích luỹ (14–27 ngày)',
      high: 'Đủ chuẩn phân tích (≥ 28 ngày)',
    },
    diagReadinessLabels: {
      green: 'Sẵn sàng tốt',
      yellow: 'Hơi mỏi · Cần lưu ý',
      red: 'Quá tải · Hạ nhịp ngay',
    },
    diagActionImport: 'Nhập file .FIT / .TCX',
    diagActionToday: 'Xem bài Hôm nay',
    diagActionZones: 'Kiểm tra Vùng tập',
    pmcTitle: 'Phong độ, Mệt mỏi & Độ tươi (42 ngày)',
    pmcSub: 'CTL (nền thể lực 42 ngày), ATL (mệt 7 ngày) và TSB (độ tươi sẵn sàng tập).',
    pmcCtlLabel: 'Thể lực (CTL)',
    pmcAtlLabel: 'Mệt mỏi (ATL)',
    pmcTsbLabel: 'Độ tươi (TSB)',
    pmcRampLabel: 'Tốc độ tăng tuần',
    tidTitle: 'Phân bố Cường độ 3 Vùng (28 ngày)',
    tidSub: 'Cân bằng 80% nhẹ dưới LT1 và 20% bài chất lượng giúp tăng nền bền dẻo dai.',
    tidZ1Label: 'Dễ (Z1–Z2)',
    tidZ2Label: 'Vùng xám (Tempo–Z4)',
    tidZ3Label: 'Gắt (Z5+)',
    tidGreyWarning: 'Cảnh báo bẫy Vùng Xám: đang đạp hơi gắt ở các buổi đáng lẽ phải nhẹ.',
    tidHealthy: 'Tỷ lệ phân bố nhẹ và nặng đang giữ đúng quỹ đạo.',
    tidSweetSpotAligned: 'Khớp mục tiêu Sweet Spot Base (được phép tích luỹ Tempo/SS cao hơn khi ít giờ).',
    deload21Title: 'Gợi ý chuyển sang nhịp xả tải 2:1',
    deload21AcceptBtn: 'Chuyển ngay sang 2:1',
    deload21DismissBtn: 'Để sau (28 ngày)',
    durabilityTitle: 'Độ bền Hiếu khí (EF & Pw:HR)',
    durabilitySub: 'Đo độ giữ nhịp tim trên buổi đạp Z2 đều từ 60 phút trở lên.',
    durabilityPwHrLabel: 'Độ trôi Pw:HR TB',
    durabilityEfLabel: 'Hiệu suất EF gần nhất',
    durabilityHeatNote: 'Ở trời nóng ẩm (>28°C) hoặc phòng indoor ít gió, hãy kiểm tra quạt và nước trước khi kết luận yếu nền.',
    durabilityNoData: 'Chưa có buổi Z2 đều ≥ 60 phút có đủ cả Watt và HR để đo độ trôi Pw:HR.',
    profileTitle: 'Hồ sơ Công suất 4 Điểm (90 ngày)',
    profileSub: 'Đỉnh thực tế từ Power Meter (5 giây, 1 phút, 5 phút, 20 phút) để tìm điểm nghẽn thể lực.',
    profilePhenotypes: {
      puncheur_sprinter: 'Puncheur / Bứt tốc (Trần VO2 tốt, cần tăng sức bền ngưỡng)',
      all_rounder: 'Cân bằng Toàn diện (All-Rounder)',
      diesel_tt: 'Bền bỉ Đường trường / TT (Ngưỡng cao, cần mở trần VO2max)',
      unknown: 'Cần thêm nỗ lực 5p & 20p có Power Meter',
    },
    profileLabels: {
      s5: '5 giây (Sprint)',
      m1: '1 phút (Kỵ khí)',
      m5: '5 phút (VO2max)',
      m20: '20 phút (Ngưỡng)',
    },
    fitImportTitle: 'Nhập file buổi đạp (.FIT / .TCX / .GPX)',
    fitImportSub: 'Đọc trực tiếp chuỗi 1 giây từ Power Meter, nhịp tim và guồng chân ngay trên máy, tự gộp trùng đa app.',
    fitImportBtn: 'Chọn file .FIT / .TCX / .GPX',
    fitImportBusy: 'Đang phân tích dữ liệu...',
    fitImportReceipt: 'Đã nhập {added} buổi mới (nâng cấp {replaced} buổi, bỏ qua {skipped} file trùng).',
    fitImportError: 'Không đọc được một hoặc nhiều file. Hãy kiểm tra đúng định dạng .fit, .tcx hoặc .gpx.',
    fitGuideMagene: 'Magene C606: mở app OnelapFit → Tôi → Hoạt động → chọn buổi → Chia sẻ tệp FIT rồi chọn lưu hoặc mở trực tiếp tại đây.',
    fitGuidePlatforms: 'Garmin, Wahoo, MyWhoosh, Zwift: xuất file .FIT/.TCX và chọn nhiều file cùng lúc.',
    ridesLedgerTitle: 'Các buổi đã nhập ({n})',
    ridesLedgerEmpty: 'Chưa có file buổi đạp nào. Nhập file .FIT để mở khoá phân tích CTL, Pw:HR và Hồ sơ công suất.',
    rideSourceLabels: {
      fit_file: 'File .FIT',
      tcx_file: 'File .TCX',
      gpx_file: 'File .GPX',
      intervals: 'Intervals.icu',
      wahoo: 'Wahoo Cloud',
      garmin: 'Garmin Connect',
      strava: 'Strava (7d)',
      manual: 'Ghi tay',
    },
    wellnessTitle: 'Hồi phục hằng ngày (HRV & Giấc ngủ)',
    wellnessHrvLabel: 'HRV',
    wellnessRhrLabel: 'HR nghỉ',
    wellnessSleepLabel: 'Giấc ngủ',
    wellnessBaselineUnit: 'nền 28d',
    intervalsTitle: 'Intervals.icu Hai Chiều',
    intervalsSub:
      'Đẩy thẳng giáo án sang MyWhoosh, Zwift, Garmin, Wahoo và kéo bài tập không qua Strava kèm HRV, HR nghỉ, giấc ngủ.',
    intervalsConnectedStatus: 'Đã nối Intervals.icu',
    intervalsDisconnectedStatus: 'Chưa kết nối',
    intervalsTokenLabel: 'Mã kết nối cá nhân',
    intervalsTokenPlaceholder: 'Dán mã cá nhân từ Intervals.icu',
    intervalsAthleteIdLabel: 'Athlete ID (mặc định 0)',
    intervalsHelper:
      'Mở Intervals.icu → Settings → Developer Settings để sao chép mã cá nhân rồi dán vào đây.',
    intervalsConnectBtn: 'Kết nối Intervals.icu',
    intervalsOAuthBtn: 'Nối nhanh qua Intervals.icu',
    intervalsSyncBtn: 'Kéo buổi đạp & HRV',
    intervalsPushBtn: 'Đẩy 14 ngày tới lên lịch',
    intervalsDisconnectBtn: 'Ngắt kết nối',
    intervalsBusy: 'Đang đồng bộ Intervals.icu...',
    intervalsGuestNotice: 'Đăng nhập tài khoản WattFlow để lưu kết nối Intervals.icu an toàn.',
    intervalsSyncReceipt: 'Đã kéo {acts} buổi đạp và {well} ngày HRV/giấc ngủ từ Intervals.icu.',
    intervalsPushReceipt: 'Đã đẩy {n} buổi tới lên lịch Intervals.icu.',
    intervalsError: 'Intervals.icu từ chối mã hoặc Athlete ID. Hãy kiểm tra lại.',
    myWhooshSyncTitle: 'Đồng bộ lịch tập từ MyWhoosh',
    myWhooshSyncSub: 'Nạp trực tiếp lịch bài tập bạn chạy trên MyWhoosh (qua Intervals.icu hoặc tệp .JSON / .ZWO / .ERG) để WattFlow tự tính tải TSS, dinh dưỡng và độ sẵn sàng.',
    myWhooshPullIntervalsBtn: 'Kéo lịch tập từ Intervals.icu',
    myWhooshPullBusy: 'Đang kéo lịch...',
    myWhooshPullReceipt: 'Đã cập nhật {n} buổi tập từ lịch Intervals.icu.',
    myWhooshPullEmpty: 'Chưa thấy bài tập mới trên lịch Intervals.icu (7 ngày trước tới 35 ngày tới).',
    myWhooshPullError: 'Chưa kéo được lịch Intervals.icu. Hãy kiểm tra lại kết nối phía trên.',
    myWhooshImportBtn: 'Nhập tệp MyWhoosh (.JSON / .ZWO / .ERG)',
    myWhooshImportStartLabel: 'Gắn bài chưa có ngày từ',
    myWhooshImportReceipt: 'Đã nhập và gắn {n} buổi tập vào chu kỳ hiện tại.',
    myWhooshImportError: 'Không đọc được bài tập nào từ tệp đã chọn.',
    myWhooshClearImportedBtn: 'Xoá lịch đã đồng bộ',
    myWhooshSyncedCount: '{n} buổi đã đồng bộ',
    myWhooshConnectIntervalsHint: 'Kết nối Intervals.icu phía trên (đã liên kết MyWhoosh) để kéo lịch tự động, hoặc nhập trực tiếp tệp .JSON / .ZWO / .ERG bên dưới.',
    directSyncTitle: 'Garmin Connect & Wahoo Cloud Trực Tiếp',
    directSyncSub: 'Kênh đồng bộ trực tiếp không qua app trung gian.',
    garminTitle: 'Garmin Connect',
    wahooTitle: 'Wahoo Cloud (ELEMNT)',
    providerReadyViaBridge: 'Đang đồng bộ qua Intervals.icu hoặc tải tệp .FIT trực tiếp trên buổi tập',
    providerConnectedStatus: 'Đã kết nối',
    providerConnectBtn: 'Kết nối',
    providerSyncBtn: 'Đồng bộ buổi đạp',
    providerPushBtn: 'Đẩy 14 ngày tới',
    providerDisconnectBtn: 'Ngắt nối',
    providerActionDone: 'Đã đồng bộ xong dữ liệu mới nhất.',
    providerActionError: 'Chưa hoàn tất kết nối với nền tảng này. Hãy thử lại sau.',
  },
  library: {
    heading: 'Thư viện Bài tập WattFlow',
    subheading: '72 giáo án cấu trúc chuẩn sinh lý theo %FTP cá nhân. Xem trước từng pha, gắn vào lịch tập hoặc xuất trực tiếp sang MyWhoosh, Zwift, Garmin và Intervals.icu.',
    searchPlaceholder: 'Tìm bài tập, vùng (vd. Sweet Spot)',
    searchAria: 'Tìm kiếm bài tập trong thư viện',
    categoryGroupAria: 'Lọc theo nhóm bài tập',
    allCategories: 'Tất cả nhóm',
    categories: {
      recovery: 'Hồi phục',
      endurance: 'Nền Z2',
      tempo: 'Tempo Z3',
      sweet_spot: 'Sweet Spot',
      over_unders: 'Trên-Dưới',
      threshold: 'Ngưỡng Z4',
      vo2max: 'VO2max',
      climbing: 'Leo đèo',
      anaerobic_testing: 'Kỵ khí & Test',
    },
    durationLabel: 'Thời lượng',
    durationOptions: {
      all: 'Mọi thời lượng',
      short: 'Ngắn (<= 45p)',
      medium: 'Vừa (46–70p)',
      long: 'Dài (> 70p)',
    },
    difficultyLabel: 'Cấp độ',
    difficulties: {
      all: 'Tất cả cấp độ',
      beginner: 'Cơ bản',
      intermediate: 'Trung bình',
      advanced: 'Nâng cao',
    },
    resultsCount: '{n} bài tập phù hợp',
    emptyState: 'Không có bài tập khớp bộ lọc hiện tại.',
    resetFiltersBtn: 'Đặt lại bộ lọc',
    targetBanner: 'Đang chọn bài cho ngày {date}',
    clearTargetBtn: 'Bỏ chọn ngày',
    assignDateLabel: 'Gắn vào ngày tập',
    assignBtn: 'Gắn vào lịch',
    assignedSuccess: 'Đã gắn "{title}" vào ngày {date}.',
    openInTodayBtn: 'Mở ngày này ở Hôm nay',
    pushIntervalsBtn: 'Đẩy sang Intervals.icu / MyWhoosh',
    pushIntervalsBusy: 'Đang đẩy bài tập...',
    pushIntervalsSuccess: 'Đã đẩy "{title}" lên lịch Intervals.icu ({date}).',
    pushIntervalsError: 'Chưa đẩy được sang Intervals.icu. Hãy kiểm tra kết nối trong Cài đặt.',
    stepsHeading: 'Chi tiết các pha công suất',
    estimatedKjLabel: 'Ước tính ~{kj} kJ',
    expandAria: 'Mở chi tiết bài tập',
    collapseAria: 'Thu gọn chi tiết bài tập',
    coachNoteLabel: 'Ghi chú HLV',
  },
};
