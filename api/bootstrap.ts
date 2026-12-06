import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabaseAdmin, requireAuthUser, UnauthorizedError } from './_lib/supabaseAdmin.js';

const DUY_SEED_EMAIL = 'duypham9895@gmail.com';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await requireAuthUser(req);
    const admin = getSupabaseAdmin();
    const userEmail = (user.email ?? '').trim().toLowerCase();

    // Check existing cycles (idempotent auto-seed guard)
    const { data: existingCycles, error: cyclesErr } = await admin
      .from('cycles')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });

    if (cyclesErr) throw cyclesErr;

    if (userEmail === DUY_SEED_EMAIL && (!existingCycles || existingCycles.length === 0)) {
      const { error: profileUpsertErr } = await admin.from('profiles').upsert(
        {
          user_id: user.id,
          email: DUY_SEED_EMAIL,
          gender: 'male',
          height_cm: 175,
          birth_year: 1999,
          max_hr: 191,
          sensor_tier: 'power',
          ride_mode: 'hybrid',
          indoor_app: 'MyWhoosh',
          bike_info: 'Marin Nicasio 2 (2026) GRX 2x10',
          trainer_info: 'ThinkRider X2Max',
          computer_info: 'Magene C606 V2',
          weekly_days_json: [1, 2, 4, 6, 7],
          cluster_hybrid: true,
          preferred_lang: 'vi',
          onboarded: true,
        },
        { onConflict: 'user_id', ignoreDuplicates: true },
      );
      if (profileUpsertErr) throw profileUpsertErr;

      const { error: weightUpsertErr } = await admin.from('weight_logs').upsert(
        {
          user_id: user.id,
          log_date: '2026-12-07',
          weight_kg: 83.0,
        },
        { onConflict: 'user_id,log_date' },
      );
      if (weightUpsertErr) throw weightUpsertErr;

      const { error: cycleUpsertErr } = await admin.from('cycles').upsert(
        {
          id: user.id,
          user_id: user.id,
          name_vi: 'Nền tảng & Giảm cân 16 Tuần (Mùa 1)',
          name_en: '16-Week Base & Sustainable Cut (Season 1)',
          type: 'base_cut_16w',
          start_date: '2026-12-07',
          total_weeks: 16,
          is_repeating: false,
          start_weight: 83.0,
          target_weight: 75.0,
          status: 'active',
          custom_swaps_json: { swappedPairs: [], rainOverrides: {} },
        },
        { onConflict: 'id', ignoreDuplicates: true },
      );
      if (cycleUpsertErr) throw cycleUpsertErr;
    } else {
      const { error: profileEnsureErr } = await admin.from('profiles').upsert(
        {
          user_id: user.id,
          email: userEmail || null,
          onboarded: false,
        },
        { onConflict: 'user_id', ignoreDuplicates: true },
      );
      if (profileEnsureErr) throw profileEnsureErr;
    }

    // Fetch full hydrated state safely
    const [profileRes, cyclesRes, logsRes, weightsRes, ftpsRes, stravaRes] =
      await Promise.all([
        admin.from('profiles').select('*').eq('user_id', user.id).single(),
        admin
          .from('cycles')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true }),
        admin
          .from('workout_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('workout_date', { ascending: true }),
        admin
          .from('weight_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('log_date', { ascending: true }),
        admin
          .from('ftp_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('log_date', { ascending: true }),
        admin
          .from('strava_connections')
          .select('strava_athlete_id, last_synced_at')
          .eq('user_id', user.id)
          .maybeSingle(),
      ]);

    if (profileRes.error) throw profileRes.error;
    if (cyclesRes.error) throw cyclesRes.error;
    if (logsRes.error) throw logsRes.error;
    if (weightsRes.error) throw weightsRes.error;
    if (ftpsRes.error) throw ftpsRes.error;
    if (stravaRes.error) throw stravaRes.error;

    return res.status(200).json({
      profile: profileRes.data,
      cycles: cyclesRes.data ?? [],
      workoutLogs: logsRes.data ?? [],
      weightLogs: weightsRes.data ?? [],
      ftpLogs: ftpsRes.data ?? [],
      stravaConnected: Boolean(stravaRes.data?.strava_athlete_id),
      stravaLastSyncedAt: stravaRes.data?.last_synced_at ?? null,
    });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return res.status(401).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Bootstrap failed' });
  }
}
