import glob
import json
import os
import signal
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

PORT = 4179
BASE_URL = f"http://127.0.0.1:{PORT}"
VN_TZ = timezone(timedelta(hours=7))


def launch_browser(p):
    default_exe = p.chromium.executable_path
    if default_exe and os.path.exists(default_exe):
        return p.chromium.launch(headless=True)
    cache_root = os.path.expanduser("~/Library/Caches/ms-playwright")
    candidates = sorted(
        glob.glob(f"{cache_root}/chromium-*/**/Chromium", recursive=True)
        + glob.glob(f"{cache_root}/chromium-*/**/Google Chrome for Testing", recursive=True)
        + glob.glob(f"{cache_root}/chromium_headless_shell-*/**/chrome-headless-shell", recursive=True)
        + ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
        reverse=True,
    )
    for exe in candidates:
        if os.path.exists(exe) and os.access(exe, os.X_OK):
            return p.chromium.launch(headless=True, executable_path=exe)
    return p.chromium.launch(headless=True)


def today_vn() -> str:
    return datetime.now(VN_TZ).strftime("%Y-%m-%d")


def add_days(iso_str: str, offset: int) -> str:
    dt = datetime.strptime(iso_str, "%Y-%m-%d") + timedelta(days=offset)
    return dt.strftime("%Y-%m-%d")


def wait_for_server(url: str, timeout_sec: float = 20.0) -> None:
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1.5) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.25)
    raise RuntimeError(f"Preview server did not respond at {url}")


def seed_guest_state(
    *,
    lang: str = "vi",
    cycle_type: str = "endurance_build_12w",
    ftp_watts: int = 220,
    weekday_cap: int = 60,
    weekend_cap: int = 120,
    climate_mode: str = "cool",
    tid_model: str = "auto",
    reverse_periodization: bool = False,
    include_strength: bool = False,
    birth_year: int = 1995,
    deload_cadence: str = "3:1",
    logs: dict | None = None,
    activities: list | None = None,
) -> dict:
    today = today_vn()
    start_date = add_days(today, -((datetime.strptime(today, "%Y-%m-%d").weekday())))
    total_weeks = 16 if cycle_type == "base_cut_16w" else (8 if cycle_type in ("cut_8w", "time_crunched_8w", "climbing_8w", "group_ride_8w") else (4 if cycle_type in ("maintenance_4w", "return_to_ride_4w") else 12))
    target_wt = 70.0 if cycle_type in ("base_cut_16w", "cut_8w", "cut_12w") else 74.0
    return {
        "version": 2,
        "profile": {
            "gender": "male",
            "heightCm": 175,
            "birthYear": birth_year,
            "maxHr": 191,
            "lthr": 172,
            "restingHr": 52,
            "indoorFtp": None,
            "ftpTestProtocol": "ramp",
            "climateMode": climate_mode,
            "sensorTier": "power",
            "rideMode": "hybrid",
            "indoorApp": "MyWhoosh",
            "bikeInfo": "Road Endurance 2x11",
            "trainerInfo": "Direct Drive Trainer",
            "computerInfo": "GPS Head Unit",
            "weeklyDays": [1, 2, 4, 6, 7],
            "weekdayCapMin": weekday_cap,
            "weekendCapMin": weekend_cap,
            "baselineVolume": "moderate",
            "deloadCadence": deload_cadence,
            "tidModel": tid_model,
            "reversePeriodization": reverse_periodization,
            "includeStrength": include_strength,
            "dismissedTwoToOneUntil": None,
            "neatLevel": "sedentary",
            "clusterHybrid": True,
            "preferredLang": lang,
            "onboarded": True,
        },
        "cycles": [
            {
                "id": "e2e-season-1",
                "nameVi": "Chu kỳ Kiểm thử",
                "nameEn": "Test Season",
                "type": cycle_type,
                "startDate": start_date,
                "totalWeeks": total_weeks,
                "isRepeating": False,
                "startWeightKg": 74.0,
                "targetWeightKg": target_wt,
                "status": "active",
                "customSwaps": {"swappedPairs": [], "rainOverrides": {}},
            }
        ],
        "activeCycleId": "e2e-season-1",
        "logs": logs or {},
        "ftpHistory": [{"id": "ftp-1", "date": start_date, "watts": ftp_watts, "labelKey": "week1"}],
        "weightHistory": [{"id": "wt-1", "date": start_date, "weightKg": 74.0}],
        "activities": activities or [],
        "wellnessHistory": [],
        "stravaConnected": False,
        "stravaLastSyncedAt": None,
    }


