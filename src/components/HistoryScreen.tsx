import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Briefcase,
  Eye,
  FileText,
  Filter,
  HardHat,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import { AppStateData, CompletedAudit } from '../types';
import { generateExecutivePdf, generateForemanPdf } from '../utils/pdfGenerator';

interface HistoryScreenProps {
  data: AppStateData;
  onSelectAudit: (audit: CompletedAudit) => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({ data, onSelectAudit }) => {
  const { audits, lines, templates, settings } = data;
  const [selectedLineFilter, setSelectedLineFilter] = useState<string>('ALL');
  const [selectedTemplateFilter, setSelectedTemplateFilter] = useState<string>('ALL');
  const [busyPdfKey, setBusyPdfKey] = useState<string | null>(null);

  const filteredAudits = useMemo(() => {
    return audits
      .filter((a) => (selectedLineFilter === 'ALL' ? true : a.lineId === selectedLineFilter))
      .filter((a) =>
        selectedTemplateFilter === 'ALL' ? true : a.templateId === selectedTemplateFilter
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [audits, selectedLineFilter, selectedTemplateFilter]);

  const chartAudits = useMemo(() => {
    return [...filteredAudits].reverse().slice(-12);
  }, [filteredAudits]);

  const lineRanking = useMemo(() => {
    const items = lines.map((line) => {
      const lineAudits = audits.filter((a) => a.lineId === line.id);
      const avgScore =
        lineAudits.length > 0
          ? Math.round(
              lineAudits.reduce((sum, item) => sum + item.scorePercent, 0) / lineAudits.length
            )
          : 0;
      const latest = [...lineAudits].sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
      return {
        line,
        avgScore,
        count: lineAudits.length,
        latestScore: latest?.scorePercent ?? null,
        openDefects: latest?.errorCount ?? 0,
      };
    });

    return items.sort((a, b) => {
      if (b.count === 0 && a.count > 0) return -1;
      if (a.count === 0 && b.count > 0) return 1;
      return b.avgScore - a.avgScore;
    });
  }, [lines, audits]);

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

  const svgW = 720;
  const svgH = 250;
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

  const targetY = yForScore(settings.targetScorePercent);

  return (
    <div className="space-y-6">
      {/* Nagłówek i filtry */}
      <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-400">
            Kaizen<span className="text-amber-400 lowercase">.io</span> • Analityka i Archiwum
          </span>
          <h1 className="text-2xl font-black text-white tracking-tight mt-0.5">
            Historia i Trendy Audytów
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-amber-400 shrink-0" />
            <select
              value={selectedLineFilter}
              onChange={(e) => setSelectedLineFilter(e.target.value)}
              aria-label="Filtruj po linii produkcyjnej"
              className="h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none text-xs sm:text-sm font-extrabold text-white"
            >
              <option value="ALL">Wszystkie linie ({audits.length})</option>
              {lines.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedTemplateFilter}
            onChange={(e) => setSelectedTemplateFilter(e.target.value)}
            aria-label="Filtruj po rodzaju audytu"
            className="h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none text-xs sm:text-sm font-extrabold text-white"
          >
            <option value="ALL">Wszystkie rodzaje audytów</option>
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Wykres Trendu Wyników Audytów (Dark Mode SVG) */}
      <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
              Trend Wyników Audytów z Ostatnich Tygodni
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-400 inline-block" />
              Wynik audytu (%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-emerald-400 inline-block" />
              Cel zakładu ({settings.targetScorePercent}%)
            </span>
          </div>
        </div>

        {chartAudits.length === 0 ? (
          <div className="p-8 text-center text-sm font-bold text-zinc-400 bg-zinc-950 rounded-2xl border border-zinc-800">
            Brak audytów spełniających wybrane kryteria filtra.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[520px] h-auto select-none"
              role="img"
              aria-label="Wykres trendu wyników audytów"
            >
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

              {/* Linia celu */}
              <line
                x1={padLeft}
                y1={targetY}
                x2={svgW - padRight}
                y2={targetY}
                stroke="#34D399"
                strokeWidth="2"
                strokeDasharray="6 4"
              />

              {/* Słupki */}
              {chartAudits.map((audit, idx) => {
                const cx = xForIndex(idx, chartAudits.length);
                const barW = Math.min(46, (plotW / chartAudits.length) * 0.55);
                const topY = yForScore(audit.scorePercent);
                const barH = padTop + plotH - topY;
                const fillHex =
                  audit.scorePercent >= 85
                    ? 'rgba(16, 185, 129, 0.22)'
                    : audit.scorePercent >= 70
                    ? 'rgba(245, 158, 11, 0.22)'
                    : 'rgba(244, 63, 94, 0.22)';
                const strokeHex =
                  audit.scorePercent >= 85
                    ? '#10B981'
                    : audit.scorePercent >= 70
                    ? '#F59E0B'
                    : '#F43F5E';

                return (
                  <g
                    key={`bar-${audit.id}`}
                    className="cursor-pointer"
                    onClick={() => onSelectAudit(audit)}
                  >
                    <rect
                      x={cx - barW / 2}
                      y={topY}
                      width={barW}
                      height={barH}
                      rx="7"
                      fill={fillHex}
                      stroke={strokeHex}
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}

              {/* Linia trendu */}
              {chartAudits.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#FBBF24"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
              )}

              {/* Węzły punktów */}
              {chartAudits.map((audit, idx) => {
                const cx = xForIndex(idx, chartAudits.length);
                const cy = yForScore(audit.scorePercent);
                const shortLine =
                  audit.lineName.length > 16
                    ? `${audit.lineName.slice(0, 15)}…`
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
                      x={cx - 23}
                      y={cy - 27}
                      width="46"
                      height="19"
                      rx="6"
                      fill="#18181B"
                      stroke="#3F3F46"
                      strokeWidth="1"
                    />
                    <text
                      x={cx}
                      y={cy - 14}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="#FFFFFF"
                    >
                      {audit.scorePercent}%
                    </text>

                    <text
                      x={cx}
                      y={padTop + plotH + 18}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="800"
                      fill="#F4F4F5"
                    >
                      {audit.dateShort.slice(5)}
                    </text>
                    <text
                      x={cx}
                      y={padTop + plotH + 34}
                      textAnchor="middle"
                      fontSize="9.5"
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

      {/* Ranking Linii Produkcyjnych */}
      <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
              Ranking Linii Produkcyjnych (wg średniego wyniku)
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
                : rankNum === 3
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-zinc-800 text-zinc-400 border-zinc-700';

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
                      Audytów: {item.count} • Otwarte usterki: {item.openDefects}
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

      {/* Tabela archiwalnych audytów */}
      <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 overflow-hidden shadow-xl">
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
              Archiwum Przeprowadzonych Audytów ({filteredAudits.length})
            </h2>
          </div>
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
                <th className="py-3.5 px-4 font-extrabold text-right">Raporty PDF i Podgląd</th>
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
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={busyPdfKey === `exec-${audit.id}`}
                          onClick={() => handleExecPdf(audit)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs transition disabled:opacity-60"
                          title="Pobierz Raport Zarządczy PDF"
                        >
                          {busyPdfKey === `exec-${audit.id}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Briefcase className="w-3.5 h-3.5" />
                          )}
                          <span>Zarządczy PDF</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyPdfKey === `foreman-${audit.id}`}
                          onClick={() => handleForemanPdf(audit)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-xs transition disabled:opacity-60"
                          title="Pobierz Kartę dla Mistrza Linii PDF"
                        >
                          {busyPdfKey === `foreman-${audit.id}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <HardHat className="w-3.5 h-3.5" />
                          )}
                          <span>Karta Mistrza PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectAudit(audit)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 font-extrabold text-xs transition"
                          title="Szczegóły audytu"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Podgląd</span>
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

              <button
                type="button"
                onClick={() => onSelectAudit(audit)}
                className="w-full py-2.5 rounded-xl bg-zinc-800 text-zinc-100 border border-zinc-700 font-extrabold text-xs flex items-center justify-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Otwórz pełne podsumowanie audytu</span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
