import { AppStateData } from '../types';

export type SyncConnectionMode = 'checking' | 'backend-api' | 'offline-local';

function isStaticHostEnvironment(): boolean {
  if (typeof window === 'undefined') return true;
  const proto = window.location.protocol;
  const host = window.location.hostname;
  if (proto === 'file:') return true;
  if (host.endsWith('github.io') || host.endsWith('netlify.app') || host.endsWith('vercel.app')) {
    return true;
  }
  return false;
}

export async function syncInitialStateWithBackend(
  localFallback: AppStateData
): Promise<{ mode: SyncConnectionMode; state: AppStateData }> {
  if (isStaticHostEnvironment()) {
    return { mode: 'offline-local', state: localFallback };
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 1600);

  try {
    const healthRes = await fetch('/api/health', { signal: controller.signal });
    window.clearTimeout(timeout);
    if (!healthRes.ok) {
      return { mode: 'offline-local', state: localFallback };
    }

    const stateRes = await fetch('/api/state');
    if (!stateRes.ok) {
      return { mode: 'offline-local', state: localFallback };
    }

    const payload = (await stateRes.json()) as { ok: boolean; state: AppStateData | null };
    if (payload.ok && payload.state && Array.isArray(payload.state.audits)) {
      return { mode: 'backend-api', state: payload.state };
    }

    // Pierwsze uruchomienie backendu — inicjalizujemy bazę na dysku danymi lokalnymi
    await pushStateToBackend(localFallback);
    return { mode: 'backend-api', state: localFallback };
  } catch {
    window.clearTimeout(timeout);
    return { mode: 'offline-local', state: localFallback };
  }
}

export async function pushStateToBackend(state: AppStateData): Promise<boolean> {
  if (isStaticHostEnvironment()) return false;
  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function resetBackendDatabase(freshDemoState: AppStateData): Promise<void> {
  if (isStaticHostEnvironment()) return;
  try {
    await fetch('/api/reset', { method: 'DELETE' });
    await pushStateToBackend(freshDemoState);
  } catch {
    // Ignoruj w trybie offline
  }
}