def check_layout_and_targets(page, label: str) -> None:
    metrics = page.evaluate(
        """() => {
          const overflow = document.documentElement.scrollWidth - window.innerWidth;
          const smallTargets = [];
          const els = document.querySelectorAll('button, a[href], select, input:not([type="checkbox"]):not([type="hidden"])');
          for (const el of els) {
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            if (el.closest('[hidden]')) continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.height < 43.5) {
              smallTargets.push({
                tag: el.tagName,
                text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40),
                h: Number(r.height.toFixed(1)),
              });
            }
          }
          return { overflow, smallTargets };
        }"""
    )
    assert metrics["overflow"] <= 0, f"[{label}] horizontal overflow detected: {metrics['overflow']}px"
    assert len(metrics["smallTargets"]) == 0, f"[{label}] tap targets < 44px: {metrics['smallTargets']}"


def add_seed_init_script(ctx, lang: str, seed: dict) -> None:
    ctx.add_init_script(
        f"""
        if (!sessionStorage.getItem('__e2e_seeded')) {{
          sessionStorage.setItem('__e2e_seeded', '1');
          localStorage.setItem('wattflow_guest_mode', '1');
          localStorage.setItem('wattflow_lang', {json.dumps(lang)});
          localStorage.setItem('wattflow_data_v2', {json.dumps(json.dumps(seed))});
        }}
        """
    )


