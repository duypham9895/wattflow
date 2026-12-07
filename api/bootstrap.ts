import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabaseAdmin, requireAuthUser, UnauthorizedError } from './_lib/supabaseAdmin.js';
import { dateDaysAgoIso } from './_lib/syncStore.js';

interface ProviderConnectionSummary {
  provider: string;
  auth_mode: string;
  external_athlete_id: string | null;
  last_synced_at: string | null;
}

function buildIntegrationsPayload(rows: ProviderConnectionSummary[]) {
  const byProvider = new Map<string, ProviderConnectionSummary>();
  for (const r of rows) byProvider.set(r.provider, r);
  const intervals = byProvider.get('intervals');
  const wahoo = byProvider.get('wahoo');
  const garmin = byProvider.get('garmin');

  return {
    intervals: {
      connected: Boolean(intervals),
      authMode: (intervals?.auth_mode as 'personal_token' | 'oauth2' | undefined) ?? null,
      externalAthleteId: intervals?.external_athlete_id ?? null,
      lastSyncedAt: intervals?.last_synced_at ?? null,
      oauthEnabled: Boolean(process.env.INTERVALS_CLIENT_ID && process.env.INTERVALS_CLIENT_SECRET),
    },
    wahoo: {
      connected: Boolean(wahoo),
      authMode: wahoo ? ('oauth2' as const) : null,
      externalAthleteId: wahoo?.external_athlete_id ?? null,
      lastSyncedAt: wahoo?.last_synced_at ?? null,
      oauthEnabled: Boolean(process.env.WAHOO_CLIENT_ID && process.env.WAHOO_CLIENT_SECRET),
    },
    garmin: {
      connected: Boolean(garmin),
      authMode: garmin ? ('oauth2' as const) : null,
      externalAthleteId: garmin?.external_athlete_id ?? null,
      lastSyncedAt: garmin?.last_synced_at ?? null,
      oauthEnabled: Boolean(process.env.GARMIN_CLIENT_ID && process.env.GARMIN_CLIENT_SECRET),
    },
  };
}

const DUY_SEED_EMAIL = 'duypham9895@gmail.com';
const DUY_SEED_NAME_VI = 'Nền tảng & Giảm cân 16 Tuần (Mùa 1)';
const DUY_SEED_NAME_EN = '16-Week Base & Sustainable Cut (Season 1)';
const DUY_SEED_START_DATE = '2026-12-07';

