# WattFlow Product Roadmap (VI | EN)

Bản đồ trực quan toàn bộ các cột mốc phát triển (`M0–M5`) của **`duypham9895/wattflow`**, đồng bộ trực tiếp với [GitHub Project #2 Roadmap](https://github.com/users/duypham9895/projects/2/views/1) ([Projects trong repo](https://github.com/duypham9895/wattflow/projects)), [GitHub Milestones](https://github.com/duypham9895/wattflow/milestones), [GitHub Issues](https://github.com/duypham9895/wattflow/issues) và [Coaching Research Backlog](./coaching-research/BACKLOG.md).

Visual roadmap across all delivery milestones (`M0–M5`) for **`duypham9895/wattflow`**, backed directly by the live [GitHub Project #2 Roadmap](https://github.com/users/duypham9895/projects/2/views/1) ([repo Projects tab](https://github.com/duypham9895/wattflow/projects)), [GitHub Milestones](https://github.com/duypham9895/wattflow/milestones), [GitHub Issues](https://github.com/duypham9895/wattflow/issues), and the [Coaching Research Backlog](./coaching-research/BACKLOG.md).

---

## 1. Timeline Trực Quan / Visual Gantt Timeline (`2026-12-06` → `2027-02-21`)

```mermaid
gantt
    title WattFlow Milestones & Delivery Roadmap (M0–M5)
    dateFormat YYYY-MM-DD
    axisFormat %b %d

    section M0 Foundation & Phase 1 (Closed)
    Shipped PWA, Design System & Phase 1 (#15) :done, m0, 2026-12-06, 2026-12-07

    section M1 Phase 2 Adaptive Load & Strava
    Supabase Profile Prefs Migration (#19)     :active, m1d, 2026-12-07, 2026-12-10
    Session/Weekly TSS, IF & Ramp Rate (#16)   :done, m1a, 2026-12-06, 2026-12-07
    Strava 42-60d CTL/ATL/TSB & kJ Burn (#17)  :m1b, 2026-12-10, 2026-12-16
    Adaptive Yellow/Red Readiness Rules (#18)  :done, m1c, 2026-12-06, 2026-12-07

    section M2 Workout Blocks & Progression
    WorkoutBlock[] & SessionTimer Cues (#20)   :done, m2a, 2026-12-06, 2026-12-07
    Sweet Spot TiZ Ladder L1-L5 (#21)          :done, m2b, 2026-12-06, 2026-12-07
    Threshold Over-Unders & VO2max (#22)       :done, m2c, 2026-12-06, 2026-12-07
    Selectable FTP Test Protocols (#23)        :m2d, 2026-12-30, 2027-01-03

    section M3 Physiology & Periodized Fueling
    Complete 7 Power Zones + Copy Fix (#24)    :done, m3a, 2026-12-06, 2026-12-07
    Periodized Daily Fueling (#25)             :m3b, 2027-01-07, 2027-01-12
    On-Bike Carbs & Heat Derating (#26)        :m3c, 2027-01-11, 2027-01-17

    section M4 Training Models & Goal Seasons
    Polarized vs Pyramidal vs SST (#27)        :m4a, 2027-01-18, 2027-01-23
    Time-Crunched & Reverse Seasons (#28)      :m4b, 2027-01-22, 2027-01-27
    Gran Fondo & Climbing W/kg Plans (#29)     :m4c, 2027-01-26, 2027-01-31
    Fast Group & Return-to-Ride Plans (#30)    :m4d, 2027-01-30, 2027-02-04
    Adaptive 2-1 Recovery Prompt (#31)         :m4e, 2027-02-03, 2027-02-07

    section M5 Strength, Mobility & Exports
    Off-Bike Strength & Mobility (#32)         :m5a, 2027-02-08, 2027-02-14
    One-Tap .zwo / .erg / .fit Export (#33)    :done, m5b, 2026-12-06, 2026-12-07

    section M6 Sync Hub & Diagnostic Coach
    Endurance 12W, .FIT & 5-Axis Coach (#38)   :done, m6a, 2026-12-06, 2026-12-07
    Apply Supabase Migration (#39)             :done, m6b, 2026-12-06, 2026-12-07
    Intervals.icu OAuth 2-Way Hub (#40)        :done, m6c, 2026-12-06, 2026-12-07
    Garmin Starter & Wahoo Cloud API (#41)     :active, m6d, 2026-12-06, 2027-02-28
```

---

## 2. Tổng hợp 6 Milestones trên GitHub / GitHub Milestones Summary

| Milestone | Mục tiêu chính / Scope | Tiến độ / Progress | Hạn mốc / Due Date | Link GitHub |
|---|---|---|---|---|
| **M0** | Core PWA, Design System, Auth Hardening & Phase 1 Plan Engine (`PR #1–#14`) | Closed (`1/1`) | `2026-12-06` | [Milestone #1](https://github.com/duypham9895/wattflow/milestone/1) |
| **M1** | **Phase 2:** Adaptive Fatigue Engine & Strava 42–60d (`TSS/CTL/TSB`, Đèn Vàng/Đỏ, migration SQL) | Open (`0/4`) | `2026-12-20` | [Milestone #2](https://github.com/duypham9895/wattflow/milestone/2) |
| **M2** | Workout Block Architecture (`WorkoutBlock[]`, `SessionTimer` cues, `D02–D05`) | Open (`0/4`) | `2027-01-03` | [Milestone #3](https://github.com/duypham9895/wattflow/milestone/3) |
| **M3** | Physiology Depth (`7` Power Zones `D01`, Periodized Fueling `D08`, Heat Derating `D09`) | Open (`0/3`) | `2027-01-17` | [Milestone #4](https://github.com/duypham9895/wattflow/milestone/4) |
| **M4** | Training Intensity Models (`Polarized`/`Pyramidal`/`SST`) & Goal Seasons (`D10–D14`) | Open (`0/5`) | `2027-02-07` | [Milestone #5](https://github.com/duypham9895/wattflow/milestone/5) |
| **M5** | Off-Bike Strength (Rønnestad `D15`) & `.zwo` / `.erg` / `.mrc` Exports (`D16`) | In Progress (`1/2`) | `2027-02-21` | [Milestone #6](https://github.com/duypham9895/wattflow/milestone/6) |
| **M6** | **Multi-App Sync Hub, `.FIT` Stream Engine & Diagnostic Coach** (Sprint 1 + Intervals.icu / Garmin / Wahoo) | Open (`1/4` active) | `2027-02-28` | [Milestone #7](https://github.com/duypham9895/wattflow/milestone/7) |

---

## 3. Danh sách toàn bộ 19 Issues theo Milestone / Issue Breakdown

| Milestone | Issue | Backlog / Pillar | Start | Target | Trạng thái / Status |
|---|---|---|---|---|---|
| M0 | [#15 Core PWA, Design System, Auth & Phase 1 Plan Engine](https://github.com/duypham9895/wattflow/issues/15) | `PR #1–#14` | `2026-12-06` | `2026-12-06` | Closed |
| M1 | [#19 Apply Supabase migration `20261206_profile_training_prefs.sql`](https://github.com/duypham9895/wattflow/issues/19) | Ops · DB | `2026-12-07` | `2026-12-10` | Open |
| M1 | [#16 Estimate session/weekly TSS & IF + Ramp Rate](https://github.com/duypham9895/wattflow/issues/16) | `D06` · P5 | `2026-12-06` | `2026-12-07` | Closed (PR #42) |
| M1 | [#17 Expand Strava sync (7d transient per Policy + .FIT/Intervals for 42-60d)](https://github.com/duypham9895/wattflow/issues/17) | Phase 2 · P5 | `2026-12-10` | `2026-12-16` | Open (Policy Adjusted) |
| M1 | [#18 Adaptive Yellow/Red readiness rules from fatigue & missed rides](https://github.com/duypham9895/wattflow/issues/18) | `D07` · P5 | `2026-12-06` | `2026-12-07` | Closed (PR #42) |
| M2 | [#20 Structured `WorkoutBlock[]`, power bar & `SessionTimer` cues](https://github.com/duypham9895/wattflow/issues/20) | `D02` · P2 | `2026-12-06` | `2026-12-07` | Closed (PR #42) |
| M2 | [#21 Sweet Spot weekly TiZ progression ladder (`L1..L5`)](https://github.com/duypham9895/wattflow/issues/21) | `D03` · P2 | `2026-12-06` | `2026-12-07` | Closed (PR #42) |
| M2 | [#22 Threshold Over-Unders & VO2max interval variety](https://github.com/duypham9895/wattflow/issues/22) | `D04` · P2 | `2026-12-06` | `2026-12-07` | Closed (PR #42) |
| M2 | [#23 Selectable FTP test protocols (Ramp vs 20m vs Empirical)](https://github.com/duypham9895/wattflow/issues/23) | `D05` · P4 | `2026-12-30` | `2027-01-03` | Open |
| M3 | [#24 Complete Coggan 7 Power Zones & fix `recovery_sun` copy](https://github.com/duypham9895/wattflow/issues/24) | `D01` · P4 | `2026-12-06` | `2026-12-07` | Closed (PR #42) |
| M3 | [#25 Periodized daily fueling (Rest / Z2 / Intensity / Long)](https://github.com/duypham9895/wattflow/issues/25) | `D08` · P6 | `2027-01-07` | `2027-01-12` | Open |
| M3 | [#26 On-bike carb/electrolyte calculator & heat/humidity derating](https://github.com/duypham9895/wattflow/issues/26) | `D09` · P6 | `2027-01-11` | `2027-01-17` | Open |
| M4 | [#27 Intensity distribution selector (Polarized / Pyramidal / SST)](https://github.com/duypham9895/wattflow/issues/27) | `D10` · P1 | `2027-01-18` | `2027-01-23` | Open |
| M4 | [#28 Time-Crunched (3–5 h/wk) & Reverse Periodization](https://github.com/duypham9895/wattflow/issues/28) | `D11` · P1 | `2027-01-22` | `2027-01-27` | Open |
| M4 | [#29 Gran Fondo / Century (100–160 km) & Climbing W/kg plans](https://github.com/duypham9895/wattflow/issues/29) | `D12` · P3 | `2027-01-26` | `2027-01-31` | Open |
| M4 | [#30 Fast Group Ride & 4-Week Return-to-Ride plan](https://github.com/duypham9895/wattflow/issues/30) | `D13` · P3 | `2027-01-30` | `2027-02-04` | Open |
| M4 | [#31 Adaptive `2:1` recovery auto-suggestion for Masters & Female loops](https://github.com/duypham9895/wattflow/issues/31) | `D14` · P3 | `2027-02-03` | `2027-02-07` | Open |
| M5 | [#32 Off-bike Heavy Strength (Rønnestad) & mobility sessions](https://github.com/duypham9895/wattflow/issues/32) | `D15` · P7 | `2027-02-08` | `2027-02-14` | Open |
| M5 | [#33 One-tap `.zwo` / `.erg` / `.fit` structured workout export](https://github.com/duypham9895/wattflow/issues/33) | `D16` · P8 | `2026-12-06` | `2026-12-07` | Closed (PR #42 + .FIT export) |
| M6 | [#38 Endurance Build 12W, Client `.FIT`/`.TCX`/`.GPX` & 5-Axis Diagnostic Coach](https://github.com/duypham9895/wattflow/issues/38) | Sprint 1 · Core | `2026-12-06` | `2026-12-07` | Closed (PR #42) |
| M6 | [#39 Apply Supabase migration `20261206_endurance_and_activities.sql` & Cloud Hub schema](https://github.com/duypham9895/wattflow/issues/39) | Ops · DB | `2026-12-06` | `2026-12-06` | Applied Live (Closing in PR) |
| M6 | [#40 Intervals.icu 2-way workout push & Wellness sync](https://github.com/duypham9895/wattflow/issues/40) | `M6` · Sync | `2026-12-06` | `2026-12-06` | Built & Tested (Closing in PR) |
| M6 | [#41 Garmin Connect Starter & Wahoo Cloud API direct sync](https://github.com/duypham9895/wattflow/issues/41) | `M6` · Sync | `2026-12-06` | `2027-02-28` | Code Ready (Awaiting Vendor Portal Approval) |

---

## 4. GitHub Projects v2 Roadmap (`#2`)

Toàn bộ `19` Issue (`#15–#33`) đã được gắn vào bảng **[WattFlow Roadmap (M0–M5)](https://github.com/users/duypham9895/projects/2/views/1)** và liên kết trực tiếp trong tab [Projects · duypham9895/wattflow](https://github.com/duypham9895/wattflow/projects) kèm đủ ngày `Start date`, `Target date`, `Status` và `Phase / Pillar`:

- **View 1 · `Roadmap` (`ROADMAP_LAYOUT`):** [projects/2/views/1](https://github.com/users/duypham9895/projects/2/views/1)
- **View 2 · `Milestones Table` (`TABLE_LAYOUT`):** [projects/2/views/2](https://github.com/users/duypham9895/projects/2/views/2)
- **View 3 · `Status Board` (`BOARD_LAYOUT`):** [projects/2/views/3](https://github.com/users/duypham9895/projects/2/views/3)
