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
  const { audits, lines, settings } = data;
  const [selectedLineFilter, setSelectedLineFilter] = useState<string>('ALL');
  const [busyPdfKey, setBusyPdfKey] = useState<string | null>(null);

  const filteredAudits = useMemo(() => {
    const base =
      selectedLineFilter === 'ALL'
        ? audits
        : audits.filter((a) => a.lineId === selectedLineFilter);
    return [...base].sort((a, b) => b.date.localeCompare(a.date));
  }, [audits, selectedLineFilter]);

  // Dane do wykresu trendu (chronologicznie od najstarszego do najnowszego, max 12 ostatnich)
  const chartAudits = useMemo(() => {
    return [...filteredAudits].reverse().slice(-12);
  }, [filteredAudits]);

  // Ranking Linii Produkcyjnych sortowany od najwyższego średniego wyniku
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

  // Wymiary wykresu SVG
  const svgW = 720;
  const svgH = 250;
  const padLeft = 46;
  const padRight = 28;
  const padTop = 26;
  const padBottom = 50;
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
      {/* Nagłówek i filtr linii */}
      <div className="bg-white rounded-2xl border-2 border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Kaizen<span className="text-amber-500 lowercase">.io</span> • Analityka Jakości i Archiwum 5S
          </span>
          <h1 className="text-2xl font-black text-[#0F172A] tracking-tight">
            Historia i Trendy Audytów
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500 shrink-0" />
          <select
            value={selectedLineFilter}
            onChange={(e) => setSelectedLineFilter(e.target.value)}
            aria-label="Filtruj po linii produkcyjnej"
            className="h-11 px-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none text-xs sm:text-sm font-extrabold text-[#0F172A]"
          >
            <option value="ALL">Wszystkie linie ({audits.length})</option>
            {lines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Wykres Trendu Wyników Audytów (Czysty, responsywny SVG) */}
      <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#0F172A]" />
            <h2 className="text-base sm:text-lg font-black text-[#0F172A] tracking-tight">
              Trend Wyników Audytów z Ostatnich Tygodni
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#0F172A] inline-block" />
              Wynik audytu (%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-emerald-600 inline-block" />
              Cel zakładu ({settings.targetScorePercent}%)
            </span>
          </div>
        </div>

        {chartAudits.length === 0 ? (
          <div className="p-8 text-center text-sm font-bold text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
            Brak audytów spełniających wybrane kryteria filtra.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[520px] h-auto select-none"
              role="img"
              aria-label="Wykres trendu wyników audytów 5S"
            >
              {/* Siatka pozioma */}
              {[0, 25, 50, 75, 100].map((val) => {
                const y = yForScore(val);
                return (
                  <g key={val}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgW - padRight}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fontWeight="700"
                      fill="#64748B"
                    >
                      {val}%
                    </text>
                  </g>
                );
              })}

              {/* Linia celu zakładu */}
              <line
                x1={padLeft}
                y1={targetY}
                x2={svgW - padRight}
                y2={targetY}
                stroke="#059669"
                strokeWidth="2"
                strokeDasharray="6 4"
              />

              {/* Słupki tła dla czytelności */}
              {chartAudits.map((audit, idx) => {
                const cx = xForIndex(idx, chartAudits.length);
                const barW = Math.min(46, (plotW / chartAudits.length) * 0.55);
                const topY = yForScore(audit.scorePercent);
                const barH = padTop + plotH - topY;
                const fillHex =
                  audit.scorePercent >= 85
                    ? '#D1FAE5'
                    : audit.scorePercent >= 70
                    ? '#FEF3C7'
                    : '#FEE2E2';
                const strokeHex =
                  audit.scorePercent >= 85
                    ? '#10B981'
                    : audit.scorePercent >= 70
                    ? '#F59E0B'
                    : '#EF4444';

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
                      rx="6"
                      fill={fillHex}
                      stroke={strokeHex}
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}

              {/* Linia trendu łącząca punkty */}
              {chartAudits.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
              )}

              {/* Węzły punktów i etykiety */}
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
                      fill="#0F172A"
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <rect
                      x={cx - 22}
                      y={cy - 26}
                      width="44"
                      height="18"
                      rx="5"
                      fill="#0F172A"
                    />
                    <text
                      x={cx}
                      y={cy - 13}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="#FFFFFF"
                    >
                      {audit.scorePercent}%
                    </text>

                    {/* Oś X: data i skrót linii */}
                    <text
                      x={cx}
                      y={padTop + plotH + 18}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="800"
                      fill="#0F172A"
                    >
                      {audit.dateShort.slice(5)}
                    </text>
                    <text
                      x={cx}
                      y={padTop + plotH + 33}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="600"
                      fill="#64748B"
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
      <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#0F172A]" />
            <h2 className="text-base sm:text-lg font-black text-[#0F172A] tracking-tight">
              Ranking Linii Produkcyjnych (wg średniego wyniku)
            </h2>
          </div>
          <BarChart3 className="w-5 h-5 text-slate-400" />
        </div>

        <div className="space-y-3">
          {lineRanking.map((item, idx) => {
            const rankNum = idx + 1;
            const rankBadge =
              rankNum === 1
                ? 'bg-amber-400 text-[#0F172A] border-amber-500'
                : rankNum === 2
                ? 'bg-slate-200 text-slate-800 border-slate-300'
                : rankNum === 3
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-slate-100 text-slate-600 border-slate-200';

            const barColor =
              item.avgScore >= 85
                ? 'bg-emerald-500'
                : item.avgScore >= 70
                ? 'bg-amber-500'
                : 'bg-red-600';

            return (
              <div
                key={item.line.id}
                className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <div className="flex items-center gap-3 sm:w-64 shrink-0">
                  <span
                    className={`w-8 h-8 rounded-lg border font-black text-sm flex items-center justify-center shrink-0 ${rankBadge}`}
                  >
                    #{rankNum}
                  </span>
                  <div>
                    <p className="font-black text-sm text-[#0F172A]">{item.line.name}</p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      Audytów: {item.count} • Otwarte usterki: {item.openDefects}
                    </p>
                  </div>
                </div>

                <div className="flex-1 flex items-center gap-3">
                  <div className="flex-1 h-3 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.count > 0 ? barColor : 'bg-slate-300'}`}
                      style={{ width: `${item.count > 0 ? item.avgScore : 0}%` }}
                    />
                  </div>
                  <span className="w-14 text-right font-black text-base text-[#0F172A]">
                    {item.count > 0 ? `${item.avgScore}%` : '—'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tabela archiwalnych audytów z pobieraniem obu raportów PDF */}
      <section className="bg-white rounded-2xl border-2 border-slate-200 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#0F172A]" />
            <h2 className="text-base sm:text-lg font-black text-[#0F172A] tracking-tight">
              Archiwum Przeprowadzonych Audytów ({filteredAudits.length})
            </h2>
          </div>
        </div>

        {/* Widok tabelaryczny Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0F172A] text-white text-xs uppercase tracking-wider">
                <th className="py-3.5 px-4 font-extrabold">Data</th>
                <th className="py-3.5 px-4 font-extrabold">Linia / Obszar</th>
                <th className="py-3.5 px-4 font-extrabold">Mistrz / Zmiana</th>
                <th className="py-3.5 px-4 font-extrabold text-center">Wynik</th>
                <th className="py-3.5 px-4 font-extrabold text-center">Usterki</th>
                <th className="py-3.5 px-4 font-extrabold text-right">Raporty PDF i Podgląd</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredAudits.map((audit) => {
                const scoreBadge =
                  audit.scorePercent >= 85
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : audit.scorePercent >= 70
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-red-100 text-red-800 border-red-300';

                return (
                  <tr key={audit.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-700 whitespace-nowrap">
                      {audit.date}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-black text-[#0F172A]">{audit.lineName}</div>
                      <div className="text-xs text-slate-500">Audytor: {audit.auditorName}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0F172A]">{audit.foremanName}</div>
                      <div className="text-xs text-slate-500">{audit.shift}</div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg border font-black text-xs ${scoreBadge}`}
                      >
                        {audit.scorePercent}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold">
                      <span className={audit.errorCount > 0 ? 'text-red-700' : 'text-emerald-700'}>
                        {audit.errorCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={busyPdfKey === `exec-${audit.id}`}
                          onClick={() => handleExecPdf(audit)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white font-extrabold text-xs transition disabled:opacity-60"
                          title="Pobierz Raport Zarządczy PDF"
                        >
                          {busyPdfKey === `exec-${audit.id}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
                          )}
                          <span>Zarządczy PDF</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyPdfKey === `foreman-${audit.id}`}
                          onClick={() => handleForemanPdf(audit)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition disabled:opacity-60"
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0F172A] border border-slate-300 font-extrabold text-xs transition"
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

        {/* Widok kart Mobile */}
        <div className="md:hidden divide-y divide-slate-200">
          {filteredAudits.map((audit) => (
            <div key={audit.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-500">{audit.date}</p>
                  <h3 className="text-base font-black text-[#0F172A]">{audit.lineName}</h3>
                  <p className="text-xs font-semibold text-slate-600">
                    Mistrz: <strong className="text-[#0F172A]">{audit.foremanName}</strong> •{' '}
                    {audit.shift}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-xl border font-black text-base ${
                      audit.scorePercent >= 85
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : audit.scorePercent >= 70
                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                        : 'bg-red-50 text-red-800 border-red-300'
                    }`}
                  >
                    {audit.scorePercent}%
                  </span>
                  <p className="text-[11px] font-bold text-slate-500 mt-1">
                    Usterki: <strong className="text-red-700">{audit.errorCount}</strong>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busyPdfKey === `exec-${audit.id}`}
                  onClick={() => handleExecPdf(audit)}
                  className="py-2.5 px-3 rounded-xl bg-[#0F172A] text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
                >
                  <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Zarządczy PDF</span>
                </button>

                <button
                  type="button"
                  disabled={busyPdfKey === `foreman-${audit.id}`}
                  onClick={() => handleForemanPdf(audit)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
                >
                  <HardHat className="w-3.5 h-3.5" />
                  <span>Karta Mistrza PDF</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSelectAudit(audit)}
                className="w-full py-2 rounded-xl bg-slate-100 text-[#0F172A] border border-slate-300 font-extrabold text-xs flex items-center justify-center gap-1.5"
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