export function isEmptySwaps(raw: unknown): boolean {
  if (raw == null) return true;
  if (typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  const swappedPairs = obj.swappedPairs;
  const rainOverrides = obj.rainOverrides;
  const pairsEmpty =
    swappedPairs === undefined ||
    (Array.isArray(swappedPairs) && swappedPairs.length === 0);
  const rainEmpty =
    rainOverrides === undefined ||
    (typeof rainOverrides === 'object' &&
      rainOverrides !== null &&
      !Array.isArray(rainOverrides) &&
      Object.keys(rainOverrides).length === 0);
  const importedWorkouts = obj.importedWorkouts;
  const importedEmpty =
    importedWorkouts === undefined ||
    (typeof importedWorkouts === 'object' &&
      importedWorkouts !== null &&
      !Array.isArray(importedWorkouts) &&
      Object.keys(importedWorkouts).length === 0);
  return pairsEmpty && rainEmpty && importedEmpty;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await requireAuthUser(req);
    const admin = getSupabaseAdmin();
    const userEmail = (user.email ?? '').trim().toLowerCase();

    // Fast parallel fetch of all user state in a single hop
    const since180d = dateDaysAgoIso(180);
    const since60d = dateDaysAgoIso(60);
    const [
      profileRes,
      cyclesRes,
      logsRes,
      weightsRes,
      ftpsRes,
      stravaRes,
      activitiesRes,
      wellnessRes,
      providersRes,
    ] = await Promise.all([
      admin.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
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
      admin
        .from('ride_activities')
        .select('*')
        .eq('user_id', user.id)
        .gte('workout_date', since180d)
        .order('start_time_iso', { ascending: false })
        .limit(200),
      admin
        .from('wellness_logs')
        .select('*')
        .eq('user_id', user.id)
        .gte('log_date', since60d)
        .order('log_date', { ascending: true }),
      admin
        .from('provider_connections')
        .select('provider, auth_mode, external_athlete_id, last_synced_at')
        .eq('user_id', user.id),
    ]);

    if (profileRes.error) throw profileRes.error;
    if (cyclesRes.error) throw cyclesRes.error;
    if (logsRes.error) throw logsRes.error;
    if (weightsRes.error) throw weightsRes.error;
    if (ftpsRes.error) throw ftpsRes.error;
    if (stravaRes.error) throw stravaRes.error;
    // Gracefully tolerate un-migrated tables during rolling deploys
    const rideActivitiesData = activitiesRes.error ? [] : (activitiesRes.data ?? []);
    const wellnessLogsData = wellnessRes.error ? [] : (wellnessRes.data ?? []);
    const providerConnectionsData = providersRes.error
      ? []
      : ((providersRes.data ?? []) as ProviderConnectionSummary[]);

    let profileData = profileRes.data;
    let cyclesData = cyclesRes.data ?? [];
    let weightsData = weightsRes.data ?? [];
    const workoutLogsData = logsRes.data ?? [];

    // Zero-data-loss deduplication for empty Season 1 auto-seed clones (only when >1 cycle exists)
    if (userEmail === DUY_SEED_EMAIL && cyclesData.length > 1) {
      const duplicateSeeds = cyclesData.filter(
        (c) =>
          String(c.type) === 'base_cut_16w' &&
          String(c.start_date) === DUY_SEED_START_DATE &&
          String(c.name_vi) === DUY_SEED_NAME_VI &&
          String(c.status) === 'active' &&
          Number(c.start_weight) === 83 &&
          Number(c.target_weight) === 75,
      );

      if (duplicateSeeds.length > 1) {
        const logCounts = new Map<string, number>();
        for (const row of workoutLogsData) {
          const cid = String(row.cycle_id ?? '');
          if (cid) {
            logCounts.set(cid, (logCounts.get(cid) ?? 0) + 1);
          }
        }

        const sortedKeepers = [...duplicateSeeds].sort((a, b) => {
          const countDiff =
            (logCounts.get(String(b.id)) ?? 0) -
            (logCounts.get(String(a.id)) ?? 0);
          if (countDiff !== 0) return countDiff;

          const aHasSwaps = !isEmptySwaps(a.custom_swaps_json);
          const bHasSwaps = !isEmptySwaps(b.custom_swaps_json);
          if (aHasSwaps !== bHasSwaps) return aHasSwaps ? -1 : 1;

          const aIsCanonical = String(a.id) === String(user.id);
          const bIsCanonical = String(b.id) === String(user.id);
          if (aIsCanonical !== bIsCanonical) return aIsCanonical ? -1 : 1;

          return String(a.created_at ?? '').localeCompare(
            String(b.created_at ?? ''),
          );
        });

        const keeperId = String(sortedKeepers[0].id);
        const removableIds = duplicateSeeds
          .filter(
            (c) =>
              String(c.id) !== keeperId &&
              (logCounts.get(String(c.id)) ?? 0) === 0 &&
              isEmptySwaps(c.custom_swaps_json),
          )
          .map((c) => String(c.id));

        if (removableIds.length > 0) {
          const { error: cleanupErr } = await admin
            .from('cycles')
            .delete()
            .eq('user_id', user.id)
            .in('id', removableIds);
          if (cleanupErr) throw cleanupErr;
          const removableSet = new Set(removableIds);
          cyclesData = cyclesData.filter((c) => !removableSet.has(String(c.id)));
        }
      }
    }

    const stravaOAuthEnabled = Boolean(
      process.env.STRAVA_CLIENT_ID &&
        process.env.STRAVA_CLIENT_SECRET &&
        (process.env.STRAVA_STATE_SECRET || process.env.INTEGRATION_TOKEN_SECRET || '').length >=
          16 &&
        process.env.APP_BASE_URL,
    );

    const needsDuySeed =
      userEmail === DUY_SEED_EMAIL && cyclesData.length === 0;

    if (!needsDuySeed && profileData) {
      return res.status(200).json({
        profile: profileData,
        cycles: cyclesData,
        workoutLogs: workoutLogsData,
        weightLogs: weightsData,
        ftpLogs: ftpsRes.data ?? [],
        rideActivities: rideActivitiesData,
        wellnessLogs: wellnessLogsData,
        integrations: buildIntegrationsPayload(providerConnectionsData),
        stravaConnected: Boolean(stravaRes.data?.strava_athlete_id),
        stravaLastSyncedAt: stravaRes.data?.last_synced_at ?? null,
        stravaOAuthEnabled,
      });
    }

    if (needsDuySeed) {
      const [profileUpsertRes, weightUpsertRes, cycleUpsertRes] =
        await Promise.all([
          admin.from('profiles').upsert(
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
          ),
          admin.from('weight_logs').upsert(
            {
              user_id: user.id,
              log_date: DUY_SEED_START_DATE,
              weight_kg: 83.0,
            },
            { onConflict: 'user_id,log_date' },
          ),
          admin.from('cycles').upsert(
            {
              id: user.id,
              user_id: user.id,
              name_vi: DUY_SEED_NAME_VI,
              name_en: DUY_SEED_NAME_EN,
              type: 'base_cut_16w',
              start_date: DUY_SEED_START_DATE,
              total_weeks: 16,
              is_repeating: false,
              start_weight: 83.0,
              target_weight: 75.0,
              status: 'active',
              custom_swaps_json: { swappedPairs: [], rainOverrides: {} },
            },
            { onConflict: 'id', ignoreDuplicates: true },
          ),
        ]);

      if (profileUpsertRes.error) throw profileUpsertRes.error;
      if (weightUpsertRes.error) throw weightUpsertRes.error;
      if (cycleUpsertRes.error) throw cycleUpsertRes.error;

      const [seededProfile, seededCycles, seededWeights] = await Promise.all([
        admin.from('profiles').select('*').eq('user_id', user.id).single(),
        admin
          .from('cycles')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true }),
        admin
          .from('weight_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('log_date', { ascending: true }),
      ]);

      if (seededProfile.error) throw seededProfile.error;
      if (seededCycles.error) throw seededCycles.error;
      if (seededWeights.error) throw seededWeights.error;
      profileData = seededProfile.data;
      cyclesData = seededCycles.data ?? cyclesData;
      weightsData = seededWeights.data ?? weightsData;
    } else if (!profileData) {
      const { error: profileEnsureErr } = await admin.from('profiles').upsert(
        {
          user_id: user.id,
          email: userEmail || null,
          onboarded: false,
        },
        { onConflict: 'user_id', ignoreDuplicates: true },
      );
      if (profileEnsureErr) throw profileEnsureErr;

      const seededProfile = await admin
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      if (seededProfile.error) throw seededProfile.error;
      profileData = seededProfile.data;
    }

    return res.status(200).json({
      profile: profileData,
      cycles: cyclesData,
      workoutLogs: logsRes.data ?? [],
      weightLogs: weightsData,
      ftpLogs: ftpsRes.data ?? [],
      rideActivities: rideActivitiesData,
      wellnessLogs: wellnessLogsData,
      integrations: buildIntegrationsPayload(providerConnectionsData),
      stravaConnected: Boolean(stravaRes.data?.strava_athlete_id),
      stravaLastSyncedAt: stravaRes.data?.last_synced_at ?? null,
      stravaOAuthEnabled,
    });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return res.status(401).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Bootstrap failed' });
  }
}
