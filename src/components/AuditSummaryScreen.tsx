import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  FileDown,
  HardHat,
  Loader2,
  Wrench,
} from 'lucide-react';
import { CompletedAudit, ProductionLine } from '../types';
import { calculatePillarBreakdown } from '../utils/storage';
import { generateExecutivePdf, generateForemanPdf } from '../utils/pdfGenerator';

interface AuditSummaryScreenProps {
  audit: CompletedAudit;
  allLines: ProductionLine[];
  allAudits: CompletedAudit[];
  currentCompanyName: string;
  isJustCompleted?: boolean;
  onBackToStart: () => void;
  onGoToHistory: () => void;
}

export const AuditSummaryScreen: React.FC<AuditSummaryScreenProps> = ({
  audit,
  allLines,
  allAudits,
  currentCompanyName,
  isJustCompleted = false,
  onBackToStart,
  onGoToHistory,
}) => {
  const [loadingExecPdf, setLoadingExecPdf] = useState<boolean>(false);
  const [loadingForemanPdf, setLoadingForemanPdf] = useState<boolean>(false);
  const [pdfFeedback, setPdfFeedback] = useState<string>('');

  const pillars = calculatePillarBreakdown(audit.answers);
  const defects = audit.answers.filter((a) => a.status === 'ERROR');
  const criticalDefects = defects.filter((d) => d.priority === 'CRITICAL');

  const handleDownloadExecutive = async () => {
    setLoadingExecPdf(true);
    setPdfFeedback('');
    try {
      await generateExecutivePdf(audit, allLines, allAudits, currentCompanyName);
      setPdfFeedback('Pobrano Raport Zarządczy (Karta Wyników Hali A4) z polskimi znakami UTF-8.');
    } catch (err) {
      console.error(err);
      setPdfFeedback('Wystąpił błąd podczas generowania Raportu Zarządczego PDF.');
    } finally {
      setLoadingExecPdf(false);
    }
  };

  const handleDownloadForeman = async () => {
    setLoadingForemanPdf(true);
    setPdfFeedback('');
    try {
      await generateForemanPdf(audit, currentCompanyName);
      setPdfFeedback(
        `Pobrano Kartę Działań Korygujących dla Mistrza: ${audit.foremanName}.`
      );
    } catch (err) {
      console.error(err);
      setPdfFeedback('Wystąpił błąd podczas generowania Karty dla Mistrza PDF.');
    } finally {
      setLoadingForemanPdf(false);
    }
  };

  const scoreTheme =
    audit.scorePercent >= 85
      ? {
          box: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
          score: 'text-emerald-400',
          label: 'STANDARD UTRZYMANY',
        }
      : audit.scorePercent >= 70
      ? {
          box: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
          score: 'text-amber-400',
          label: 'WYMAGA DZIAŁAŃ KORYGUJĄCYCH',
        }
      : {
          box: 'bg-rose-500/15 border-rose-500/40 text-rose-300',
          score: 'text-rose-400',
          label: 'STAN ALARMOWY – PILNA INTERWENCJA',
        };

  return (
    <div className="space-y-6 pb-8">
      {/* Górny pasek powrotu */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToStart}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-extrabold text-xs sm:text-sm border border-zinc-800 transition"
        >
          <ArrowLeft className="w-4 h-4 text-amber-400" />
          <span>Powrót do Panelu Głównego</span>
        </button>

        {isJustCompleted && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-black">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Audyt zapisany w pamięci offline (localStorage)
          </span>
        )}
      </div>

      {/* Karta głównego wyniku audytu */}
      <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-7 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
              <ClipboardCheck className="w-4 h-4 text-amber-400" />
              <span>{audit.templateName}</span>
              <span>•</span>
              <span>{audit.date}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {audit.lineName}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-zinc-400 font-semibold">
              <span>
                Zmiana: <strong className="text-white">{audit.shift}</strong>
              </span>
              <span>•</span>
              <span>
                Mistrz Linii: <strong className="text-white">{audit.foremanName}</strong>
              </span>
              <span>•</span>
              <span>
                Audytor: <strong className="text-white">{audit.auditorName}</strong>
              </span>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs font-extrabold">
              <span className="px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                OK: {audit.okCount}
              </span>
              <span className="px-3 py-1 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30">
                BŁĘDY: {audit.errorCount}
              </span>
              <span className="px-3 py-1 rounded-lg bg-zinc-800 text-zinc-300 border border-zinc-700">
                N/D: {audit.naCount}
              </span>
              {criticalDefects.length > 0 && (
                <span className="px-3 py-1 rounded-lg bg-rose-600 text-white">
                  KRYTYCZNE BHP: {criticalDefects.length}
                </span>
              )}
            </div>
          </div>

          <div
            className={`md:w-60 rounded-2xl border p-5 text-center shrink-0 ${scoreTheme.box}`}
          >
            <div className="text-[11px] font-black uppercase tracking-wider opacity-85">
              Wynik Końcowy
            </div>
            <div className={`text-5xl font-black tracking-tight my-1.5 ${scoreTheme.score}`}>
              {audit.scorePercent}%
            </div>
            <div className="text-[11px] font-extrabold tracking-wide text-white">
              {scoreTheme.label}
            </div>
          </div>
        </div>
      </section>

      {/* DWA PRZYCISKI RAPORTÓW PDF */}
      <section className="space-y-3.5">
        <div className="px-1">
          <h2 className="text-lg font-black text-white tracking-tight">
            Generowanie Dokumentacji Audytowej PDF (A4 • UTF-8)
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 font-medium">
            Wybierz wariant raportu dopasowany do odbiorcy w zakładzie:
          </p>
        </div>

        {pdfFeedback && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs sm:text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{pdfFeedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* RAPORT 1: ZARZĄDCZY */}
          <div className="bg-zinc-900 rounded-3xl border border-zinc-800 p-5 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 text-[11px] font-black uppercase tracking-wider">
                  Wariant 1 • Dla Dyrekcji (1 strona A4)
                </span>
                <Briefcase className="w-6 h-6 text-amber-400" />
              </div>
              <h3 className="text-lg font-black text-white">
                Karta Wyników Hali (Executive)
              </h3>
              <ul className="text-xs text-zinc-400 space-y-1.5 font-medium list-disc pl-4">
                <li>1-stronicowy dokument A4 z wynikiem głównym i logo firmy</li>
                <li>Rozbicie procentowe na wszystkie sekcje wybranego audytu</li>
                <li>Zestawienie porównawcze wyników wszystkich linii w zakładzie</li>
                <li>
                  Tabela zawierająca <strong className="text-zinc-200">wyłącznie usterki Krytyczne (BHP/Stop)</strong> bez zdjęć
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={loadingExecPdf}
              onClick={handleDownloadExecutive}
              className="mt-5 w-full min-h-[54px] py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 active:scale-[0.99] text-zinc-950 font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2.5 shadow-lg shadow-amber-500/15 transition disabled:opacity-60"
            >
              {loadingExecPdf ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>GENEROWANIE RAPORTU A4...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-5 h-5 shrink-0 stroke-[2.5]" />
                  <span>POBIERZ RAPORT ZARZĄDCZY (PDF)</span>
                </>
              )}
            </button>
          </div>

          {/* RAPORT 2: KARTA MISTRZA */}
          <div className="bg-zinc-900 rounded-3xl border border-emerald-500/40 p-5 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-black uppercase tracking-wider">
                  Wariant 2 • Na Tablicę Linii (Shopfloor)
                </span>
                <HardHat className="w-6 h-6 text-emerald-400" />
              </div>
              <h3 className="text-lg font-black text-white">
                Plan Działań Korygujących — {audit.foremanName}
              </h3>
              <ul className="text-xs text-zinc-400 space-y-1.5 font-medium list-disc pl-4">
                <li>
                  Zaadresowany imiennie do mistrza: <strong className="text-zinc-200">{audit.foremanName}</strong> ({audit.lineName})
                </li>
                <li>
                  Pełna lista usterek ({defects.length}) wraz ze <strong className="text-zinc-200">zdjęciami z aparatu / galerii</strong>
                </li>
                <li>Wyróżnione ramki Kaizen z zalecanym usprawnieniem i terminem</li>
                <li>
                  Kratki do odhaczenia <code className="text-emerald-300">[ ] Wykonano / Podpis mistrza</code> po wydruku
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={loadingForemanPdf}
              onClick={handleDownloadForeman}
              className="mt-5 w-full min-h-[54px] py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 active:scale-[0.99] text-zinc-950 font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-500/15 transition disabled:opacity-60"
            >
              {loadingForemanPdf ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>GENEROWANIE KARTY MISTRZA...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-5 h-5 shrink-0 stroke-[2.5]" />
                  <span>POBIERZ KARTĘ DLA MISTRZA LINII (PDF)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Rozbicie na sekcje audytu */}
      <section className="bg-zinc-900 rounded-3xl border border-zinc-800 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-black text-white uppercase tracking-wide">
          Wyniki w poszczególnych obszarach ({audit.templateName})
        </h2>
        <div className="space-y-3.5">
          {pillars.map((p) => {
            const barColor =
              p.percent >= 85
                ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                : p.percent >= 70
                ? 'bg-gradient-to-r from-amber-500 to-amber-400'
                : 'bg-gradient-to-r from-rose-600 to-rose-400';
            return (
              <div key={p.pillar} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-extrabold text-zinc-200">{p.pillar}</span>
                  <span className="font-black text-white">
                    {p.percent}%{' '}
                    <span className="text-xs font-semibold text-zinc-400">
                      ({p.ok}/{p.ok + p.error} OK{p.na > 0 ? `, N/D: ${p.na}` : ''})
                    </span>
                  </span>
                </div>
                <div className="w-full h-3 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{ width: `${p.percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Lista wykrytych usterek */}
      <section className="bg-zinc-900 rounded-3xl border border-zinc-800 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-black text-white uppercase tracking-wide">
              Zarejestrowane Niezgodności ({defects.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onGoToHistory}
            className="text-xs font-extrabold text-amber-400 hover:underline"
          >
            Zobacz wszystkie w Historii →
          </button>
        </div>

        {defects.length === 0 ? (
          <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-bold text-center">
            ✓ W tym audycie nie wykryto żadnych usterek — 100% zgodności ze standardem!
          </div>
        ) : (
          <div className="space-y-3.5">
            {defects.map((defect, index) => (
              <div
                key={defect.questionId}
                className="rounded-2xl border border-zinc-800 p-4 flex flex-col sm:flex-row gap-4 bg-zinc-950/90"
              >
                {defect.photoDataUrl && (
                  <img
                    src={defect.photoDataUrl}
                    alt={`Usterka ${index + 1}`}
                    className="w-full sm:w-44 h-32 object-cover rounded-xl border border-zinc-800 bg-black shrink-0"
                  />
                )}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black text-amber-400">
                      #{index + 1} • {defect.pillar}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black border ${
                        defect.priority === 'CRITICAL'
                          ? 'bg-rose-600 text-white border-rose-500'
                          : defect.priority === 'MEDIUM'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                          : 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                      }`}
                    >
                      {defect.priority === 'CRITICAL'
                        ? 'PRIORYTET: KRYTYCZNY (BHP/STOP)'
                        : defect.priority === 'MEDIUM'
                        ? 'PRIORYTET: ŚREDNI'
                        : 'PRIORYTET: NISKI'}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-white">{defect.questionText}</p>

                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                    <span className="font-black text-amber-400 uppercase">Kaizen: </span>
                    <span className="font-semibold text-zinc-200">
                      {defect.kaizenNote || 'Przywrócić standard na stanowisku.'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-bold text-zinc-400">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    <span>
                      Termin realizacji:{' '}
                      <strong className="text-rose-400">{defect.dueDate || audit.dateShort}</strong>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
