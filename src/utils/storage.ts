import {
  AppStateData,
  AuditAnswer,
  AuditCategory,
  AuditTemplate,
  CompletedAudit,
  PILLARS_5S,
} from '../types';
import {
  createDefaultDashboardConfig,
  createDefaultSchedules,
  createInitialDemoState,
  createPreviousMonthDemoAudits,
  DEMO_TEMPLATES,
} from '../data/demoData';

const STORAGE_KEY = 'kaizen_io_pwa_state_v3';
const PREV_STORAGE_KEYS = [
  'kaizen_io_pwa_state_v2',
  'kaizen_io_pwa_state_v1',
  'linecheck_pwa_state_v1',
];

function normalizeTemplates(existing: AuditTemplate[]): AuditTemplate[] {
  const normalized = existing.map((tpl) => {
    const matchingDemo = DEMO_TEMPLATES.find((d) => d.id === tpl.id);
    const derivedCategories = Array.from(new Set(tpl.questions.map((q) => q.pillar)));
    return {
      ...tpl,
      shortTag: tpl.shortTag || matchingDemo?.shortTag || 'AUDYT',
      iconKey: tpl.iconKey || matchingDemo?.iconKey || 'custom',
      accentColor: tpl.accentColor || matchingDemo?.accentColor || 'amber',
      categories:
        tpl.categories && tpl.categories.length > 0
          ? tpl.categories
          : matchingDemo?.categories ||
            (derivedCategories.length > 0 ? derivedCategories : PILLARS_5S),
    };
  });

  DEMO_TEMPLATES.forEach((demoTpl) => {
    if (!normalized.some((t) => t.id === demoTpl.id)) {
      normalized.push(demoTpl);
    }
  });

  return normalized;
}

export function loadAppState(): AppStateData {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      for (const oldKey of PREV_STORAGE_KEYS) {
        const legacy = localStorage.getItem(oldKey);
        if (legacy) {
          raw = legacy.replace(/LINECHECK/g, 'KAIZEN.IO').replace(/LineCheck/g, 'Kaizen.io');
          localStorage.removeItem(oldKey);
          break;
        }
      }
    }

    if (!raw) {
      const initial = createInitialDemoState();
      saveAppState(initial);
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<AppStateData>;
    if (!parsed || !Array.isArray(parsed.lines) || !Array.isArray(parsed.templates)) {
      const initial = createInitialDemoState();
      saveAppState(initial);
      return initial;
    }

    const existingAudits = Array.isArray(parsed.audits) ? [...parsed.audits] : [];
    const companyName =
      parsed.settings?.companyName || 'Zakład Produkcyjny Alfa Sp. z o.o.';

    // Jeśli użytkownik miał starszy stan bez danych z poprzedniego miesiąca, dołączamy je bez utraty jego własnych audytów
    if (!existingAudits.some((a) => a.id.startsWith('audit-prev-'))) {
      const prevDemo = createPreviousMonthDemoAudits(companyName);
      prevDemo.forEach((pa) => {
        if (!existingAudits.some((e) => e.id === pa.id)) {
          existingAudits.push(pa);
        }
      });
    }

    const upgraded: AppStateData = {
      settings: parsed.settings || createInitialDemoState().settings,
      lines: parsed.lines,
      foremen: Array.isArray(parsed.foremen)
        ? parsed.foremen
        : createInitialDemoState().foremen,
      templates: normalizeTemplates(parsed.templates),
      audits: existingAudits.sort((a, b) => b.date.localeCompare(a.date)),
      schedules:
        Array.isArray(parsed.schedules) && parsed.schedules.length > 0
          ? parsed.schedules
          : createDefaultSchedules(),
      dashboardConfig: {
        ...createDefaultDashboardConfig(),
        ...(parsed.dashboardConfig || {}),
      },
    };

    saveAppState(upgraded);
    return upgraded;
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
  pillar: AuditCategory;
  shortName: string;
  ok: number;
  error: number;
  na: number;
  percent: number;
}

export function calculatePillarBreakdown(answers: AuditAnswer[]): PillarBreakdown[] {
  const uniqueCategories: string[] = [];
  answers.forEach((a) => {
    if (a.pillar && !uniqueCategories.includes(a.pillar)) {
      uniqueCategories.push(a.pillar);
    }
  });

  const categories = uniqueCategories.length > 0 ? uniqueCategories : PILLARS_5S;

  return categories.map((pillar) => {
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
