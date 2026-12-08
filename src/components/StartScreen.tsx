import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  HardHat,
  Layers,
  Play,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { AppStateData, AuditIconKey, AuditTemplate, CompletedAudit } from '../types';
import { formatPolishTodayLong } from '../utils/dateHelpers';
import { getLineLatestStats } from '../utils/storage';

interface StartScreenProps {
  data: AppStateData;
  onStartAudit: (preselectedLineId?: string, preselectedTemplateId?: string) => void;
  onViewAuditSummary: (audit: CompletedAudit) => void;
}

export function renderTemplateIcon(iconKey: AuditIconKey, className = 'w-5 h-5') {
  switch (iconKey) {
    case '5s':
      return <Layers className={className} />;
    case 'bhp':
      return <HardHat className={className} />;
    case 'quality':
      return <BadgeCheck className={className} />;
    case 'tpm':
      return <Wrench className={className} />;
    default:
      return <ShieldCheck className={className} />;
  }
}

export function getTemplateAccentClasses(accent: AuditTemplate['accentColor']) {
  switch (accent) {
    case 'emerald':
      return {
        pill: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        iconBox: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        hoverBorder: 'hover:border-emerald-500/50',
        activeRing: 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40',
      };
    case 'sky':
      return {
        pill: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
        iconBox: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
        hoverBorder: 'hover:border-sky-500/50',
        activeRing: 'border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/40',
      };
    case 'violet':
      return {
        pill: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
        iconBox: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
        hoverBorder: 'hover:border-violet-500/50',
        activeRing: 'border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/40',
      };
    case 'rose':
      return {
        pill: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
        iconBox: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
        hoverBorder: 'hover:border-rose-500/50',
        activeRing: 'border-rose-500 bg-rose-500/10 ring-1 ring-rose-500/40',
      };
    default:
      return {
        pill: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        iconBox: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        hoverBorder: 'hover:border-amber-500/50',
        activeRing: 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40',
      };
  }
}

