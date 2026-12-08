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
          box: 'bg-emerald-50 border-emerald-500 text-emerald-900',
          score: 'text-emerald-700',
          label: 'STANDARD 5S UTRZYMANY',
        }
      : audit.scorePercent >= 70
      ? {
          box: 'bg-amber-50 border-amber-500 text-amber-900',
          score: 'text-amber-700',
          label: 'WYMAGA DZIAŁAŃ KORYGUJĄCYCH',
        }
      : {
          box: 'bg-red-50 border-red-500 text-red-900',
          score: 'text-red-700',
          label: 'STAN ALARMOWY – PILNA INTERWENCJA',
        };

  return (
    <div className="space-y-6 pb-8">
      {/* Górny pasek powrotu */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToStart}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-[#0F172A] font-extrabold text-xs sm:text-sm border-2 border-slate-200 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Powrót do Panelu Głównego</span>
        </button>

        {isJustCompleted && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-400 text-xs font-black">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            Audyt zapisany w pamięci offline (localStorage)
          </span>
        )}
      </div>

      {/* Karta głównego wyniku audytu */}
      <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
              <ClipboardCheck className="w-4 h-4 text-[#0F172A]" />
              <span>Podsumowanie Audytu • {audit.date}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight">
              {audit.lineName}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600 font-semibold">
              <span>
                Zmiana: <strong className="text-[#0F172A]">{audit.shift}</strong>
              </span>
              <span>•</span>
              <span>
                Mistrz Linii: <strong className="text-[#0F172A]">{audit.foremanName}</strong>
              </span>
              <span>•</span>
              <span>
                Audytor: <strong className="text-[#0F172A]">{audit.auditorName}</strong>
              </span>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs font-extrabold">
              <span className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300">
                OK: {audit.okCount}
              </span>
              <span className="px-3 py-1 rounded-lg bg-red-50 text-red-800 border border-red-300">
                BŁĘDY: {audit.errorCount}
              </span>
              <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-300">
                N/D: {audit.naCount}
              </span>
              {criticalDefects.length > 0 && (
                <span className="px-3 py-1 rounded-lg bg-red-600 text-white">
                  KRYTYCZNE BHP: {criticalDefects.length}
                </span>
              )}
            </div>
          </div>

          <div
            className={`md:w-60 rounded-2xl border-2 p-4 text-center shrink-0 ${scoreTheme.box}`}
          >
            <div className="text-[11px] font-black uppercase tracking-wider opacity-80">
              Wynik Końcowy 5S
            </div>
            <div className={`text-5xl font-black tracking-tight my-1 ${scoreTheme.score}`}>
              {audit.scorePercent}%
            </div>
            <div className="text-[11px] font-extrabold tracking-wide">{scoreTheme.label}</div>
          </div>
        </div>
      </section>

      {/* DWA KLUCZOWE PRZYCISKI GENEROWANIA NIEZALEŻNYCH RAPORTÓW PDF */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="text-lg font-black text-[#0F172A] tracking-tight">
            Generowanie Dokumentacji Audytowej PDF (A4 • UTF-8)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Wybierz odpowiedni wariant raportu dopasowany do odbiorcy w zakładzie:
          </p>
        </div>

        {pdfFeedback && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border-2 border-emerald-400 text-emerald-900 text-xs sm:text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{pdfFeedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* RAPORT 1: ZARZĄDCZY DLA DYREKCJI */}
          <div className="bg-white rounded-2xl border-2 border-slate-300 p-5 flex flex-col justify-between shadow-sm">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[#0F172A] border border-slate-300 text-[11px] font-black uppercase tracking-wider">
                  Wariant 1 • Dla Dyrekcji (1 strona A4)
                </span>
                <Briefcase className="w-6 h-6 text-[#0F172A]" />
              </div>
              <h3 className="text-lg font-black text-[#0F172A]">
                Karta Wyników Hali (Executive)
              </h3>
              <ul className="text-xs text-slate-600 space-y-1.5 font-medium list-disc pl-4">
                <li>Zwięzły, 1-stronicowy dokument A4 z wynikiem głównym i logo firmy</li>
                <li>Rozbicie procentowe na wszystkie 5 filarów 5S</li>
                <li>Zestawienie porównawcze wyników wszystkich linii w zakładzie</li>
                <li>
                  Tabela zawierająca <strong>wyłącznie usterki Krytyczne (BHP/Stop)</strong> bez zdjęć
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={loadingExecPdf}
              onClick={handleDownloadExecutive}
              className="mt-5 w-full min-h-[56px] py-3.5 px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 active:scale-[0.99] text-white font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2.5 shadow-md transition disabled:opacity-60"
            >
              {loadingExecPdf ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
                  <span>GENEROWANIE RAPORTU A4...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>POBIERZ RAPORT ZARZĄDCZY (PDF)</span>
                </>
              )}
            </button>
          </div>

          {/* RAPORT 2: KARTA DLA MISTRZA LINII (SHOPFLOOR) */}
          <div className="bg-white rounded-2xl border-2 border-emerald-600 p-5 flex flex-col justify-between shadow-sm">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-300 text-[11px] font-black uppercase tracking-wider">
                  Wariant 2 • Na Tablicę Linii (Shopfloor)
                </span>
                <HardHat className="w-6 h-6 text-emerald-700" />
              </div>
              <h3 className="text-lg font-black text-[#0F172A]">
                Plan Działań Korygujących — {audit.foremanName}
              </h3>
              <ul className="text-xs text-slate-600 space-y-1.5 font-medium list-disc pl-4">
                <li>
                  Zaadresowany imiennie do mistrza: <strong>{audit.foremanName}</strong> ({audit.lineName})
                </li>
                <li>
                  Pełna lista usterek ({defects.length}) wraz ze <strong>zdjęciami z aparatu</strong>
                </li>
                <li>Wyróżnione ramki Kaizen z zalecanym usprawnieniem i terminem</li>
                <li>
                  Kratki do odhaczenia <code>[ ] Wykonano / Podpis mistrza</code> po wydruku
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={loadingForemanPdf}
              onClick={handleDownloadForeman}
              className="mt-5 w-full min-h-[56px] py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2.5 shadow-md transition disabled:opacity-60"
            >
              {loadingForemanPdf ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>GENEROWANIE KARTY MISTRZA...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-5 h-5 shrink-0" />
                  <span>POBIERZ KARTĘ DLA MISTRZA LINII (PDF)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Rozbicie na 5 filarów 5S (Podgląd na ekranie) */}
      <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-black text-[#0F172A] uppercase tracking-wide">
          Wyniki w poszczególnych filarach 5S
        </h2>
        <div className="space-y-3">
          {pillars.map((p) => {
            const barColor =
              p.percent >= 85
                ? 'bg-emerald-500'
                : p.percent >= 70
                ? 'bg-amber-500'
                : 'bg-red-600';
            return (
              <div key={p.pillar} className="space-y-1">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-extrabold text-[#0F172A]">{p.pillar}</span>
                  <span className="font-black text-[#0F172A]">
                    {p.percent}%{' '}
                    <span className="text-xs font-semibold text-slate-500">
                      ({p.ok}/{p.ok + p.error} OK{p.na > 0 ? `, N/D: ${p.na}` : ''})
                    </span>
                  </span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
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

      {/* Podgląd wykrytych usterek na ekranie */}
      <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-[#0F172A]" />
            <h2 className="text-base font-black text-[#0F172A] uppercase tracking-wide">
              Zarejestrowane Niezgodności ({defects.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onGoToHistory}
            className="text-xs font-extrabold text-emerald-700 hover:underline"
          >
            Zobacz wszystkie w Historii →
          </button>
        </div>

        {defects.length === 0 ? (
          <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-bold text-center">
            ✓ W tym audycie nie wykryto żadnych usterek — 100% zgodności ze standardem 5S!
          </div>
        ) : (
          <div className="space-y-3.5">
            {defects.map((defect, index) => (
              <div
                key={defect.questionId}
                className="rounded-xl border-2 border-slate-200 p-4 flex flex-col sm:flex-row gap-4 bg-[#F8FAFC]"
              >
                {defect.photoDataUrl && (
                  <img
                    src={defect.photoDataUrl}
                    alt={`Usterka ${index + 1}`}
                    className="w-full sm:w-44 h-32 object-cover rounded-lg border border-slate-300 bg-slate-900 shrink-0"
                  />
                )}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black text-[#0F172A]">
                      #{index + 1} • {defect.pillar}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-black border ${
                        defect.priority === 'CRITICAL'
                          ? 'bg-red-600 text-white border-red-700'
                          : defect.priority === 'MEDIUM'
                          ? 'bg-amber-100 text-amber-900 border-amber-400'
                          : 'bg-blue-100 text-blue-900 border-blue-300'
                      }`}
                    >
                      {defect.priority === 'CRITICAL'
                        ? 'PRIORYTET: KRYTYCZNY (BHP/STOP)'
                        : defect.priority === 'MEDIUM'
                        ? 'PRIORYTET: ŚREDNI'
                        : 'PRIORYTET: NISKI'}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-[#0F172A]">{defect.questionText}</p>

                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-xs">
                    <span className="font-black text-amber-900 uppercase">Kaizen: </span>
                    <span className="font-semibold text-slate-800">
                      {defect.kaizenNote || 'Przywrócić standard 5S na stanowisku.'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                    <span>
                      Termin realizacji:{' '}
                      <strong className="text-red-700">{defect.dueDate || audit.dateShort}</strong>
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
