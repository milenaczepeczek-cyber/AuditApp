import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  Play,
  UserCheck,
} from 'lucide-react';
import { AppStateData, CompletedAudit } from '../types';
import { formatPolishTodayLong } from '../utils/dateHelpers';
import { getLineLatestStats } from '../utils/storage';

interface StartScreenProps {
  data: AppStateData;
  onStartAudit: (preselectedLineId?: string) => void;
  onViewAuditSummary: (audit: CompletedAudit) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  data,
  onStartAudit,
  onViewAuditSummary,
}) => {
  const { settings, lines, foremen, audits } = data;

  // Średni wynik zakładu z ostatnich audytów (np. ostatnich 10)
  const recentAudits = audits.slice(0, 10);
  const averagePlantScore =
    recentAudits.length > 0
      ? Math.round(
          recentAudits.reduce((sum, item) => sum + item.scorePercent, 0) / recentAudits.length
        )
      : 0;

  // Całkowita liczba otwartych usterek z ostatnich obchodów poszczególnych linii
  let totalOpenDefects = 0;
  let totalCriticalOpen = 0;
  lines.forEach((line) => {
    const { latest } = getLineLatestStats(audits, line.id);
    if (latest) {
      totalOpenDefects += latest.errorCount;
      totalCriticalOpen += latest.answers.filter(
        (a) => a.status === 'ERROR' && a.priority === 'CRITICAL'
      ).length;
    }
  });

  const getScoreBadgeClasses = (score: number | null) => {
    if (score === null) {
      return {
        badge: 'bg-slate-100 text-slate-600 border-slate-300',
        bar: 'bg-slate-300',
        text: 'text-slate-600',
      };
    }
    if (score >= 85) {
      return {
        badge: 'bg-emerald-50 text-emerald-800 border-emerald-400',
        bar: 'bg-emerald-500',
        text: 'text-emerald-700',
      };
    }
    if (score >= 70) {
      return {
        badge: 'bg-amber-50 text-amber-800 border-amber-400',
        bar: 'bg-amber-500',
        text: 'text-amber-700',
      };
    }
    return {
      badge: 'bg-red-50 text-red-800 border-red-400',
      bar: 'bg-red-600',
      text: 'text-red-700',
    };
  };

  const avgStyle = getScoreBadgeClasses(recentAudits.length > 0 ? averagePlantScore : null);

  return (
    <div className="space-y-6">
      {/* Nagłówek z nazwą i logo firmy klienta, datą i kafelkiem średniego wyniku */}
      <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center shrink-0 border-2 border-slate-800 shadow-sm">
              <Building2 className="w-7 h-7 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {formatPolishTodayLong()}
                </span>
                <span className="hidden sm:inline text-slate-300">•</span>
                <span className="px-2 py-0.5 rounded-md bg-[#0F172A] text-white border border-slate-800 normal-case font-black tracking-tight">
                  Kaizen<span className="text-amber-400">.io</span>{' '}
                  <span className="text-emerald-400 font-bold text-[10px] uppercase">5S</span>
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#0F172A] tracking-tight mt-1">
                {settings.companyName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                {settings.companySubtitle}
              </p>
            </div>
          </div>

          {/* Kafelek podsumowujący średni wynik zakładu */}
          <div className="flex items-stretch gap-3 sm:gap-4">
            <div
              className={`flex-1 lg:w-56 rounded-xl border-2 p-3.5 sm:p-4 flex items-center justify-between ${avgStyle.badge}`}
            >
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider opacity-80">
                  Średni wynik zakładu
                </p>
                <p className="text-3xl sm:text-4xl font-black tracking-tight mt-0.5">
                  {recentAudits.length > 0 ? `${averagePlantScore}%` : '—'}
                </p>
                <p className="text-[11px] font-bold mt-1 opacity-85">
                  Cel: {settings.targetScorePercent}% • Audytów: {audits.length}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-white/80 border border-current/20 flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>

        {/* Duży, wyraźny przycisk główny CTA pod kciuk */}
        <div className="mt-5 pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onStartAudit()}
            className="w-full sm:w-auto flex-1 py-4 px-6 rounded-xl bg-[#0F172A] hover:bg-slate-800 active:scale-[0.99] text-white font-black text-base sm:text-lg tracking-wide shadow-md flex items-center justify-center gap-3 transition border-2 border-[#0F172A]"
          >
            <span className="w-8 h-8 rounded-lg bg-emerald-500 text-[#0F172A] flex items-center justify-center">
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </span>
            <span>ROZPOCZNIJ NOWY AUDYT</span>
            <ArrowRight className="w-5 h-5 text-emerald-400 ml-1" />
          </button>

          <div className="flex items-center justify-between sm:justify-end gap-3 px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-bold text-slate-700">
            <span>Otwarte usterki na hali:</span>
            <span
              className={`px-2.5 py-1 rounded-lg font-black text-sm ${
                totalOpenDefects > 0
                  ? 'bg-red-100 text-red-800 border border-red-300'
                  : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
              }`}
            >
              {totalOpenDefects}
            </span>
            {totalCriticalOpen > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-600 text-white text-[11px] font-extrabold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {totalCriticalOpen} BHP
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Sekcja Status Linii Produkcyjnych */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Factory className="w-5 h-5 text-[#0F172A]" />
            <h2 className="text-lg font-black text-[#0F172A] tracking-tight">
              Status Linii Produkcyjnych
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-500">
            Obszarów: {lines.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {lines.map((line) => {
            const { latest } = getLineLatestStats(audits, line.id);
            const assignedForeman =
              foremen.find((f) => f.id === (latest?.foremanId || line.defaultForemanId))?.name ||
              latest?.foremanName ||
              'Nieprzypisany';
            const score = latest ? latest.scorePercent : null;
            const style = getScoreBadgeClasses(score);
            const openIssues = latest ? latest.errorCount : 0;
            const criticalCount = latest
              ? latest.answers.filter((a) => a.status === 'ERROR' && a.priority === 'CRITICAL')
                  .length
              : 0;

            return (
              <div
                key={line.id}
                className="bg-white rounded-2xl border-2 border-slate-200 hover:border-slate-300 transition p-5 flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        {line.code}
                      </span>
                      <h3 className="text-lg font-black text-[#0F172A] mt-1.5 leading-snug">
                        {line.name}
                      </h3>
                    </div>

                    <div
                      className={`px-3 py-1.5 rounded-xl border-2 text-right shrink-0 ${style.badge}`}
                    >
                      <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-75">
                        Wynik
                      </div>
                      <div className="text-2xl font-black leading-none mt-0.5">
                        {score !== null ? `${score}%` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Pasek postępu wyniku */}
                  <div className="mt-3.5 w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                    <div
                      className={`h-full rounded-full transition-all ${style.bar}`}
                      style={{ width: `${score ?? 0}%` }}
                    />
                  </div>

                  {/* Metadane linii */}
                  <div className="mt-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-slate-400" />
                        Przypisany mistrz:
                      </span>
                      <span className="font-extrabold text-[#0F172A]">{assignedForeman}</span>
                    </div>

                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        Ostatni obchód:
                      </span>
                      <span className="font-bold text-slate-700">
                        {latest ? latest.date : 'Brak audytu'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-500 font-semibold">Otwarte usterki:</span>
                      <div className="flex items-center gap-1.5">
                        {openIssues === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-300 font-extrabold">
                            <CheckCircle2 className="w-3.5 h-3.5" />0 usterek
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-300 font-extrabold">
                            {openIssues} do poprawy
                          </span>
                        )}
                        {criticalCount > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-red-600 text-white font-extrabold text-[11px]">
                            {criticalCount} KRYT.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Akcje na karcie linii */}
                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartAudit(line.id)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-extrabold text-xs tracking-wide transition flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Audytuj linię
                  </button>
                  {latest && (
                    <button
                      type="button"
                      onClick={() => onViewAuditSummary(latest)}
                      className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F172A] font-extrabold text-xs border border-slate-300 transition"
                    >
                      Raporty PDF
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
