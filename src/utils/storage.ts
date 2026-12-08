import { AppStateData, AuditAnswer, CompletedAudit, PILLARS_5S, Pillar5S } from '../types';
import { createInitialDemoState } from '../data/demoData';

const STORAGE_KEY = 'kaizen_io_pwa_state_v1';
const LEGACY_STORAGE_KEY = 'linecheck_pwa_state_v1';

export function loadAppState(): AppStateData {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) {
        raw = legacy.replace(/LINECHECK/g, 'KAIZEN.IO').replace(/LineCheck/g, 'Kaizen.io');
        localStorage.setItem(STORAGE_KEY, raw);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
    }
    if (!raw) {
      const initial = createInitialDemoState();
      saveAppState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as AppStateData;
    if (!parsed || !Array.isArray(parsed.lines) || !Array.isArray(parsed.templates)) {
      const initial = createInitialDemoState();
      saveAppState(initial);
      return initial;
    }
    return parsed;
  } catch (err) {
    console.error('Błąd odczytu localStorage Kaizen.io:', err);
    return createInitialDemoState();
  }
}

export function saveAppState(state: AppStateData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.error('Błąd zapisu localStorage Kaizen.io (np. przekroczony limit pamięci):', err);
    return false;
  }
}

export function resetAppStateToDemo(): AppStateData {
  const initial = createInitialDemoState();
  saveAppState(initial);
  return initial;
}

export function calculateLiveScore(answers: Record<string, AuditAnswer>): {
  scorePercent: number;
  okCount: number;
  errorCount: number;
  naCount: number;
  evaluatedCount: number;
} {
  let okCount = 0;
  let errorCount = 0;
  let naCount = 0;

  Object.values(answers).forEach((ans) => {
    if (ans.status === 'OK') okCount += 1;
    else if (ans.status === 'ERROR') errorCount += 1;
    else if (ans.status === 'NA') naCount += 1;
  });

  const evaluatedCount = okCount + errorCount;
  const scorePercent = evaluatedCount === 0 ? 100 : Math.round((okCount / evaluatedCount) * 100);

  return {
    scorePercent,
    okCount,
    errorCount,
    naCount,
    evaluatedCount,
  };
}

export interface PillarBreakdown {
  pillar: Pillar5S;
  shortName: string;
  ok: number;
  error: number;
  na: number;
  percent: number;
}

export function calculatePillarBreakdown(answers: AuditAnswer[]): PillarBreakdown[] {
  return PILLARS_5S.map((pillar) => {
    const items = answers.filter((a) => a.pillar === pillar);
    const ok = items.filter((a) => a.status === 'OK').length;
    const error = items.filter((a) => a.status === 'ERROR').length;
    const na = items.filter((a) => a.status === 'NA').length;
    const denom = ok + error;
    const percent = denom === 0 ? 100 : Math.round((ok / denom) * 100);
    const shortName = pillar.replace(/\s*\([^)]*\)/, '');
    return {
      pillar,
      shortName,
      ok,
      error,
      na,
      percent,
    };
  });
}

export function getLineLatestStats(audits: CompletedAudit[], lineId: string) {
  const lineAudits = audits
    .filter((a) => a.lineId === lineId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const latest = lineAudits[0] ?? null;
  const avgScore =
    lineAudits.length > 0
      ? Math.round(lineAudits.reduce((acc, item) => acc + item.scorePercent, 0) / lineAudits.length)
      : null;

  return {
    latest,
    avgScore,
    auditCount: lineAudits.length,
  };
}
