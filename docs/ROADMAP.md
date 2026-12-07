# WattFlow Product Roadmap (VI | EN)

Bản đồ trực quan toàn bộ các cột mốc phát triển (`M0–M6`) của **`duypham9895/wattflow`**, đồng bộ trực tiếp với [GitHub Project #2 Roadmap](https://github.com/users/duypham9895/projects/2/views/1) ([Projects trong repo](https://github.com/duypham9895/wattflow/projects)), [GitHub Milestones](https://github.com/duypham9895/wattflow/milestones), [GitHub Issues](https://github.com/duypham9895/wattflow/issues), [Coaching Research Backlog](./coaching-research/BACKLOG.md) và [Ma trận 30 Test Case thực tế](./TEST-CASES.md).

Visual roadmap across all delivery milestones (`M0–M6`) for **`duypham9895/wattflow`**, backed directly by the live [GitHub Project #2 Roadmap](https://github.com/users/duypham9895/projects/2/views/1) ([repo Projects tab](https://github.com/duypham9895/wattflow/projects)), [GitHub Milestones](https://github.com/duypham9895/wattflow/milestones), [GitHub Issues](https://github.com/duypham9895/wattflow/issues), [Coaching Research Backlog](./coaching-research/BACKLOG.md), and the [30-Case Pain-Point Test Matrix](./TEST-CASES.md).

---

## 1. Timeline Trực Quan / Visual Gantt Timeline (`2026-12-06` → `2027-02-28`)

```mermaid
gantt
    title WattFlow Milestones & Delivery Roadmap (M0–M6)
    dateFormat YYYY-MM-DD
    axisFormat %b %d

    section M0 Foundation & Phase 1 (Closed)
    Shipped PWA, Design System & Phase 1 (#15) :done, m0, 2026-12-06, 2026-12-07

    section M1 Phase 2 Adaptive Load & Strava (Closed)
    Supabase Profile Prefs Migration (#19)     :done, m1d, 2026-12-06, 2026-12-07
    Session/Weekly TSS, IF & Ramp Rate (#16)   :done, m1a, 2026-12-06, 2026-12-07
    Strava 7d kJ Burn & Pagination (#17)       :done, m1b, 2026-12-06, 2026-12-07
    Adaptive Yellow/Red Readiness Rules (#18)  :done, m1c, 2026-12-06, 2026-12-07

    section M2 Workout Blocks & Progression (Closed)
    WorkoutBlock[] & SessionTimer Cues (#20)   :done, m2a, 2026-12-06, 2026-12-07
    Sweet Spot TiZ Ladder L1-L5 (#21)          :done, m2b, 2026-12-06, 2026-12-07
    Threshold Over-Unders & VO2max (#22)       :done, m2c, 2026-12-06, 2026-12-07
    Selectable FTP Test Protocols (#23)        :done, m2d, 2026-12-06, 2026-12-07

    section M3 Physiology & Periodized Fueling (Closed)
    Complete 7 Power Zones + Copy Fix (#24)    :done, m3a, 2026-12-06, 2026-12-07
    Periodized Daily Fueling (#25)             :done, m3b, 2026-12-06, 2026-12-07
    On-Bike Carbs & Heat Derating (#26)        :done, m3c, 2026-12-06, 2026-12-07

    section M4 Training Models & Goal Seasons (Closed)
    Polarized vs Pyramidal vs SST (#27)        :done, m4a, 2026-12-06, 2026-12-07
    Time-Crunched & Reverse Seasons (#28)      :done, m4b, 2026-12-06, 2026-12-07
    Gran Fondo & Climbing W/kg Plans (#29)     :done, m4c, 2026-12-06, 2026-12-07
    Fast Group & Return-to-Ride Plans (#30)    :done, m4d, 2026-12-06, 2026-12-07
    Adaptive 2-1 Recovery Prompt (#31)         :done, m4e, 2026-12-06, 2026-12-07

    section M5 Strength, Mobility & Exports (Closed)
    Off-Bike Strength & Mobility (#32)         :done, m5a, 2026-12-06, 2026-12-07
    One-Tap .zwo / .erg / .fit Export (#33)    :done, m5b, 2026-12-06, 2026-12-07

    section M6 Sync Hub & Diagnostic Coach (Open 3/4)
    Endurance 12W, .FIT & 5-Axis Coach (#38)   :done, m6a, 2026-12-06, 2026-12-07
    Apply Supabase Migration (#39)             :done, m6b, 2026-12-06, 2026-12-07
    Intervals.icu OAuth 2-Way Hub (#40)        :done, m6c, 2026-12-06, 2026-12-07
    Garmin Starter & Wahoo Cloud API (#41)     :active, m6d, 2026-12-06, 2027-02-28
```

---

## 2. Tổng hợp 7 Milestones trên GitHub / GitHub Milestones Summary

| Milestone | Mục tiêu chính / Scope | Tiến độ / Progress | Hạn mốc / Due Date | Link GitHub |
|---|---|---|---|---|
| **M0** | Core PWA, Design System, Auth Hardening & Phase 1 Plan Engine (`PR #1–#14`) | Closed (`1/1`) | `2026-12-06` | [Milestone #1](https://github.com/duypham9895/wattflow/milestone/1) |
| **M1** | **Phase 2:** Adaptive Fatigue Engine & Strava 7d kJ Burn (`PR #42`, `PR #56`) | Closed (`4/4`) | `2026-12-20` | [Milestone #2](https://github.com/duypham9895/wattflow/milestone/2) |
| **M2** | Workout Block Architecture (`WorkoutBlock[]`, `D02–D05`, `PR #42`, `PR #46`, `PR #56`) | Closed (`4/4`) | `2027-01-03` | [Milestone #3](https://github.com/duypham9895/wattflow/milestone/3) |
| **M3** | Physiology Depth (`7` Power Zones `D01`, Periodized Fueling `D08`, Heat Derating `D09`, `PR #36`, `PR #57`) | Closed (`3/3`) | `2027-01-17` | [Milestone #4](https://github.com/duypham9895/wattflow/milestone/4) |
| **M4** | Training Intensity Models (`Polarized`/`Pyramidal`/`SST`) & Goal Seasons (`D10–D14`, `PR #58`) | Closed (`5/5`) | `2027-02-07` | [Milestone #5](https://github.com/duypham9895/wattflow/milestone/5) |
| **M5** | Off-Bike Strength (Rønnestad `D15`) & `.zwo` / `.erg` / `.fit` Exports (`D16`, `PR #42`, `PR #58`) | Closed (`2/2`) | `2027-02-21` | [Milestone #6](https://github.com/duypham9895/wattflow/milestone/6) |
| **M6** | **Multi-App Sync Hub, `.FIT` Stream Engine & Diagnostic Coach** (`#41` Code Hardened, Awaiting Vendor Portal Approval) | Open (`3/4`) | `2027-02-28` | [Milestone #7](https://github.com/duypham9895/wattflow/milestone/7) |

---

## 3. Danh sách toàn bộ 23 Issues theo Milestone / Issue Breakdown

| Milestone | Issue | Backlog / Pillar | Start | Target | Trạng thái / Status |
|---|---|---|---|---|---|
| M0 | [#15 Core PWA, Design System, Auth & Phase 1 Plan Engine](https://github.com/duypham9895/wattflow/issues/15) | `PR #1–#14` | `2026-12-06` | `2026-12-06` | Closed (`PR #1–#14`) |
| M1 | [#19 Apply Supabase migration `20261206_profile_training_prefs.sql`](https://github.com/duypham9895/wattflow/issues/19) | Ops · DB | `2026-12-06` | `2026-12-07` | Closed (Applied Live) |
| M1 | [#16 Estimate session/weekly TSS & IF + Ramp Rate](https://github.com/duypham9895/wattflow/issues/16) | `D06` · P5 | `2026-12-06` | `2026-12-07` | Closed (`PR #42`) |
| M1 | [#17 Expand Strava sync (7d transient per Policy + .FIT/Intervals for 42-60d + kJ Burn)](https://github.com/duypham9895/wattflow/issues/17) | Phase 2 · P5 | `2026-12-06` | `2026-12-07` | Closed (`PR #56`) |
| M1 | [#18 Adaptive Yellow/Red readiness rules from fatigue & missed rides](https://github.com/duypham9895/wattflow/issues/18) | `D07` · P5 | `2026-12-06` | `2026-12-07` | Closed (`PR #42`) |
| M2 | [#20 Structured `WorkoutBlock[]`, power bar & `SessionTimer` cues](https://github.com/duypham9895/wattflow/issues/20) | `D02` · P2 | `2026-12-06` | `2026-12-07` | Closed (`PR #42`) |
| M2 | [#21 Sweet Spot weekly TiZ progression ladder (`L1..L5`)](https://github.com/duypham9895/wattflow/issues/21) | `D03` · P2 | `2026-12-06` | `2026-12-07` | Closed (`PR #42`) |
| M2 | [#22 Threshold Over-Unders & VO2max interval variety](https://github.com/duypham9895/wattflow/issues/22) | `D04` · P2 | `2026-12-06` | `2026-12-07` | Closed (`PR #42`) |
| M2 | [#23 Selectable FTP test protocols (Ramp vs 20m vs Empirical)](https://github.com/duypham9895/wattflow/issues/23) | `D05` · P4 | `2026-12-06` | `2026-12-07` | Closed (`PR #46`, `PR #56`) |
| M3 | [#24 Complete Coggan 7 Power Zones & fix `recovery_sun` copy](https://github.com/duypham9895/wattflow/issues/24) | `D01` · P4 | `2026-12-06` | `2026-12-07` | Closed (`PR #36`, `PR #42`) |
| M3 | [#25 Periodized daily fueling (Rest / Z2 / Intensity / Long)](https://github.com/duypham9895/wattflow/issues/25) | `D08` · P6 | `2026-12-06` | `2026-12-07` | Closed (`PR #57`) |
| M3 | [#26 On-bike carb/electrolyte calculator & heat/humidity derating](https://github.com/duypham9895/wattflow/issues/26) | `D09` · P6 | `2026-12-06` | `2026-12-07` | Closed (`PR #57`) |
| M4 | [#27 Intensity distribution selector (Polarized / Pyramidal / SST)](https://github.com/duypham9895/wattflow/issues/27) | `D10` · P1 | `2026-12-06` | `2026-12-07` | Closed (`PR #58`) |
| M4 | [#28 Time-Crunched (3–5 h/wk) & Reverse Periodization](https://github.com/duypham9895/wattflow/issues/28) | `D11` · P1 | `2026-12-06` | `2026-12-07` | Closed (`PR #58`) |
| M4 | [#29 Gran Fondo / Century (100–160 km) & Climbing W/kg plans](https://github.com/duypham9895/wattflow/issues/29) | `D12` · P3 | `2026-12-06` | `2026-12-07` | Closed (`PR #58`) |
| M4 | [#30 Fast Group Ride & 4-Week Return-to-Ride plan](https://github.com/duypham9895/wattflow/issues/30) | `D13` · P3 | `2026-12-06` | `2026-12-07` | Closed (`PR #58`) |
| M4 | [#31 Adaptive `2:1` recovery auto-suggestion for Masters & Female loops](https://github.com/duypham9895/wattflow/issues/31) | `D14` · P3 | `2026-12-06` | `2026-12-07` | Closed (`PR #58`) |
| M5 | [#32 Off-bike Heavy Strength (Rønnestad) & mobility sessions](https://github.com/duypham9895/wattflow/issues/32) | `D15` · P7 | `2026-12-06` | `2026-12-07` | Closed (`PR #58`) |
| M5 | [#33 One-tap `.zwo` / `.erg` / `.fit` structured workout export](https://github.com/duypham9895/wattflow/issues/33) | `D16` · P8 | `2026-12-06` | `2026-12-07` | Closed (`PR #42`) |
| M6 | [#38 Endurance Build 12W, Client `.FIT`/`.TCX`/`.GPX` & 5-Axis Diagnostic Coach](https://github.com/duypham9895/wattflow/issues/38) | Sprint 1 · Core | `2026-12-06` | `2026-12-07` | Closed (`PR #42`) |
| M6 | [#39 Apply Supabase migration `20261206_endurance_and_activities.sql` & Cloud Hub schema](https://github.com/duypham9895/wattflow/issues/39) | Ops · DB | `2026-12-06` | `2026-12-07` | Closed (Applied Live) |
| M6 | [#40 Intervals.icu 2-way workout push & Wellness sync](https://github.com/duypham9895/wattflow/issues/40) | `M6` · Sync | `2026-12-06` | `2026-12-07` | Closed |
| M6 | [#41 Garmin Connect Starter & Wahoo Cloud API direct sync](https://github.com/duypham9895/wattflow/issues/41) | `M6` · Sync | `2026-12-06` | `2027-02-28` | Open (Code Hardened; Awaiting External Vendor Portal Approval) |

---

## 4. GitHub Projects v2 Roadmap (`#2`)

Toàn bộ các Issue đã được gắn vào bảng **[WattFlow Roadmap](https://github.com/users/duypham9895/projects/2/views/1)** và liên kết trực tiếp trong tab [Projects · duypham9895/wattflow](https://github.com/duypham9895/wattflow/projects) kèm đủ ngày `Start date`, `Target date`, `Status` và `Phase / Pillar`:

- **View 1 · `Roadmap` (`ROADMAP_LAYOUT`):** [projects/2/views/1](https://github.com/users/duypham9895/projects/2/views/1)
- **View 2 · `Milestones Table` (`TABLE_LAYOUT`):** [projects/2/views/2](https://github.com/users/duypham9895/projects/2/views/2)
- **View 3 · `Status Board` (`BOARD_LAYOUT`):** [projects/2/views/3](https://github.com/users/duypham9895/projects/2/views/3)