export const StartScreen: React.FC<StartScreenProps> = ({
  data,
  onStartAudit,
  onViewAuditSummary,
}) => {
  const { settings, lines, foremen, audits, templates } = data;

  const recentAudits = audits.slice(0, 10);
  const averagePlantScore =
    recentAudits.length > 0
      ? Math.round(
          recentAudits.reduce((sum, item) => sum + item.scorePercent, 0) / recentAudits.length
        )
      : 0;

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
        badge: 'bg-zinc-800/80 text-zinc-400 border-zinc-700',
        bar: 'bg-zinc-700',
        text: 'text-zinc-400',
      };
    }
    if (score >= 85) {
      return {
        badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
        bar: 'bg-gradient-to-r from-emerald-500 to-emerald-400',
        text: 'text-emerald-400',
      };
    }
    if (score >= 70) {
      return {
        badge: 'bg-amber-500/15 text-amber-400 border-amber-500/40',
        bar: 'bg-gradient-to-r from-amber-500 to-amber-400',
        text: 'text-amber-400',
      };
    }
    return {
      badge: 'bg-rose-500/15 text-rose-400 border-rose-500/40',
      bar: 'bg-gradient-to-r from-rose-600 to-rose-400',
      text: 'text-rose-400',
    };
  };

  const avgStyle = getScoreBadgeClasses(recentAudits.length > 0 ? averagePlantScore : null);

  return (
    <div className="space-y-7">
      {/* HERO CARD: Firma, średni wynik zakładu i główne CTA */}
      <section className="relative overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 rounded-3xl border border-zinc-800 p-5 sm:p-7 shadow-2xl">
        <div className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 bg-amber-500/10 blur-3xl rounded-full" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-zinc-950 text-amber-400 flex items-center justify-center shrink-0 border border-zinc-800 shadow-inner">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  {formatPolishTodayLong()}
                </span>
                <span className="hidden sm:inline text-zinc-700">•</span>
                <span className="px-2.5 py-0.5 rounded-full bg-zinc-950 text-white border border-zinc-800 normal-case font-black tracking-tight">
                  Kaizen<span className="text-amber-400">.io</span>
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-1.5">
                {settings.companyName}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 font-medium mt-0.5">
                {settings.companySubtitle}
              </p>
            </div>
          </div>

          {/* Kafelek podsumowujący średni wynik zakładu */}
          <div className="flex items-stretch gap-3 sm:gap-4">
            <div
              className={`flex-1 lg:w-60 rounded-2xl border p-4 flex items-center justify-between backdrop-blur-sm ${avgStyle.badge}`}
            >
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider opacity-85">
                  Średni wynik zakładu
                </p>
                <p className="text-3xl sm:text-4xl font-black tracking-tight mt-0.5 text-white">
                  {recentAudits.length > 0 ? `${averagePlantScore}%` : '—'}
                </p>
                <p className="text-[11px] font-bold mt-1 opacity-80">
                  Cel: {settings.targetScorePercent}% • Audytów: {audits.length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-zinc-950/70 border border-white/10 flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>

        {/* Przycisk główny CTA pod kciuk */}
        <div className="relative mt-6 pt-5 border-t border-zinc-800/90 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onStartAudit()}
            className="w-full sm:w-auto flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 active:scale-[0.99] text-zinc-950 font-black text-base sm:text-lg tracking-wide shadow-xl shadow-amber-500/15 flex items-center justify-center gap-3 transition"
          >
            <span className="w-8 h-8 rounded-xl bg-zinc-950 text-amber-400 flex items-center justify-center">
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </span>
            <span>ROZPOCZNIJ NOWY AUDYT</span>
            <ArrowRight className="w-5 h-5 ml-0.5 stroke-[2.5]" />
          </button>

          <div className="flex items-center justify-between sm:justify-end gap-3 px-4 py-3.5 rounded-2xl bg-zinc-950/80 border border-zinc-800 text-xs font-bold text-zinc-300">
            <span>Otwarte usterki na hali:</span>
            <span
              className={`px-2.5 py-1 rounded-lg font-black text-sm ${
                totalOpenDefects > 0
                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                  : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
              }`}
            >
              {totalOpenDefects}
            </span>
            {totalCriticalOpen > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-extrabold shadow-sm">
                <AlertTriangle className="w-3.5 h-3.5" />
                {totalCriticalOpen} BHP
              </span>
            )}
          </div>
        </div>
      </section>

      {/* SEKCJA WYBORU RODZAJU AUDYTU (Karty typów audytów z przypisanymi pytaniami) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg font-black text-white tracking-tight">
              Wybierz Rodzaj Audytu
            </h2>
            <p className="text-xs text-zinc-400 font-medium">
              Każdy typ audytu posiada dedykowany zestaw kategorii i pytań kontrolnych
            </p>
          </div>
          <span className="text-xs font-bold text-zinc-400 bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full">
            Szablonów: {templates.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {templates.map((tpl) => {
            const accent = getTemplateAccentClasses(tpl.accentColor);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onStartAudit(undefined, tpl.id)}
                className={`group text-left bg-zinc-900/90 hover:bg-zinc-900 rounded-2xl border border-zinc-800 ${accent.hoverBorder} p-4 flex flex-col justify-between transition shadow-lg active:scale-[0.99]`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center ${accent.iconBox}`}
                    >
                      {renderTemplateIcon(tpl.iconKey, 'w-5 h-5')}
                    </div>
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${accent.pill}`}
                    >
                      {tpl.questions.length} pytań
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-black text-white mt-3 leading-snug group-hover:text-amber-300 transition">
                    {tpl.name}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1.5 line-clamp-2 leading-relaxed">
                    {tpl.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs font-extrabold text-zinc-300 group-hover:text-white">
                  <span>{tpl.shortTag}</span>
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    Rozpocznij <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SEKCJA STATUS LINII PRODUKCYJNYCH */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Factory className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-black text-white tracking-tight">
              Status Linii i Obszarów Produkcyjnych
            </h2>
          </div>
          <span className="text-xs font-bold text-zinc-400">Obszarów: {lines.length}</span>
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
                className="bg-zinc-900/95 rounded-3xl border border-zinc-800 hover:border-zinc-700 transition p-5 flex flex-col justify-between shadow-xl"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-zinc-950 text-zinc-300 border border-zinc-800">
                          {line.code}
                        </span>
                        {latest && (
                          <span className="text-[10px] font-bold text-amber-400 truncate max-w-[130px]">
                            {latest.templateName}
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-black text-white mt-2 leading-snug">
                        {line.name}
                      </h3>
                    </div>

                    <div
                      className={`px-3.5 py-2 rounded-2xl border text-right shrink-0 ${style.badge}`}
                    >
                      <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
                        Wynik
                      </div>
                      <div className="text-2xl font-black leading-none mt-0.5 text-white">
                        {score !== null ? `${score}%` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Pasek postępu wyniku */}
                  <div className="mt-4 w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                    <div
                      className={`h-full rounded-full transition-all ${style.bar}`}
                      style={{ width: `${score ?? 0}%` }}
                    />
                  </div>

                  {/* Metadane linii */}
                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-zinc-800/80">
                      <span className="text-zinc-400 font-semibold flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-zinc-500" />
                        Przypisany mistrz:
                      </span>
                      <span className="font-extrabold text-zinc-100">{assignedForeman}</span>
                    </div>

                    <div className="flex items-center justify-between py-1.5 border-b border-zinc-800/80">
                      <span className="text-zinc-400 font-semibold flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-zinc-500" />
                        Ostatni obchód:
                      </span>
                      <span className="font-bold text-zinc-300">
                        {latest ? latest.date : 'Brak audytu'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-zinc-400 font-semibold">Otwarte usterki:</span>
                      <div className="flex items-center gap-1.5">
                        {openIssues === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-extrabold">
                            <CheckCircle2 className="w-3.5 h-3.5" />0 usterek
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30 font-extrabold">
                            {openIssues} do poprawy
                          </span>
                        )}
                        {criticalCount > 0 && (
                          <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white font-extrabold text-[10px]">
                            {criticalCount} KRYT.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Akcje na karcie linii */}
                <div className="mt-5 pt-3.5 border-t border-zinc-800/80 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onStartAudit(line.id)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-black text-xs tracking-wide transition flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Audytuj linię
                  </button>
                  {latest && (
                    <button
                      type="button"
                      onClick={() => onViewAuditSummary(latest)}
                      className="py-2.5 px-3.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-extrabold text-xs border border-zinc-700 transition"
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
