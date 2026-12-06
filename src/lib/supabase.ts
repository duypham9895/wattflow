import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('http'),
);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        // Implicit flow avoids PKCE code_verifier loss across iOS PWA SFSafariViewController and email links.
        flowType: 'implicit',
      },
    });
  }
  return cachedClient;
}

export interface AuthProviderStatus {
  google: boolean | null;
  email: boolean | null;
  reachable: boolean;
}

let cachedProviderStatus: AuthProviderStatus | null = null;
let inFlightProviderStatus: Promise<AuthProviderStatus> | null = null;
let inFlightProviderSeq = 0;

export async function fetchAuthProviderStatus(options?: {
  forceRefresh?: boolean;
}): Promise<AuthProviderStatus> {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    return { google: false, email: false, reachable: false };
  }
  if (options?.forceRefresh) {
    cachedProviderStatus = null;
  } else if (cachedProviderStatus?.reachable) {
    return cachedProviderStatus;
  } else if (inFlightProviderStatus) {
    return inFlightProviderStatus;
  }

  const seq = ++inFlightProviderSeq;
  const run = (async (): Promise<AuthProviderStatus> => {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), 5000);
    try {
      const baseUrl = supabaseUrl.replace(/\/+$/, '');
      const resp = await fetch(`${baseUrl}/auth/v1/settings`, {
        headers: { apikey: supabaseAnonKey },
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!resp.ok) {
        return { google: null, email: null, reachable: false };
      }
      const json = (await resp.json()) as {
        external?: Record<string, unknown>;
      };
      const ext = json?.external;
      const status: AuthProviderStatus = {
        google: typeof ext?.google === 'boolean' ? ext.google : null,
        email: typeof ext?.email === 'boolean' ? ext.email : null,
        reachable: true,
      };
      if (inFlightProviderSeq === seq) {
        cachedProviderStatus = status;
      }
      return status;
    } catch {
      return { google: null, email: null, reachable: false };
    } finally {
      globalThis.clearTimeout(timer);
      if (inFlightProviderSeq === seq) {
        inFlightProviderStatus = null;
      }
    }
  })();

  inFlightProviderStatus = run;
  return run;
}