def run_e2e() -> None:
    root = os.getcwd()
    dist_dir = os.path.join(root, "dist")
    if not os.path.isdir(dist_dir):
        raise RuntimeError("dist/ directory missing; run npm run build before test:e2e")

    server = subprocess.Popen(
        ["npx", "vite", "preview", "--port", str(PORT), "--host", "127.0.0.1", "--strictPort"],
        cwd=root,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,
    )

    try:
        wait_for_server(f"{BASE_URL}/app")

        with sync_playwright() as p:
            browser = launch_browser(p)
            console_errors: list[str] = []
            page_errors: list[str] = []

            try:
                # --- E2E-2 (M3 D08/D09): Climate heat derating (-8%), periodized daily fueling & on-bike fueling ---
                for lang, vp in [("vi", {"width": 390, "height": 844}), ("en", {"width": 1280, "height": 800})]:
                    ctx = browser.new_context(viewport=vp)
                    seed = seed_guest_state(
                        lang=lang,
                        cycle_type="base_cut_16w",
                        ftp_watts=250,
                        climate_mode="cool",
                    )
                    add_seed_init_script(ctx, lang, seed)
                    page = ctx.new_page()
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    page.goto(f"{BASE_URL}/today?day=w2-d2", wait_until="networkidle")
                    page.locator("h1:visible").first.wait_for()
                    hot_label = "Nóng ẩm (-8%)" if lang == "vi" else "Hot humid (-8%)"
                    page.get_by_role("button", name=hot_label).click()
                    page.wait_for_timeout(150)

                    today_text = page.locator("main").inner_text()
                    assert "250 W" in today_text and "230 W" in today_text, f"[{lang}] Heat derated 250W -> 230W badge missing"
                    assert "950 ml/h" in today_text and "950 mg/h" in today_text, f"[{lang}] Hot/humid 950 ml/h hydration missing"
                    assert page.locator('[data-testid="today-fueling-strip"]').is_visible()
                    assert page.locator('[data-testid="on-bike-fueling-strip"]').is_visible()
                    check_layout_and_targets(page, f"E2E-2 Today Ride {lang} {vp['width']}px")

                    # Rest day still shows Periodized Daily Fueling
                    page.goto(f"{BASE_URL}/today?day=w2-d3", wait_until="networkidle")
                    page.locator('[data-testid="today-fueling-strip"]:visible').wait_for()
                    rest_fuel_text = page.locator('[data-testid="today-fueling-strip"]').inner_text()
                    rest_label = "Ngày nghỉ" if lang == "vi" else "Rest Day"
                    assert rest_label in rest_fuel_text, f"[{lang}] Rest day fueling label missing"
                    check_layout_and_targets(page, f"E2E-2 Today Rest {lang} {vp['width']}px")

                    # ZonesTab reflects -8% heat derating and all 4 periodized tiers
                    page.goto(f"{BASE_URL}/zones", wait_until="networkidle")
                    page.wait_for_selector("#power-zones-heading")
                    zones_text = page.locator("main").inner_text()
                    assert "230 W" in zones_text, f"[{lang}] Derated 230W zone preview missing"
                    tiers_text = page.locator('[data-testid="zones-periodized-tiers"]').inner_text()
                    long_lbl = "Đường dài" if lang == "vi" else "Long Ride"
                    assert long_lbl in tiers_text, f"[{lang}] Long Ride tier missing in Zones Nutrition"
                    check_layout_and_targets(page, f"E2E-2 Zones {lang} {vp['width']}px")
                    ctx.close()

                # --- E2E-3 (M2 D05): FTP test protocol switching + cap warning + timer sync ---
                for lang, vp in [("vi", {"width": 390, "height": 844}), ("en", {"width": 1280, "height": 800})]:
                    ctx = browser.new_context(viewport=vp)
                    seed = seed_guest_state(lang=lang, weekday_cap=45)
                    add_seed_init_script(ctx, lang, seed)
                    page = ctx.new_page()
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    page.goto(f"{BASE_URL}/today?day=w1-d1", wait_until="networkidle")
                    page.locator("h1:visible").first.wait_for()

                    # Switch to Kolie Moore (53m > 45m weekday cap)
                    km_btn = page.get_by_role("button", name="Kolie Moore")
                    km_btn.click()
                    page.wait_for_timeout(150)

                    page_text = page.locator("main").inner_text()
                    assert "Kolie Moore" in page_text, f"[{lang}] Kolie Moore workout title missing"
                    assert "53" in page_text and "45" in page_text, f"[{lang}] 53m vs 45m cap warning missing"
                    check_layout_and_targets(page, f"E2E-3 Today {lang} {vp['width']}px")

                    # Expand SessionTimer and verify planned duration matches 53:00
                    open_timer_lbl = "Bấm giờ buổi tập" if lang == "vi" else "Start Session Timer"
                    page.locator("button", has_text=open_timer_lbl).click()
                    page.wait_for_timeout(150)
                    timer_text = page.locator("main").inner_text()
                    assert "53:00" in timer_text, f"[{lang}] SessionTimer must show 53:00 for Kolie Moore"

                    ctx.close()

                # --- E2E-7 (M1 kJ dynamic burn & Settings sync UI) ---
                today = today_vn()
                measured_acts = []
                for idx in range(5):
                    dt = add_days(today, -idx)
                    measured_acts.append(
                        {
                            "id": f"fit-e2e-{idx}",
                            "source": "fit_file",
                            "name": f"Measured Ride {idx}",
                            "startTimeIso": f"{dt}T05:30:00Z",
                            "workoutDate": dt,
                            "isIndoor": False,
                            "durationSec": 5400,
                            "movingSec": 5400,
                            "hasPowerMeter": True,
                            "avgWatts": 210,
                            "normalizedPower": 220,
                            "kilojoules": 1134,
                            "tss": 115,
                            "tssSource": "power",
                            "physZoneSec": {"z1": 4000, "z2": 1200, "z3": 200},
                        }
                    )

                for lang in ["vi", "en"]:
                    ctx = browser.new_context(viewport={"width": 390, "height": 844})
                    seed = seed_guest_state(lang=lang, activities=measured_acts)
                    add_seed_init_script(ctx, lang, seed)
                    page = ctx.new_page()
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    page.goto(f"{BASE_URL}/zones", wait_until="networkidle")
                    page.wait_for_selector("#power-zones-heading")
                    zones_text = page.locator("main").inner_text()
                    expected_kj_marker = "5 ngày gần đây" if lang == "vi" else "5-day measured ride kJ"
                    assert expected_kj_marker in zones_text, f"[{lang}] Measured kJ TDEE note missing"
                    check_layout_and_targets(page, f"E2E-7 Zones {lang}")

                    # Verify Progress & Settings views render cleanly with zero overflow
                    page.goto(f"{BASE_URL}/progress", wait_until="networkidle")
                    page.locator("h1:visible").first.wait_for()
                    check_layout_and_targets(page, f"E2E-7 Progress {lang}")

                    page.goto(f"{BASE_URL}/progress/settings", wait_until="networkidle")
                    page.locator("#progress-settings:visible").wait_for()
                    settings_text = page.locator("#progress-settings").inner_text()
                    assert "Intervals.icu" in settings_text, f"[{lang}] Intervals.icu section missing in Settings"
                    check_layout_and_targets(page, f"E2E-7 Settings {lang}")
                    ctx.close()

                # --- E2E-1 (M4 D11/D12/D13): NewCycleModal lists all 10 goal cycles & creates climbing_8w ---
                for lang in ["vi", "en"]:
                    ctx = browser.new_context(viewport={"width": 390, "height": 844})
                    seed = seed_guest_state(lang=lang)
                    add_seed_init_script(ctx, lang, seed)
                    page = ctx.new_page()
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    page.goto(f"{BASE_URL}/plan", wait_until="networkidle")
                    page.locator("h1:visible").first.wait_for()
                    new_btn_text = "Tạo chu kỳ mới" if lang == "vi" else "New Cycle"
                    page.get_by_role("button", name=new_btn_text).click()
                    dlg = page.locator("dialog[open]")
                    dlg.wait_for()
                    cycle_btns = dlg.locator("button[aria-pressed]")
                    assert cycle_btns.count() == 10, f"[{lang}] Expected all 10 cycle choices, got {cycle_btns.count()}"
                    climb_txt = "Leo Đèo & Lực Đạp 8 Tuần" if lang == "vi" else "8-Week Climbing W/kg & Torque"
                    dlg.get_by_role("button", name=climb_txt).click()
                    create_txt = "Tạo & Kích hoạt" if lang == "vi" else "Create & Activate"
                    dlg.get_by_role("button", name=create_txt).click()
                    page.wait_for_timeout(150)
                    assert climb_txt in page.locator("main").inner_text(), f"[{lang}] New climbing_8w cycle not activated"
                    check_layout_and_targets(page, f"E2E-1 Plan NewCycle {lang}")
                    ctx.close()

                # --- E2E-4 (M4 D10/D11/D12): Settings TID, Reverse Periodization, Strength & 300m cap ---
                for lang in ["vi", "en"]:
                    ctx = browser.new_context(viewport={"width": 390, "height": 844})
                    seed = seed_guest_state(lang=lang)
                    add_seed_init_script(ctx, lang, seed)
                    page = ctx.new_page()
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    page.goto(f"{BASE_URL}/progress/settings", wait_until="networkidle")
                    page.locator("#progress-settings:visible").wait_for()
                    page.select_option("#st-tid-model", "polarized")
                    page.select_option("#st-weekend-cap", "300")
                    page.locator("#st-reverse-periodization").check()
                    page.locator("#st-include-strength").check()
                    page.wait_for_timeout(150)
                    check_layout_and_targets(page, f"E2E-4 Settings Models {lang}")

                    # Reload verifies persisted Settings cleanly
                    page.reload(wait_until="networkidle")
                    page.locator("#progress-settings:visible").wait_for()
                    assert page.locator("#st-tid-model").input_value() == "polarized"
                    assert page.locator("#st-weekend-cap").input_value() == "300"
                    assert page.locator("#st-reverse-periodization").is_checked()
                    assert page.locator("#st-include-strength").is_checked()
                    ctx.close()

                # --- E2E-5 (M4 D14): Masters fatigued 2:1 auto-suggestion 1-tap switch ---
                today_iso = today_vn()
                prev_day = add_days(today_iso, -1)
                for lang in ["vi", "en"]:
                    ctx = browser.new_context(viewport={"width": 390, "height": 844})
                    fat_logs = {
                        f"e2e-season-1:{prev_day}": {
                            "cycleId": "e2e-season-1",
                            "workoutDate": prev_day,
                            "completed": True,
                            "fatigue": 5,
                            "checklist": {},
                        }
                    }
                    seed = seed_guest_state(
                        lang=lang,
                        birth_year=1974,
                        deload_cadence="3:1",
                        logs=fat_logs,
                    )
                    add_seed_init_script(ctx, lang, seed)
                    page = ctx.new_page()
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    page.goto(f"{BASE_URL}/progress", wait_until="networkidle")
                    banner = page.locator('[data-testid="deload-2to1-banner"]')
                    banner.wait_for()
                    check_layout_and_targets(page, f"E2E-5 2:1 Banner {lang}")
                    accept_lbl = "Chuyển ngay sang 2:1" if lang == "vi" else "Switch to 2:1"
                    banner.get_by_role("button", name=accept_lbl).click()
                    page.wait_for_timeout(150)
                    assert banner.count() == 0, f"[{lang}] 2:1 banner should dismiss after switching"

                    page.goto(f"{BASE_URL}/progress/settings", wait_until="networkidle")
                    assert page.locator("#st-deload-cadence").input_value() == "2:1"
                    ctx.close()

                # --- E2E-6 (M5 D15): Off-bike Rønnestad Heavy Strength & Mobility interactive checklists ---
                for lang, vp in [("vi", {"width": 390, "height": 844}), ("en", {"width": 1280, "height": 800})]:
                    ctx = browser.new_context(viewport=vp)
                    seed = seed_guest_state(lang=lang, include_strength=True)
                    add_seed_init_script(ctx, lang, seed)
                    page = ctx.new_page()
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    # Rest Wed w1-d3 in endurance_build_12w (Base Phase 1 -> Rønnestad Heavy Strength 2x)
                    page.goto(f"{BASE_URL}/today?day=w1-d3", wait_until="networkidle")
                    off = page.locator('[data-testid="today-offbike-section"]')
                    off.wait_for()
                    off_text = off.inner_text()
                    assert "Rønnestad" in off_text and "Half Squat" in off_text, f"[{lang}] Strength session missing on Rest Wed"
                    first_cb = off.locator('input[type="checkbox"]').first
                    first_cb.check()
                    assert first_cb.is_checked()
                    check_layout_and_targets(page, f"E2E-6 Strength Day {lang} {vp['width']}px")

                    # Key intensity Mon w1-d1 must NOT show Heavy Strength
                    page.goto(f"{BASE_URL}/today?day=w1-d1", wait_until="networkidle")
                    assert page.locator('[data-testid="today-offbike-section"]').count() == 0

                    # Deload W4 Wed w4-d3 gets 1 strength, so Fri w4-d5 gets Knee/Hip/Lumbar Mobility
                    page.goto(f"{BASE_URL}/today?day=w4-d5", wait_until="networkidle")
                    mob = page.locator('[data-testid="today-offbike-section"]')
                    mob.wait_for()
                    mob_text = mob.inner_text()
                    assert "Couch Stretch" in mob_text, f"[{lang}] Mobility session missing on remaining Deload Rest Fri"
                    check_layout_and_targets(page, f"E2E-6 Mobility Day {lang} {vp['width']}px")
                    ctx.close()

                # --- E2E-8: Original Structured Workout Library (/plan/library -> assign -> Today badge) ---
                for lang, vp in [("vi", {"width": 390, "height": 844}), ("en", {"width": 1280, "height": 800})]:
                    ctx = browser.new_context(viewport=vp)
                    seed = seed_guest_state(lang=lang)
                    target_date = seed["cycles"][0]["startDate"]
                    add_seed_init_script(ctx, lang, seed)
                    page = ctx.new_page()
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    page.goto(f"{BASE_URL}/plan/library", wait_until="networkidle")
                    lib_root = page.locator('[data-testid="workout-library-view"]:visible')
                    lib_root.wait_for()
                    assert "72" in lib_root.inner_text(), f"[{lang}] Expected 72 workouts in library summary"
                    check_layout_and_targets(page, f"E2E-8 Library Browse {lang} {vp['width']}px")

                    # Category + <select> filters + empty state + search + clear + expand layout + assign + revert + Today->Library flow
                    lib_root.get_by_role("button", name="Sweet Spot", exact=True).click()
                    page.wait_for_timeout(100)
                    sweet_count_txt = "8 bài tập phù hợp" if lang == "vi" else "8 workout(s) matched"
                    assert sweet_count_txt in lib_root.inner_text(), f"[{lang}] Sweet Spot filter should match 8 workouts"

                    lib_root.locator("#lib-duration-filter").select_option("short")
                    page.wait_for_timeout(80)
                    lib_root.locator("#lib-duration-filter").select_option("all")
                    lib_root.locator("#lib-difficulty-filter").select_option("beginner")
                    page.wait_for_timeout(80)
                    lib_root.locator("#lib-difficulty-filter").select_option("all")

                    search_input = lib_root.locator('input[inputmode="search"]')
                    search_input.fill("zzz_no_match_zzz")
                    page.wait_for_timeout(120)
                    empty_txt = "Không có bài tập khớp bộ lọc hiện tại." if lang == "vi" else "No workouts match these filters."
                    assert empty_txt in lib_root.inner_text(), f"[{lang}] Empty state missing on unmatched query"
                    check_layout_and_targets(page, f"E2E-8 Library Empty {lang} {vp['width']}px")
                    clear_lbl = "Đặt lại bộ lọc" if lang == "vi" else "Reset Filters"
                    lib_root.get_by_role("button", name=clear_lbl, exact=True).first.click()
                    page.wait_for_timeout(80)
                    lib_root.get_by_role("button", name=clear_lbl, exact=True).click()
                    page.wait_for_timeout(100)
                    assert "72" in lib_root.inner_text(), f"[{lang}] Reset Filters did not restore all 72 workouts"

                    lib_root.get_by_role("button", name="Sweet Spot", exact=True).click()
                    page.wait_for_timeout(100)
                    first_workout_btn = lib_root.locator('button[aria-expanded]').first
                    first_workout_btn.click()
                    page.wait_for_timeout(150)
                    check_layout_and_targets(page, f"E2E-8 Library Expanded {lang} {vp['width']}px")

                    date_inp = lib_root.locator('input[type="date"]').first
                    date_inp.fill(target_date)
                    assign_lbl = "Gắn vào lịch" if lang == "vi" else "Assign to Schedule"
                    lib_root.get_by_role("button", name=assign_lbl, exact=True).click()
                    page.wait_for_timeout(150)

                    open_today_lbl = "Mở ngày này ở Hôm nay" if lang == "vi" else "Open in Today"
                    lib_root.get_by_role("button", name=open_today_lbl, exact=True).click()
                    page.locator("article:visible").first.wait_for()
                    badge_txt = "Thư viện WattFlow" if lang == "vi" else "WattFlow Library"
                    assert badge_txt in page.locator("main").inner_text(), f"[{lang}] Library badge missing on Today card"
                    check_layout_and_targets(page, f"E2E-8 Today Library Assigned {lang} {vp['width']}px")

                    # Open Schedule adjustments -> Revert to Default, then Pick from Workout Library -> sub-tab toggle clears banner
                    adj_lbl = "Điều chỉnh lịch / Thời tiết" if lang == "vi" else "Adjust Schedule / Weather"
                    page.get_by_role("button", name=adj_lbl, exact=True).click()
                    page.wait_for_timeout(120)
                    revert_lbl = "Khôi phục bài mặc định" if lang == "vi" else "Revert to Default"
                    page.get_by_role("button", name=revert_lbl, exact=True).click()
                    page.wait_for_timeout(150)
                    assert badge_txt not in page.locator("main").inner_text(), f"[{lang}] Library badge did not clear after revert"

                    pick_lbl = "Đổi bài từ Thư viện" if lang == "vi" else "Pick from Workout Library"
                    page.get_by_role("button", name=pick_lbl, exact=True).click()
                    lib_root = page.locator('[data-testid="workout-library-view"]:visible')
                    lib_root.wait_for()
                    target_banner_txt = "Đang chọn bài cho ngày" if lang == "vi" else "Selecting a workout for"
                    assert target_banner_txt in lib_root.inner_text(), f"[{lang}] Target date banner missing from Today->Library jump"

                    sched_tab_lbl = "Lộ trình" if lang == "vi" else "Schedule"
                    lib_tab_lbl = "Thư viện bài tập" if lang == "vi" else "Workout Library"
                    page.locator('button[aria-controls="plan-schedule"]', has_text=sched_tab_lbl).click()
                    page.wait_for_timeout(100)
                    page.locator('button[aria-controls="plan-library"]', has_text=lib_tab_lbl).click()
                    lib_root.wait_for()
                    assert target_banner_txt not in lib_root.inner_text(), f"[{lang}] Stale target date banner persisted after switching away"
                    ctx.close()

                # --- E2E-9: iOS Home Screen /app restore, active timer priority, explicit /today, and dynamic VI <-> EN chunk switch ---
                for vp in [{"width": 390, "height": 844}, {"width": 1280, "height": 800}]:
                    ctx = browser.new_context(viewport=vp)
                    seed = seed_guest_state(lang="vi")
                    add_seed_init_script(ctx, "vi", seed)
                    page = ctx.new_page()
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    # 1) Visit /plan/library, then cold-launch /app (PWA start_url) -> restores /plan/library
                    page.goto(f"{BASE_URL}/plan/library", wait_until="networkidle")
                    page.locator('[data-testid="workout-library-view"]:visible').wait_for()
                    page.wait_for_timeout(120)
                    page.goto(f"{BASE_URL}/app", wait_until="networkidle")
                    page.locator('[data-testid="workout-library-view"]:visible').wait_for()
                    assert page.evaluate("() => window.location.pathname") == "/plan/library", (
                        f"Expected /app to restore /plan/library, got {page.evaluate('() => window.location.href')}"
                    )
                    check_layout_and_targets(page, f"E2E-9 PWA Restore Library {vp['width']}px")

                    # 2) Active SessionTimer on a non-today workout day takes priority when launching /app
                    today = today_vn()
                    start_date = seed["cycles"][0]["startDate"]
                    is_tue = datetime.strptime(today, "%Y-%m-%d").weekday() == 1
                    timer_day_key = "w1-d1" if is_tue else "w1-d2"
                    timer_day_iso = start_date if is_tue else add_days(start_date, 1)
                    page.evaluate(
                        """([dayIso]) => {
                          localStorage.setItem('wattflow_session_timer_v1', JSON.stringify({
                            dayDate: dayIso,
                            running: true,
                            accumulatedMs: 5000,
                            startedAtMs: Date.now() - 8000,
                            expanded: true,
                          }));
                        }""",
                        [timer_day_iso],
                    )
                    page.goto(f"{BASE_URL}/app", wait_until="networkidle")
                    page.locator('button:has-text("Tạm dừng"):visible').wait_for()
                    restored_href = page.evaluate("() => window.location.pathname + window.location.search")
                    assert restored_href == f"/today?day={timer_day_key}", (
                        f"Expected /app with active timer to restore /today?day={timer_day_key}, got {restored_href}"
                    )
                    check_layout_and_targets(page, f"E2E-9 Active Timer Restore {vp['width']}px")

                    # 3) Explicit /today link stays on /today even when persisted route points to /progress/settings
                    page.evaluate(
                        """([todayIso]) => {
                          localStorage.removeItem('wattflow_session_timer_v1');
                          localStorage.setItem('wattflow_ui_state_v1', JSON.stringify({
                            path: '/progress/settings',
                            savedAt: Date.now(),
                            savedDate: todayIso,
                          }));
                        }""",
                        [today],
                    )
                    page.goto(f"{BASE_URL}/today", wait_until="networkidle")
                    page.locator("article:visible").first.wait_for()
                    assert page.evaluate("() => window.location.pathname") == "/today", (
                        f"Explicit /today should stay on /today, got {page.evaluate('() => window.location.href')}"
                    )

                    # 4) Dynamic VI -> EN -> VI locale chunk switching
                    page.locator('header [role="group"] button', has_text="EN").click()
                    page.locator('nav[aria-label="Primary navigation"] button:has-text("Today")').wait_for()
                    check_layout_and_targets(page, f"E2E-9 Dynamic EN Switch {vp['width']}px")
                    page.locator('header [role="group"] button', has_text="VI").click()
                    page.locator('nav[aria-label="Điều hướng chính"] button:has-text("Hôm nay")').wait_for()
                    ctx.close()

                # --- E2E-10: Mostly-Indoor Hybrid picker, W2 Thu indoor quality, wheel swap & persistence ---
                for lang, vp in [("vi", {"width": 390, "height": 844}), ("en", {"width": 1280, "height": 800})]:
                    ctx = browser.new_context(viewport=vp)
                    seed = seed_guest_state(lang=lang, cycle_type="base_cut_16w")
                    add_seed_init_script(ctx, lang, seed)
                    page = ctx.new_page()
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    page.goto(f"{BASE_URL}/progress/settings", wait_until="networkidle")
                    picker = page.locator('[data-testid="hybrid-outdoor-picker"]')
                    picker.wait_for()
                    split_txt = page.locator('[data-testid="hybrid-split-summary"]').inner_text()
                    assert "4 Indoor · 1 Outdoor (80%" in split_txt, f"[{lang}] Expected default 4 Indoor / 1 Outdoor (80%), got {split_txt}"
                    assert page.locator('[data-testid="hybrid-day-6"]').get_attribute("aria-pressed") == "true"
                    assert page.locator('[data-testid="hybrid-day-4"]').get_attribute("aria-pressed") == "false"
                    check_layout_and_targets(page, f"E2E-10 Settings MostlyIndoor {lang} {vp['width']}px")

                    # Week 2 Thu (w2-d4) is Indoor Sweet Spot
                    page.goto(f"{BASE_URL}/today?day=w2-d4", wait_until="networkidle")
                    page.locator("article:visible").first.wait_for()
                    thu_text = page.locator("main").inner_text()
                    indoor_badge = "TRONG NHÀ · ERG" if lang == "vi" else "INDOOR · ERG"
                    assert indoor_badge in thu_text, f"[{lang}] Expected Indoor badge on W2 Thu"
                    assert "Sweet Spot" in thu_text, f"[{lang}] Expected Sweet Spot title on W2 Thu"
                    check_layout_and_targets(page, f"E2E-10 Today W2 Thu {lang} {vp['width']}px")

                    # Week 2 Fri (w2-d5) carries dismount wheel-swap notice
                    page.goto(f"{BASE_URL}/today?day=w2-d5", wait_until="networkidle")
                    page.locator("article:visible").first.wait_for()
                    fri_text = page.locator("main").inner_text()
                    dismount_marker = "Tháo xe khỏi trainer" if lang == "vi" else "Remove bike from trainer"
                    assert dismount_marker in fri_text, f"[{lang}] Expected wheel dismount banner on W2 Fri"

                    # Week 2 Sat (w2-d6) is Outdoor
                    page.goto(f"{BASE_URL}/today?day=w2-d6", wait_until="networkidle")
                    page.locator("article:visible").first.wait_for()
                    sat_text = page.locator("main").inner_text()
                    outdoor_badge = "NGOÀI TRỜI" if lang == "vi" else "OUTDOOR"
                    assert outdoor_badge in sat_text, f"[{lang}] Expected Outdoor badge on W2 Sat"

                    # Switch Balanced -> Mostly Indoor -> 0 Outdoor (100% Indoor) & verify persistence across reload
                    page.goto(f"{BASE_URL}/progress/settings", wait_until="networkidle")
                    picker.wait_for()
                    page.locator('[data-testid="preset-balanced-hybrid"]').click()
                    page.wait_for_timeout(120)
                    bal_split = page.locator('[data-testid="hybrid-split-summary"]').inner_text()
                    assert "3 Indoor · 2 Outdoor (60%" in bal_split, f"[{lang}] Expected Balanced 60% indoor, got {bal_split}"

                    page.locator('[data-testid="preset-mostly-indoor"]').click()
                    page.wait_for_timeout(120)
                    mi_split = page.locator('[data-testid="hybrid-split-summary"]').inner_text()
                    assert "4 Indoor · 1 Outdoor (80%" in mi_split, f"[{lang}] Expected Mostly Indoor 80% indoor, got {mi_split}"

                    page.locator('[data-testid="hybrid-day-6"]').click()
                    page.wait_for_timeout(120)
                    full_in_split = page.locator('[data-testid="hybrid-split-summary"]').inner_text()
                    assert "5 Indoor · 0 Outdoor (100%" in full_in_split, f"[{lang}] Expected 5 Indoor / 0 Outdoor (100%), got {full_in_split}"

                    page.reload(wait_until="networkidle")
                    page.locator('[data-testid="hybrid-outdoor-picker"]').wait_for()
                    reloaded_split = page.locator('[data-testid="hybrid-split-summary"]').inner_text()
                    assert "5 Indoor · 0 Outdoor (100%" in reloaded_split, f"[{lang}] Expected persisted 100% indoor after reload, got {reloaded_split}"
                    check_layout_and_targets(page, f"E2E-10 Settings Reloaded {lang} {vp['width']}px")
                    ctx.close()

            finally:
                browser.close()

            assert len(console_errors) == 0, f"Console errors detected: {console_errors}"
            assert len(page_errors) == 0, f"Page errors detected: {page_errors}"
            print("test-e2e-playwright PASS (E2E-1..E2E-10 across VI/EN 390px & 1280px verified)")
    finally:
        try:
            os.killpg(os.getpgid(server.pid), signal.SIGTERM)
        except Exception:
            server.terminate()
        server.wait(timeout=5)


if __name__ == "__main__":
    run_e2e()
