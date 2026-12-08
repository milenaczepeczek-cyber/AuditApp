import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Briefcase,
  Check,
  Edit3,
  Eye,
  FilePlus2,
  FileText,
  Filter,
  HardHat,
  Loader2,
  PieChart,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  AppStateData,
  CompletedAudit,
  DashboardWidgetConfig,
  SHIFTS,
  ShiftType,
} from '../types';
import { generateExecutivePdf, generateForemanPdf } from '../utils/pdfGenerator';
import { POLISH_MONTHS } from '../utils/calendarHelpers';
import { toISODateInput } from '../utils/dateHelpers';

type PeriodKey = 'prev_month' | 'current_month' | 'last_90_days' | 'all';

interface HistoryScreenProps {
  data: AppStateData;
  onSelectAudit: (audit: CompletedAudit) => void;
  onUpdateData: (updater: (prev: AppStateData) => AppStateData) => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  data,
  onSelectAudit,
  onUpdateData,
}) => {
  const { audits, lines, foremen, templates, settings, dashboardConfig } = data;

  const [period, setPeriod] = useState<PeriodKey>(
    dashboardConfig.defaultPeriod || 'prev_month'
  );
  const [selectedLineFilter, setSelectedLineFilter] = useState<string>('ALL');
  const [selectedTemplateFilter, setSelectedTemplateFilter] = useState<string>('ALL');
  const [busyPdfKey, setBusyPdfKey] = useState<string | null>(null);

  // Tryb personalizacji dashboardu
  const [isCustomizing, setIsCustomizing] = useState<boolean>(false);
  const [isEditingNote, setIsEditingNote] = useState<boolean>(false);
  const [noteTitleDraft, setNoteTitleDraft] = useState<string>(
    dashboardConfig.executiveNoteTitle
  );
  const [noteContentDraft, setNoteContentDraft] = useState<string>(
    dashboardConfig.executiveNoteContent
  );

  // Modal edycji / ręcznego dodawania rekordu audytu
  const [editingAudit, setEditingAudit] = useState<CompletedAudit | null>(null);
  const [isAddingManual, setIsAddingManual] = useState<boolean>(false);

  // Pola formularza edycji / dodawania audytu
  const [formDate, setFormDate] = useState<string>(toISODateInput(new Date()));
  const [formLineId, setFormLineId] = useState<string>(lines[0]?.id || '');
  const [formTemplateId, setFormTemplateId] = useState<string>(templates[0]?.id || '');
  const [formForemanId, setFormForemanId] = useState<string>(foremen[0]?.id || '');
  const [formShift, setFormShift] = useState<ShiftType>('Zmiana I');
  const [formAuditor, setFormAuditor] = useState<string>(settings.defaultAuditorName);
  const [formScore, setFormScore] = useState<number>(88);
  const [formErrors, setFormErrors] = useState<number>(1);

  // Obliczenie nazw bieżącego i poprzedniego miesiąca
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0..11
  const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth();

  const currentMonthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
  const prevMonthPrefix = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}`;

  const prevMonthLabel = `${POLISH_MONTHS[prevMonth]} ${prevYear}`;
  const currentMonthLabel = `${POLISH_MONTHS[currentMonth]} ${currentYear}`;

  const matchesPeriod = (dateShort: string, p: PeriodKey): boolean => {
    if (p === 'all') return true;
    if (p === 'prev_month') return dateShort.startsWith(prevMonthPrefix);
    if (p === 'current_month') return dateShort.startsWith(currentMonthPrefix);
    // last_90_days
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);
    return dateShort >= toISODateInput(cutoff);
  };

  const filteredAudits = useMemo(() => {
    return audits
      .filter((a) => matchesPeriod(a.dateShort, period))
      .filter((a) => (selectedLineFilter === 'ALL' ? true : a.lineId === selectedLineFilter))
      .filter((a) =>
        selectedTemplateFilter === 'ALL' ? true : a.templateId === selectedTemplateFilter
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [audits, period, selectedLineFilter, selectedTemplateFilter, prevMonthPrefix, currentMonthPrefix]);

  // Porównanie średniej z poprzednim okresem referencyjnym
  const comparisonStats = useMemo(() => {
    const prevAudits = audits.filter((a) => a.dateShort.startsWith(prevMonthPrefix));
    const currAudits = audits.filter((a) => a.dateShort.startsWith(currentMonthPrefix));
    const prevAvg =
      prevAudits.length > 0
        ? Math.round(prevAudits.reduce((s, a) => s + a.scorePercent, 0) / prevAudits.length)
        : null;
    const currAvg =
      currAudits.length > 0
        ? Math.round(currAudits.reduce((s, a) => s + a.scorePercent, 0) / currAudits.length)
        : null;
    return { prevAvg, currAvg, prevCount: prevAudits.length, currCount: currAudits.length };
  }, [audits, prevMonthPrefix, currentMonthPrefix]);

  const kpiSummary = useMemo(() => {
    const count = filteredAudits.length;
    const avgScore =
      count > 0
        ? Math.round(filteredAudits.reduce((s, a) => s + a.scorePercent, 0) / count)
        : 0;
    const totalErrors = filteredAudits.reduce((s, a) => s + a.errorCount, 0);
    const criticalErrors = filteredAudits.reduce(
      (s, a) =>
        s + a.answers.filter((ans) => ans.status === 'ERROR' && ans.priority === 'CRITICAL').length,
      0
    );

    // Najlepsza linia w wybranym okresie
    let bestLineName = '—';
    let bestLineAvg = -1;
    lines.forEach((line) => {
      const la = filteredAudits.filter((a) => a.lineId === line.id);
      if (la.length > 0) {
        const avg = Math.round(la.reduce((s, a) => s + a.scorePercent, 0) / la.length);
        if (avg > bestLineAvg) {
          bestLineAvg = avg;
          bestLineName = line.name;
        }
      }
    });

    let deltaVsOther: number | null = null;
    if (
      period === 'current_month' &&
      comparisonStats.currAvg !== null &&
      comparisonStats.prevAvg !== null
    ) {
      deltaVsOther = comparisonStats.currAvg - comparisonStats.prevAvg;
    } else if (period === 'prev_month' && comparisonStats.prevAvg !== null) {
      deltaVsOther = comparisonStats.prevAvg - settings.targetScorePercent;
    }

    return {
      count,
      avgScore,
      totalErrors,
      criticalErrors,
      bestLineName,
      bestLineAvg,
      deltaVsOther,
    };
  }, [filteredAudits, lines, period, comparisonStats, settings.targetScorePercent]);

  // Dane wykresu głównego
  const chartAudits = useMemo(() => {
    return [...filteredAudits].reverse().slice(-14);
  }, [filteredAudits]);

  // Dane do wykresu kołowego (Donut) wg rodzaju audytu + struktury priorytetów usterek
  const donutBreakdown = useMemo(() => {
    const palette = ['#10B981', '#F59E0B', '#38BDF8', '#A78BFA', '#FB7185'];
    const countsByTpl = templates
      .map((tpl, idx) => {
        const cnt = filteredAudits.filter((a) => a.templateId === tpl.id).length;
        return {
          id: tpl.id,
          name: tpl.shortTag || tpl.name,
          fullName: tpl.name,
          count: cnt,
          color: palette[idx % palette.length],
        };
      })
      .filter((item) => item.count > 0);

    const total = countsByTpl.reduce((s, i) => s + i.count, 0);

    let critical = 0;
    let medium = 0;
    let low = 0;
    filteredAudits.forEach((a) => {
      a.answers
        .filter((ans) => ans.status === 'ERROR')
        .forEach((err) => {
          if (err.priority === 'CRITICAL') critical += 1;
          else if (err.priority === 'MEDIUM') medium += 1;
          else low += 1;
        });
    });

    return { items: countsByTpl, total, severities: { critical, medium, low } };
  }, [filteredAudits, templates]);

  // Ranking linii w wybranym okresie
  const lineRanking = useMemo(() => {
    const items = lines.map((line) => {
      const lineAudits = filteredAudits.filter((a) => a.lineId === line.id);
      const avgScore =
        lineAudits.length > 0
          ? Math.round(
              lineAudits.reduce((sum, item) => sum + item.scorePercent, 0) / lineAudits.length
            )
          : 0;
      const defectsSum = lineAudits.reduce((sum, item) => sum + item.errorCount, 0);
      return {
        line,
        avgScore,
        count: lineAudits.length,
        defectsSum,
      };
    });

    return items.sort((a, b) => {
      if (b.count === 0 && a.count > 0) return -1;
      if (a.count === 0 && b.count > 0) return 1;
      return b.avgScore - a.avgScore;
    });
  }, [lines, filteredAudits]);

  const updateDashboardPatch = (patch: Partial<DashboardWidgetConfig>) => {
    onUpdateData((prev) => ({
      ...prev,
      dashboardConfig: {
        ...prev.dashboardConfig,
        ...patch,
      },
    }));
  };

  const handleSaveExecutiveNote = () => {
    updateDashboardPatch({
      executiveNoteTitle: noteTitleDraft.trim() || 'Podsumowanie Zarządcze Miesiąca',
      executiveNoteContent: noteContentDraft.trim(),
    });
    setIsEditingNote(false);
  };

  const openEditAuditModal = (audit: CompletedAudit) => {
    setEditingAudit(audit);
    setIsAddingManual(false);
    setFormDate(audit.dateShort);
    setFormLineId(audit.lineId);
    setFormTemplateId(audit.templateId);
    setFormForemanId(audit.foremanId);
    setFormShift(audit.shift);
    setFormAuditor(audit.auditorName);
    setFormScore(audit.scorePercent);
    setFormErrors(audit.errorCount);
  };

  const openAddManualModal = () => {
    const defaultDate =
      period === 'prev_month'
        ? `${prevMonthPrefix}-18`
        : toISODateInput(new Date());
    setEditingAudit(null);
    setIsAddingManual(true);
    setFormDate(defaultDate);
    setFormLineId(lines[0]?.id || '');
    setFormTemplateId(templates[0]?.id || '');
    setFormForemanId(foremen[0]?.id || '');
    setFormShift('Zmiana I');
    setFormAuditor(settings.defaultAuditorName);
    setFormScore(88);
    setFormErrors(1);
  };

  const handleSaveAuditRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const line = lines.find((l) => l.id === formLineId) || lines[0];
    const tpl = templates.find((t) => t.id === formTemplateId) || templates[0];
    const foreman = foremen.find((f) => f.id === formForemanId) || foremen[0];
    if (!line || !tpl || !foreman) return;

    const clampedScore = Math.max(0, Math.min(100, Math.round(Number(formScore) || 0)));
    const clampedErrors = Math.max(0, Math.round(Number(formErrors) || 0));

    if (editingAudit) {
      onUpdateData((prev) => ({
        ...prev,
        audits: prev.audits
          .map((a) =>
            a.id === editingAudit.id
              ? {
                  ...a,
                  dateShort: formDate,
                  date: `${formDate} ${a.date.split(' ')[1] || '09:30'}`,
                  lineId: line.id,
                  lineName: line.name,
                  templateId: tpl.id,
                  templateName: tpl.name,
                  foremanId: foreman.id,
                  foremanName: foreman.name,
                  shift: formShift,
                  auditorName: formAuditor.trim() || settings.defaultAuditorName,
                  scorePercent: clampedScore,
                  errorCount: clampedErrors,
                }
              : a
          )
          .sort((a, b) => b.date.localeCompare(a.date)),
      }));
      setEditingAudit(null);
    } else if (isAddingManual) {
      const totalQ = tpl.questions.length;
      const errCnt = Math.min(totalQ, clampedErrors);
      const okCnt = Math.max(0, totalQ - errCnt);
      const generatedAnswers = tpl.questions.map((q, idx) => ({
        questionId: q.id,
        pillar: q.pillar,
        questionText: q.text,
        status: (idx < errCnt ? 'ERROR' : 'OK') as 'OK' | 'ERROR',
        priority: idx === 0 && errCnt > 0 ? ('MEDIUM' as const) : undefined,
        kaizenNote:
          idx < errCnt
            ? 'Wpis archiwalny dodany w panelu Dashboard — wdrożono działania korygujące.'
            : undefined,
        dueDate: idx < errCnt ? formDate : undefined,
      }));

      const created: CompletedAudit = {
        id: `aud-manual-${Date.now().toString(36)}`,
        date: `${formDate} 10:00`,
        dateShort: formDate,
        companyName: settings.companyName,
        lineId: line.id,
        lineName: line.name,
        shift: formShift,
        foremanId: foreman.id,
        foremanName: foreman.name,
        templateId: tpl.id,
        templateName: tpl.name,
        auditorName: formAuditor.trim() || settings.defaultAuditorName,
        scorePercent: clampedScore,
        okCount: okCnt,
        errorCount: errCnt,
        naCount: 0,
        answers: generatedAnswers,
      };

      onUpdateData((prev) => ({
        ...prev,
        audits: [created, ...prev.audits].sort((a, b) => b.date.localeCompare(a.date)),
      }));
      setIsAddingManual(false);
    }
  };

  const handleDeleteAudit = (auditId: string) => {
    if (!window.confirm('Czy na pewno usunąć ten rekord audytu z historii i dashboardów?')) return;
    onUpdateData((prev) => ({
      ...prev,
      audits: prev.audits.filter((a) => a.id !== auditId),
    }));
  };

  const handleExecPdf = async (audit: CompletedAudit) => {
    const key = `exec-${audit.id}`;
    setBusyPdfKey(key);
    try {
      await generateExecutivePdf(audit, lines, audits, settings.companyName);
    } finally {
      setBusyPdfKey(null);
    }
  };

  const handleForemanPdf = async (audit: CompletedAudit) => {
    const key = `foreman-${audit.id}`;
    setBusyPdfKey(key);
    try {
      await generateForemanPdf(audit, settings.companyName);
    } finally {
      setBusyPdfKey(null);
    }
  };

  // Wymiary wykresu SVG
  const svgW = 720;
  const svgH = 255;
  const padLeft = 46;
  const padRight = 28;
  const padTop = 28;
  const padBottom = 52;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;

  const yForScore = (score: number) => {
    const clamped = Math.max(0, Math.min(100, score));
    return padTop + plotH - (clamped / 100) * plotH;
  };

  const xForIndex = (idx: number, total: number) => {
    if (total <= 1) return padLeft + plotW / 2;
    const step = plotW / total;
    return padLeft + step * idx + step / 2;
  };

  const polylinePoints = chartAudits
    .map((a, idx) => `${xForIndex(idx, chartAudits.length)},${yForScore(a.scorePercent)}`)
    .join(' ');

  const areaPath =
    chartAudits.length > 1
      ? `M ${xForIndex(0, chartAudits.length)},${padTop + plotH} ` +
        chartAudits
          .map(
            (a, idx) =>
              `L ${xForIndex(idx, chartAudits.length)},${yForScore(a.scorePercent)}`
          )
          .join(' ') +
        ` L ${xForIndex(chartAudits.length - 1, chartAudits.length)},${padTop + plotH} Z`
      : '';

  const targetY = yForScore(settings.targetScorePercent);

  // Obliczenie segmentów koła Donut SVG
  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let cumulativeFraction = 0;

  return (
    <div className="space-y-6 pb-8">
      {/* NAGŁÓWEK DASHBOARDÓW + PRZEŁĄCZNIK OKRESÓW + EDYCJA DASHBOARDU */}
      <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
              Kaizen<span className="lowercase">.io</span> • Executive BI & Archiwum
            </span>
            <h1 className="text-2xl font-black text-white tracking-tight mt-0.5">
              Dashboardy Jakości i Wyniki Miesiąca
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddManualModal}
              className="h-10 px-3.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 font-extrabold text-xs inline-flex items-center gap-1.5 transition"
            >
              <FilePlus2 className="w-4 h-4 text-emerald-400" />
              <span>+ Dopisz audyt</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCustomizing((v) => !v)}
              className={`h-10 px-4 rounded-xl font-black text-xs inline-flex items-center gap-1.5 border transition ${
                isCustomizing
                  ? 'bg-amber-400 text-zinc-950 border-amber-400'
                  : 'bg-zinc-950 hover:bg-zinc-800 text-amber-400 border-amber-500/40'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{isCustomizing ? 'Zamknij edycję' : 'Edytuj Dashboard'}</span>
            </button>
          </div>
        </div>

        {/* Pigułki wyboru okresu (Poprzedni miesiąc na pierwszym miejscu!) + Filtry */}
        <div className="pt-2 border-t border-zinc-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'prev_month' as PeriodKey, label: `Poprzedni miesiąc (${prevMonthLabel})` },
                { id: 'current_month' as PeriodKey, label: `Bieżący (${currentMonthLabel})` },
                { id: 'last_90_days' as PeriodKey, label: 'Ostatnie 90 dni' },
                { id: 'all' as PeriodKey, label: 'Cała historia' },
              ] as const
            ).map((tab) => {
              const active = period === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPeriod(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition border ${
                    active
                      ? 'bg-amber-400 text-zinc-950 border-amber-400 shadow-md shadow-amber-500/15'
                      : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-4 h-4 text-amber-400 shrink-0 hidden sm:block" />
            <select
              value={selectedLineFilter}
              onChange={(e) => setSelectedLineFilter(e.target.value)}
              className="h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-extrabold text-white"
            >
              <option value="ALL">Wszystkie linie</option>
              {lines.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>

            <select
              value={selectedTemplateFilter}
              onChange={(e) => setSelectedTemplateFilter(e.target.value)}
              className="h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-extrabold text-white"
            >
              <option value="ALL">Wszystkie rodzaje</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.shortTag}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* PANEL EDYCJI / PERSONALIZACJI DASHBOARDU */}
        {isCustomizing && (
          <div className="mt-3 p-4 rounded-2xl bg-zinc-950 border border-amber-500/40 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                Konfigurator Widżetów i Celów Dashboardu
              </span>
              <span className="text-[11px] text-zinc-400">Zmiany zapisują się od razu</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs font-bold">
              {(
                [
                  { key: 'showKpiCards' as const, label: 'Kafelki KPI' },
                  { key: 'showExecutiveNote' as const, label: 'Notatka Miesiąca' },
                  { key: 'showTrendChart' as const, label: 'Wykres Trendu' },
                  { key: 'showCategoryDonut' as const, label: 'Struktura Donut' },
                  { key: 'showLineRanking' as const, label: 'Ranking Linii' },
                ] as const
              ).map((w) => (
                <label
                  key={w.key}
                  className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-zinc-200">{w.label}</span>
                  <input
                    type="checkbox"
                    checked={dashboardConfig[w.key]}
                    onChange={(e) => updateDashboardPatch({ [w.key]: e.target.checked })}
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-800">
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-zinc-400 mb-1">
                  Styl głównego wykresu
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateDashboardPatch({ chartStyle: 'area' })}
                    className={`py-2 rounded-xl text-xs font-black border ${
                      dashboardConfig.chartStyle === 'area'
                        ? 'bg-amber-400 text-zinc-950 border-amber-400'
                        : 'bg-zinc-900 text-zinc-300 border-zinc-800'
                    }`}
                  >
                    Obszarowy
                  </button>
                  <button
                    type="button"
                    onClick={() => updateDashboardPatch({ chartStyle: 'bar' })}
                    className={`py-2 rounded-xl text-xs font-black border ${
                      dashboardConfig.chartStyle === 'bar'
                        ? 'bg-amber-400 text-zinc-950 border-amber-400'
                        : 'bg-zinc-900 text-zinc-300 border-zinc-800'
                    }`}
                  >
                    Słupkowy
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase text-zinc-400 mb-1">
                  Próg celu na wykresach (%)
                </label>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={settings.targetScorePercent}
                  onChange={(e) =>
                    onUpdateData((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        targetScorePercent: Math.min(
                          100,
                          Math.max(50, Number(e.target.value) || 85)
                        ),
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-black text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase text-zinc-400 mb-1">
                  Domyślny okres po otwarciu
                </label>
                <select
                  value={dashboardConfig.defaultPeriod}
                  onChange={(e) => {
                    const val = e.target.value as PeriodKey;
                    updateDashboardPatch({ defaultPeriod: val });
                    setPeriod(val);
                  }}
                  className="w-full h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-bold text-white"
                >
                  <option value="prev_month">Poprzedni miesiąc</option>
                  <option value="current_month">Bieżący miesiąc</option>
                  <option value="last_90_days">Ostatnie 90 dni</option>
                  <option value="all">Cała historia</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* WIDŻET 1: 4 KAFELKI KPI Z PORÓWNANIEM */}
      {dashboardConfig.showKpiCards && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-4 sm:p-5 shadow-xl">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">
              Średni wynik okresu
            </span>
            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-3xl sm:text-4xl font-black text-white">
                {kpiSummary.count > 0 ? `${kpiSummary.avgScore}%` : '—'}
              </span>
              {kpiSummary.deltaVsOther !== null && kpiSummary.count > 0 && (
                <span
                  className={`text-xs font-black px-2 py-0.5 rounded-full ${
                    kpiSummary.deltaVsOther >= 0
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {kpiSummary.deltaVsOther >= 0
                    ? `+${kpiSummary.deltaVsOther}%`
                    : `${kpiSummary.deltaVsOther}%`}
                </span>
              )}
            </div>
            <p className="text-[11px] font-semibold text-zinc-400 mt-1">
              Cel zakładu: {settings.targetScorePercent}%
            </p>
          </div>

          <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-4 sm:p-5 shadow-xl">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">
              Wykonane audyty
            </span>
            <div className="text-3xl sm:text-4xl font-black text-amber-400 mt-1.5">
              {kpiSummary.count}
            </div>
            <p className="text-[11px] font-semibold text-zinc-400 mt-1">
              Poprz. mies.: {comparisonStats.prevCount} • Bieżący: {comparisonStats.currCount}
            </p>
          </div>

          <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-4 sm:p-5 shadow-xl">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">
              Wykryte usterki
            </span>
            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-3xl sm:text-4xl font-black text-rose-400">
                {kpiSummary.totalErrors}
              </span>
              {kpiSummary.criticalErrors > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                  {kpiSummary.criticalErrors} BHP
                </span>
              )}
            </div>
            <p className="text-[11px] font-semibold text-zinc-400 mt-1">
              Wszystkie objęte planem Kaizen
            </p>
          </div>

          <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-4 sm:p-5 shadow-xl">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">
              Lider jakości okresu
            </span>
            <div className="text-base sm:text-lg font-black text-emerald-400 mt-2 truncate">
              {kpiSummary.bestLineName}
            </div>
            <p className="text-[11px] font-semibold text-zinc-400 mt-1">
              {kpiSummary.bestLineAvg >= 0
                ? `Średni wynik linii: ${kpiSummary.bestLineAvg}%`
                : 'Brak danych w okresie'}
            </p>
          </div>
        </section>
      )}

      {/* WIDŻET 2: EDYTOWALNA NOTATKA ZARZĄDCZA MIESIĄCA */}
      {dashboardConfig.showExecutiveNote && (
        <section className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-400" />
              <h2 className="text-sm sm:text-base font-black text-white">
                {dashboardConfig.executiveNoteTitle}
              </h2>
            </div>

            {!isEditingNote ? (
              <button
                type="button"
                onClick={() => {
                  setNoteTitleDraft(dashboardConfig.executiveNoteTitle);
                  setNoteContentDraft(dashboardConfig.executiveNoteContent);
                  setIsEditingNote(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-400 border border-zinc-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edytuj podsumowanie</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingNote(false)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold"
                >
                  Anuluj
                </button>
                <button
                  type="button"
                  onClick={handleSaveExecutiveNote}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black inline-flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Zapisz</span>
                </button>
              </div>
            )}
          </div>

          {!isEditingNote ? (
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-medium">
              {dashboardConfig.executiveNoteContent}
            </p>
          ) : (
            <div className="space-y-2.5">
              <input
                type="text"
                value={noteTitleDraft}
                onChange={(e) => setNoteTitleDraft(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-black text-white"
              />
              <textarea
                rows={3}
                value={noteContentDraft}
                onChange={(e) => setNoteContentDraft(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-medium text-zinc-200"
              />
            </div>
          )}
        </section>
      )}

      {/* WIDŻET 3 + 4: WYKRES TRENDU + DONUT STRUKTURY AUDYTÓW I USTEREK */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {dashboardConfig.showTrendChart && (
          <section
            className={`${
              dashboardConfig.showCategoryDonut ? 'lg:col-span-2' : 'lg:col-span-3'
            } bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl space-y-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-400" />
                <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Trend Wyników w Wybranym Okresie
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateDashboardPatch({
                      chartStyle: dashboardConfig.chartStyle === 'area' ? 'bar' : 'area',
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-extrabold text-amber-400 transition"
                >
                  Widok: {dashboardConfig.chartStyle === 'area' ? 'Obszarowy' : 'Słupkowy'}
                </button>
              </div>
            </div>

            {chartAudits.length === 0 ? (
              <div className="p-8 text-center text-sm font-bold text-zinc-400 bg-zinc-950 rounded-2xl border border-zinc-800">
                Brak audytów w wybranym okresie — przełącz okres wyżej lub kliknij „+ Dopisz audyt”.
              </div>
            ) : (
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full min-w-[500px] h-auto select-none"
                  role="img"
                  aria-label="Wykres wyników audytów"
                >
                  <defs>
                    <linearGradient id="kaizenAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.38" />
                      <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {[0, 25, 50, 75, 100].map((val) => {
                    const y = yForScore(val);
                    return (
                      <g key={val}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={svgW - padRight}
                          y2={y}
                          stroke="#27272A"
                          strokeWidth="1"
                        />
                        <text
                          x={padLeft - 8}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="11"
                          fontWeight="700"
                          fill="#A1A1AA"
                        >
                          {val}%
                        </text>
                      </g>
                    );
                  })}

                  <line
                    x1={padLeft}
                    y1={targetY}
                    x2={svgW - padRight}
                    y2={targetY}
                    stroke="#34D399"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />

                  {dashboardConfig.chartStyle === 'area' && areaPath && (
                    <path d={areaPath} fill="url(#kaizenAreaGrad)" />
                  )}

                  {dashboardConfig.chartStyle === 'bar' &&
                    chartAudits.map((audit, idx) => {
                      const cx = xForIndex(idx, chartAudits.length);
                      const barW = Math.min(46, (plotW / chartAudits.length) * 0.55);
                      const topY = yForScore(audit.scorePercent);
                      const barH = padTop + plotH - topY;
                      const fillHex =
                        audit.scorePercent >= 85
                          ? 'rgba(16, 185, 129, 0.35)'
                          : audit.scorePercent >= 70
                          ? 'rgba(245, 158, 11, 0.35)'
                          : 'rgba(244, 63, 94, 0.35)';
                      const strokeHex =
                        audit.scorePercent >= 85
                          ? '#10B981'
                          : audit.scorePercent >= 70
                          ? '#F59E0B'
                          : '#F43F5E';

                      return (
                        <rect
                          key={`bar-${audit.id}`}
                          x={cx - barW / 2}
                          y={topY}
                          width={barW}
                          height={barH}
                          rx="7"
                          fill={fillHex}
                          stroke={strokeHex}
                          strokeWidth="1.5"
                          className="cursor-pointer"
                          onClick={() => onSelectAudit(audit)}
                        />
                      );
                    })}

                  {dashboardConfig.chartStyle === 'area' && chartAudits.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#FBBF24"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylinePoints}
                    />
                  )}

                  {chartAudits.map((audit, idx) => {
                    const cx = xForIndex(idx, chartAudits.length);
                    const cy = yForScore(audit.scorePercent);
                    const shortLine =
                      audit.lineName.length > 14
                        ? `${audit.lineName.slice(0, 13)}…`
                        : audit.lineName;

                    return (
                      <g
                        key={`pt-${audit.id}`}
                        className="cursor-pointer"
                        onClick={() => onSelectAudit(audit)}
                      >
                        <circle
                          cx={cx}
                          cy={cy}
                          r="6"
                          fill="#FBBF24"
                          stroke="#09090B"
                          strokeWidth="2.5"
                        />
                        <rect
                          x={cx - 22}
                          y={cy - 27}
                          width="44"
                          height="18"
                          rx="5"
                          fill="#18181B"
                          stroke="#3F3F46"
                          strokeWidth="1"
                        />
                        <text
                          x={cx}
                          y={cy - 14}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight="800"
                          fill="#FFFFFF"
                        >
                          {audit.scorePercent}%
                        </text>

                        <text
                          x={cx}
                          y={padTop + plotH + 18}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="800"
                          fill="#F4F4F5"
                        >
                          {audit.dateShort.slice(5)}
                        </text>
                        <text
                          x={cx}
                          y={padTop + plotH + 33}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="600"
                          fill="#A1A1AA"
                        >
                          {shortLine}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </section>
        )}

        {/* WIDŻET KOŁOWY DONUT + STRUKTURA PRIORYTETÓW */}
        {dashboardConfig.showCategoryDonut && (
          <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4">
            <div className="flex items-center gap-2">
              <PieChart className="w-5 h-5 text-amber-400" />
              <h2 className="text-base font-black text-white">
                Struktura Audytów i Usterek
              </h2>
            </div>

            {donutBreakdown.total === 0 ? (
              <p className="text-xs text-zinc-400 p-6 text-center bg-zinc-950 rounded-2xl border border-zinc-800">
                Brak danych w wybranym okresie.
              </p>
            ) : (
              <>
                <div className="flex items-center gap-4">
                  <svg viewBox="0 0 150 150" className="w-32 h-32 shrink-0">
                    <circle
                      cx="75"
                      cy="75"
                      r={donutRadius}
                      fill="none"
                      stroke="#27272A"
                      strokeWidth="18"
                    />
                    {donutBreakdown.items.map((seg) => {
                      const fraction = seg.count / donutBreakdown.total;
                      const dash = fraction * donutCircumference;
                      const offset = -cumulativeFraction * donutCircumference;
                      cumulativeFraction += fraction;
                      return (
                        <circle
                          key={seg.id}
                          cx="75"
                          cy="75"
                          r={donutRadius}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="18"
                          strokeDasharray={`${dash} ${donutCircumference - dash}`}
                          strokeDashoffset={offset}
                          transform="rotate(-90 75 75)"
                        />
                      );
                    })}
                    <text
                      x="75"
                      y="72"
                      textAnchor="middle"
                      fontSize="22"
                      fontWeight="900"
                      fill="#FFFFFF"
                    >
                      {donutBreakdown.total}
                    </text>
                    <text
                      x="75"
                      y="90"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#A1A1AA"
                    >
                      AUDYTÓW
                    </text>
                  </svg>

                  <div className="flex-1 space-y-2">
                    {donutBreakdown.items.map((seg) => (
                      <div key={seg.id} className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2 font-bold text-zinc-200 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className="truncate">{seg.name}</span>
                        </span>
                        <span className="font-black text-white">{seg.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Podział usterek wg priorytetu */}
                <div className="pt-3 border-t border-zinc-800 space-y-2">
                  <p className="text-[11px] font-extrabold uppercase text-zinc-400">
                    Wykryte usterki wg priorytetu
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30">
                      <div className="text-base font-black text-rose-400">
                        {donutBreakdown.severities.critical}
                      </div>
                      <div className="text-[10px] font-bold text-rose-300">Krytyczne</div>
                    </div>
                    <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30">
                      <div className="text-base font-black text-amber-400">
                        {donutBreakdown.severities.medium}
                      </div>
                      <div className="text-[10px] font-bold text-amber-300">Średnie</div>
                    </div>
                    <div className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/30">
                      <div className="text-base font-black text-sky-400">
                        {donutBreakdown.severities.low}
                      </div>
                      <div className="text-[10px] font-bold text-sky-300">Niskie</div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>
        )}
      </div>

      {/* WIDŻET 5: RANKING LINII PRODUKCYJNYCH W OKRESIE */}
      {dashboardConfig.showLineRanking && (
        <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                Ranking Linii Produkcyjnych w Wybranym Okresie
              </h2>
            </div>
            <BarChart3 className="w-5 h-5 text-zinc-500" />
          </div>

          <div className="space-y-3">
            {lineRanking.map((item, idx) => {
              const rankNum = idx + 1;
              const rankBadge =
                rankNum === 1
                  ? 'bg-amber-400 text-zinc-950 border-amber-300'
                  : rankNum === 2
                  ? 'bg-zinc-700 text-white border-zinc-600'
                  : 'bg-zinc-800 text-zinc-300 border-zinc-700';

              const barColor =
                item.avgScore >= 85
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                  : item.avgScore >= 70
                  ? 'bg-gradient-to-r from-amber-500 to-amber-400'
                  : 'bg-gradient-to-r from-rose-600 to-rose-400';

              return (
                <div
                  key={item.line.id}
                  className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <div className="flex items-center gap-3 sm:w-64 shrink-0">
                    <span
                      className={`w-8 h-8 rounded-xl border font-black text-sm flex items-center justify-center shrink-0 ${rankBadge}`}
                    >
                      #{rankNum}
                    </span>
                    <div>
                      <p className="font-black text-sm text-white">{item.line.name}</p>
                      <p className="text-[11px] font-semibold text-zinc-400">
                        Audytów: {item.count} • Usterki w okresie: {item.defectsSum}
                      </p>
                    </div>
                  </div>

                  <div className="flex-1 flex items-center gap-3">
                    <div className="flex-1 h-3 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
                      <div
                        className={`h-full rounded-full ${item.count > 0 ? barColor : 'bg-zinc-800'}`}
                        style={{ width: `${item.count > 0 ? item.avgScore : 0}%` }}
                      />
                    </div>
                    <span className="w-14 text-right font-black text-base text-white">
                      {item.count > 0 ? `${item.avgScore}%` : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TABELA ARCHIWUM Z EDYCJĄ REKORDÓW I POBIERANIEM OBU PDF */}
      <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 overflow-hidden shadow-xl">
        <div className="p-5 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
              Rekordy Audytów w Okresie ({filteredAudits.length}) — Edytowalne
            </h2>
          </div>
          <button
            type="button"
            onClick={openAddManualModal}
            className="text-xs font-extrabold text-amber-400 hover:underline inline-flex items-center gap-1"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>+ Dodaj wpis do okresu</span>
          </button>
        </div>

        {/* Widok Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-950 text-zinc-400 text-xs uppercase tracking-wider border-b border-zinc-800">
                <th className="py-3.5 px-4 font-extrabold">Data</th>
                <th className="py-3.5 px-4 font-extrabold">Linia i Rodzaj Audytu</th>
                <th className="py-3.5 px-4 font-extrabold">Mistrz / Zmiana</th>
                <th className="py-3.5 px-4 font-extrabold text-center">Wynik</th>
                <th className="py-3.5 px-4 font-extrabold text-center">Usterki</th>
                <th className="py-3.5 px-4 font-extrabold text-right">PDF, Edycja i Podgląd</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80 text-sm">
              {filteredAudits.map((audit) => {
                const scoreBadge =
                  audit.scorePercent >= 85
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : audit.scorePercent >= 70
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    : 'bg-rose-500/15 text-rose-400 border-rose-500/30';

                return (
                  <tr key={audit.id} className="hover:bg-zinc-800/40 transition">
                    <td className="py-3.5 px-4 font-bold text-zinc-300 whitespace-nowrap">
                      {audit.date}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-black text-white">{audit.lineName}</div>
                      <div className="text-xs text-amber-400 font-semibold">
                        {audit.templateName} • <span className="text-zinc-400">{audit.auditorName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-zinc-100">{audit.foremanName}</div>
                      <div className="text-xs text-zinc-400">{audit.shift}</div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg border font-black text-xs ${scoreBadge}`}
                      >
                        {audit.scorePercent}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold">
                      <span className={audit.errorCount > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                        {audit.errorCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={busyPdfKey === `exec-${audit.id}`}
                          onClick={() => handleExecPdf(audit)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs transition disabled:opacity-60"
                          title="Pobierz Raport Zarządczy PDF"
                        >
                          {busyPdfKey === `exec-${audit.id}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Briefcase className="w-3.5 h-3.5" />
                          )}
                          <span>Zarządczy</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyPdfKey === `foreman-${audit.id}`}
                          onClick={() => handleForemanPdf(audit)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-xs transition disabled:opacity-60"
                          title="Pobierz Kartę dla Mistrza PDF"
                        >
                          {busyPdfKey === `foreman-${audit.id}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <HardHat className="w-3.5 h-3.5" />
                          )}
                          <span>Mistrz</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditAuditModal(audit)}
                          className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-400 border border-zinc-700 transition"
                          title="Edytuj wynik / datę audytu"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectAudit(audit)}
                          className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 transition"
                          title="Szczegóły audytu"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteAudit(audit.id)}
                          className="p-2 rounded-xl bg-zinc-800 hover:bg-rose-500/20 text-rose-400 border border-zinc-700 transition"
                          title="Usuń audyt"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Widok Mobile */}
        <div className="md:hidden divide-y divide-zinc-800">
          {filteredAudits.map((audit) => (
            <div key={audit.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-zinc-400">{audit.date}</p>
                  <h3 className="text-base font-black text-white">{audit.lineName}</h3>
                  <p className="text-xs font-bold text-amber-400">{audit.templateName}</p>
                  <p className="text-xs font-semibold text-zinc-400 mt-0.5">
                    Mistrz: <strong className="text-zinc-200">{audit.foremanName}</strong> •{' '}
                    {audit.shift}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-xl border font-black text-base ${
                      audit.scorePercent >= 85
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : audit.scorePercent >= 70
                        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                    }`}
                  >
                    {audit.scorePercent}%
                  </span>
                  <p className="text-[11px] font-bold text-zinc-400 mt-1">
                    Usterki: <strong className="text-rose-400">{audit.errorCount}</strong>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busyPdfKey === `exec-${audit.id}`}
                  onClick={() => handleExecPdf(audit)}
                  className="py-2.5 px-3 rounded-xl bg-amber-400 text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Zarządczy PDF</span>
                </button>

                <button
                  type="button"
                  disabled={busyPdfKey === `foreman-${audit.id}`}
                  onClick={() => handleForemanPdf(audit)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500 text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5"
                >
                  <HardHat className="w-3.5 h-3.5" />
                  <span>Karta Mistrza PDF</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectAudit(audit)}
                  className="flex-1 py-2 rounded-xl bg-zinc-800 text-zinc-100 border border-zinc-700 font-extrabold text-xs flex items-center justify-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Podgląd</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditAuditModal(audit)}
                  className="py-2 px-3 rounded-xl bg-zinc-800 text-amber-400 border border-zinc-700 font-extrabold text-xs inline-flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edytuj</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteAudit(audit.id)}
                  className="py-2 px-3 rounded-xl bg-zinc-800 text-rose-400 border border-zinc-700 font-extrabold text-xs"
                  aria-label="Usuń"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MODAL EDYCJI / RĘCZNEGO DOPISYWANIA WYNIKU AUDYTU */}
      {(editingAudit || isAddingManual) && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-zinc-900 w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl border border-zinc-800 shadow-2xl overflow-hidden">
            <div className="bg-zinc-950 px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-extrabold uppercase text-amber-400">
                  Zarządzanie Danymi Dashboardu
                </span>
                <h3 className="text-lg font-black text-white">
                  {editingAudit ? 'Edytuj Rekord Audytu' : 'Dopisz Historyczny Wynik Audytu'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingAudit(null);
                  setIsAddingManual(false);
                }}
                className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAuditRecord} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Data audytu
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white [color-scheme:dark]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Zmiana
                  </label>
                  <select
                    value={formShift}
                    onChange={(e) => setFormShift(e.target.value as ShiftType)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white"
                  >
                    {SHIFTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Linia produkcyjna
                  </label>
                  <select
                    value={formLineId}
                    onChange={(e) => setFormLineId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white"
                  >
                    {lines.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Rodzaj audytu
                  </label>
                  <select
                    value={formTemplateId}
                    onChange={(e) => setFormTemplateId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white"
                  >
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Mistrz linii
                  </label>
                  <select
                    value={formForemanId}
                    onChange={(e) => setFormForemanId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white"
                  >
                    {foremen.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Audytor
                  </label>
                  <input
                    type="text"
                    value={formAuditor}
                    onChange={(e) => setFormAuditor(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Wynik procentowy (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={formScore}
                    onChange={(e) => setFormScore(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-sm font-black text-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Liczba usterek
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={formErrors}
                    onChange={(e) => setFormErrors(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-sm font-black text-rose-400"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-start gap-2 text-xs text-zinc-400">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Po zapisaniu wykresy, średnie miesiąca oraz rankingi przeliczą się natychmiast i zsynchronizują z bazą danych.
                </span>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingAudit(null);
                    setIsAddingManual(false);
                  }}
                  className="py-3 px-4 rounded-xl bg-zinc-800 text-zinc-200 font-extrabold text-xs sm:text-sm"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 text-zinc-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/20"
                >
                  Zapisz rekord w bazie
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
