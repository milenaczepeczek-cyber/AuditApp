import React, { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Flag,
  ImagePlus,
  Info,
  Mic,
  MicOff,
  MinusCircle,
  Trash2,
  X,
} from 'lucide-react';
import {
  AnswerStatus,
  AuditAnswer,
  AuditTemplate,
  CompletedAudit,
  DefectPriority,
} from '../types';
import { AuditSessionConfig } from './AuditConfigModal';
import { CameraModal } from './CameraModal';
import { compressImageFile } from '../utils/imageCompression';
import { formatNowAuditTimestamp, getQuickDueDate } from '../utils/dateHelpers';
import { calculateLiveScore } from '../utils/storage';

// Minimalne, bezpieczne deklaracje Web Speech API dla TypeScript (strict mode)
interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: {
    isFinal: boolean;
    [index: number]: SpeechRecognitionResultItem;
  };
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

interface ActiveAuditScreenProps {
  config: AuditSessionConfig;
  companyName: string;
  template: AuditTemplate;
  onCancelAudit: () => void;
  onCompleteAudit: (completed: CompletedAudit) => void;
}

export const ActiveAuditScreen: React.FC<ActiveAuditScreenProps> = ({
  config,
  companyName,
  template,
  onCancelAudit,
  onCompleteAudit,
}) => {
  const questions = template.questions;
  const totalQuestions = questions.length;

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, AuditAnswer>>({});
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState<boolean>(false);
  const [photoError, setPhotoError] = useState<string>('');

  // Stan rozpoznawania mowy
  const [isListening, setIsListening] = useState<boolean>(false);
  const [speechError, setSpeechError] = useState<string>('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const currentQuestion = questions[currentIndex];
  const currentAnswer: AuditAnswer | undefined = answers[currentQuestion.id];

  useEffect(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignoruj
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setSpeechError('');
    setPhotoError('');
  }, [currentIndex]);

  const liveStats = calculateLiveScore(answers);
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === totalQuestions;

  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  const goNextOrStay = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectStatus = (status: AnswerStatus) => {
    if (status === 'OK' || status === 'NA') {
      setAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: {
          questionId: currentQuestion.id,
          pillar: currentQuestion.pillar,
          questionText: currentQuestion.text,
          status,
        },
      }));
      if (currentIndex < totalQuestions - 1) {
        setTimeout(() => {
          setCurrentIndex((idx) => Math.min(idx + 1, totalQuestions - 1));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 140);
      }
    } else {
      setAnswers((prev) => {
        const existing = prev[currentQuestion.id];
        return {
          ...prev,
          [currentQuestion.id]: {
            questionId: currentQuestion.id,
            pillar: currentQuestion.pillar,
            questionText: currentQuestion.text,
            status: 'ERROR',
            priority: existing?.priority || 'MEDIUM',
            kaizenNote: existing?.kaizenNote || '',
            dueDate: existing?.dueDate || getQuickDueDate('tomorrow'),
            photoDataUrl: existing?.photoDataUrl,
          },
        };
      });
    }
  };

  const updateErrorField = (patch: Partial<AuditAnswer>) => {
    setAnswers((prev) => {
      const existing = prev[currentQuestion.id];
      if (!existing) return prev;
      return {
        ...prev,
        [currentQuestion.id]: {
          ...existing,
          ...patch,
        },
      };
    });
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError('');
    setIsCompressingPhoto(true);
    try {
      const compressedDataUrl = await compressImageFile(file, 800, 0.75);
      updateErrorField({ photoDataUrl: compressedDataUrl });
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Nie udało się przetworzyć zdjęcia z galerii.'
      );
    } finally {
      setIsCompressingPhoto(false);
      e.target.value = '';
    }
  };

  const handleToggleDictation = () => {
    setSpeechError('');

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognitionCtor =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setSpeechError(
        'Twoja przeglądarka nie wspiera rozpoznawania mowy (Web Speech API). Użyj Chrome / Edge lub wpisz zalecenie ręcznie.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'pl-PL';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let transcriptChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          if (event.results[i].isFinal) {
            transcriptChunk += event.results[i][0].transcript;
          }
        }
        const cleaned = transcriptChunk.trim();
        if (cleaned) {
          setAnswers((prev) => {
            const existing = prev[currentQuestion.id];
            if (!existing) return prev;
            const currentNote = existing.kaizenNote?.trim() || '';
            const separator = currentNote.length > 0 ? ' ' : '';
            const formatted =
              currentNote.length === 0
                ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
                : cleaned;
            return {
              ...prev,
              [currentQuestion.id]: {
                ...existing,
                kaizenNote: `${currentNote}${separator}${formatted}`,
              },
            };
          });
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'not-allowed') {
          setSpeechError('Brak uprawnień do mikrofonu. Zezwól na dostęp w przeglądarce.');
        } else if (event.error === 'no-speech') {
          setSpeechError('Nie wykryto głosu. Spróbuj ponownie i mów wyraźnie do mikrofonu.');
        } else {
          setSpeechError(`Błąd rozpoznawania mowy (${event.error}). Wpisz tekst ręcznie.`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setSpeechError('Nie udało się uruchomić mikrofonu w tej przeglądarce.');
      setIsListening(false);
    }
  };

  const handleFinishAudit = () => {
    const firstUnansweredIndex = questions.findIndex((q) => !answers[q.id]);
    if (firstUnansweredIndex !== -1) {
      setCurrentIndex(firstUnansweredIndex);
      return;
    }

    const orderedAnswers: AuditAnswer[] = questions.map((q) => answers[q.id]);
    const finalStats = calculateLiveScore(answers);
    const ts = formatNowAuditTimestamp();

    const completedAudit: CompletedAudit = {
      id: `aud-${Date.now().toString(36)}`,
      date: ts.full,
      dateShort: ts.short,
      companyName,
      lineId: config.lineId,
      lineName: config.lineName,
      shift: config.shift,
      foremanId: config.foremanId,
      foremanName: config.foremanName,
      templateId: config.templateId,
      templateName: config.templateName,
      auditorName: config.auditorName,
      scorePercent: finalStats.scorePercent,
      okCount: finalStats.okCount,
      errorCount: finalStats.errorCount,
      naCount: finalStats.naCount,
      answers: orderedAnswers,
      scheduledRuleId: config.scheduledRuleId,
    };

    onCompleteAudit(completedAudit);
  };

  const handleExitConfirm = () => {
    if (
      answeredCount === 0 ||
      window.confirm('Czy na pewno chcesz przerwać aktywny audyt? Postęp obchodu zostanie utracony.')
    ) {
      onCancelAudit();
    }
  };

  const getLiveScoreColor = (score: number) => {
    if (score >= 85) return 'bg-emerald-500 text-zinc-950';
    if (score >= 70) return 'bg-amber-400 text-zinc-950';
    return 'bg-rose-600 text-white';
  };

  const estimatedPhotoKb = currentAnswer?.photoDataUrl
    ? Math.round((currentAnswer.photoDataUrl.length * 3) / 4 / 1024)
    : 0;

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      {/* STICKY HEADER */}
      <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur-xl text-white border-b border-zinc-800 shadow-lg">
        <div className="max-w-3xl mx-auto px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleExitConfirm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 text-xs font-bold transition"
            >
              <X className="w-4 h-4" />
              <span>Przerwij</span>
            </button>

            <div className="text-center truncate px-1">
              <p className="text-xs font-black text-white truncate">
                <span className="text-zinc-400 mr-1.5">
                  Kaizen<span className="text-amber-400">.io</span> •
                </span>
                {config.lineName}
              </p>
              <p className="text-[11px] text-zinc-400 truncate">
                {template.shortTag} • {config.shift} • {config.foremanName}
              </p>
            </div>

            <div
              className={`px-3 py-1 rounded-xl font-black text-sm shrink-0 shadow-sm ${getLiveScoreColor(
                liveStats.scorePercent
              )}`}
              title="Wynik procentowy przeliczany na żywo"
            >
              {liveStats.scorePercent}%
            </div>
          </div>

          {/* Kategoria + licznik pytań */}
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="px-2.5 py-1 rounded-lg bg-zinc-900 text-amber-400 border border-zinc-800 truncate max-w-[68%]">
              {currentQuestion.pillar}
            </span>
            <span className="text-zinc-400">
              Pytanie <strong className="text-white">{currentIndex + 1}</strong> z{' '}
              <strong className="text-white">{totalQuestions}</strong>
            </span>
          </div>

          {/* Pasek postępu */}
          <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-200 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Mapa pytań */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
            {questions.map((q, idx) => {
              const ans = answers[q.id];
              const isCurrent = idx === currentIndex;
              let dotClass = 'bg-zinc-900 text-zinc-500 border-zinc-800';
              if (ans?.status === 'OK') dotClass = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
              if (ans?.status === 'ERROR') dotClass = 'bg-rose-500/25 text-rose-300 border-rose-500/50';
              if (ans?.status === 'NA') dotClass = 'bg-zinc-800 text-zinc-300 border-zinc-600';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`min-w-[28px] h-7 rounded-lg text-[11px] font-black border transition flex items-center justify-center ${dotClass} ${
                    isCurrent ? 'ring-2 ring-amber-400 text-white scale-105' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* GŁÓWNA KARTA PYTANIA */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 pt-5 pb-28 space-y-4">
        <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between text-xs font-extrabold text-zinc-400 uppercase tracking-wider">
            <span>{template.name} • Punkt #{currentIndex + 1}</span>
            {currentAnswer && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                  currentAnswer.status === 'OK'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : currentAnswer.status === 'ERROR'
                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                    : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                }`}
              >
                {currentAnswer.status === 'OK'
                  ? 'ZALICZONO (OK)'
                  : currentAnswer.status === 'ERROR'
                  ? 'WYKRYTO BŁĄD'
                  : 'NIE DOTYCZY (N/D)'}
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-white leading-snug">
            {currentQuestion.text}
          </h1>

          {/* Podpowiedź */}
          <div className="p-3.5 rounded-2xl bg-zinc-950/90 border border-zinc-800 flex items-start gap-2.5">
            <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-zinc-300 font-medium leading-relaxed">
              <strong className="text-white">Na co zwrócić uwagę:</strong> {currentQuestion.hint}
            </p>
          </div>

          {/* TRZY DUŻE PRZYCISKI OCENY POD KCIUK */}
          <div className="pt-2 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* 1. OK */}
              <button
                type="button"
                onClick={() => handleSelectStatus('OK')}
                className={`min-h-[64px] py-4 px-5 rounded-2xl font-black text-base sm:text-lg tracking-wide border flex items-center justify-center gap-3 transition active:scale-[0.98] ${
                  currentAnswer?.status === 'OK'
                    ? 'bg-emerald-500 text-zinc-950 border-emerald-400 shadow-lg shadow-emerald-500/25 ring-2 ring-emerald-400/50'
                    : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                }`}
              >
                <CheckCircle2 className="w-7 h-7 stroke-[2.5] shrink-0" />
                <span>OK (ZGODNE)</span>
              </button>

              {/* 2. BŁĄD */}
              <button
                type="button"
                onClick={() => handleSelectStatus('ERROR')}
                className={`min-h-[64px] py-4 px-5 rounded-2xl font-black text-base sm:text-lg tracking-wide border flex items-center justify-center gap-3 transition active:scale-[0.98] ${
                  currentAnswer?.status === 'ERROR'
                    ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-600/25 ring-2 ring-rose-400/50'
                    : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border-rose-500/30'
                }`}
              >
                <AlertOctagon className="w-7 h-7 stroke-[2.5] shrink-0" />
                <span>BŁĄD / DO POPRAWY</span>
              </button>
            </div>

            {/* 3. N/D */}
            <button
              type="button"
              onClick={() => handleSelectStatus('NA')}
              className={`w-full min-h-[50px] py-3 px-4 rounded-xl font-extrabold text-sm tracking-wide border flex items-center justify-center gap-2 transition active:scale-[0.99] ${
                currentAnswer?.status === 'NA'
                  ? 'bg-zinc-700 text-white border-zinc-500 shadow-sm'
                  : 'bg-zinc-950 hover:bg-zinc-800/80 text-zinc-400 border-zinc-800'
              }`}
            >
              <MinusCircle className="w-5 h-5" />
              <span>N/D — Nie dotyczy tego obszaru (pomija w wyniku)</span>
            </button>
          </div>
        </section>

        {/* PANEL NIEZGODNOŚCI (Po kliknięciu BŁĄD) */}
        {currentAnswer?.status === 'ERROR' && (
          <section className="bg-zinc-900 rounded-3xl border border-rose-500/50 p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="w-5 h-5 stroke-[2.5]" />
                <h2 className="text-base font-black uppercase tracking-wide text-white">
                  Rejestracja Niezgodności dla Mistrza
                </h2>
              </div>
              <span className="text-xs font-bold text-zinc-400">Trafi do Karty PDF</span>
            </div>

            {/* 1. DOKUMENTACJA FOTO: OSOBNO APARAT NA ŻYWO + OSOBNO GALERIA */}
            <div className="space-y-2.5">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                1. Dokumentacja fotograficzna (Aparat lub Galeria)
              </label>

              {!currentAnswer.photoDataUrl ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Przycisk 1: Zrób zdjęcie aparatem (Live Camera Modal + natywny fallback) */}
                  <button
                    type="button"
                    disabled={isCompressingPhoto}
                    onClick={() => setIsCameraOpen(true)}
                    className="min-h-[58px] py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 active:scale-[0.99] text-zinc-950 font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2.5 shadow-lg shadow-amber-500/15 transition disabled:opacity-60"
                  >
                    <Camera className="w-5 h-5 stroke-[2.5]" />
                    <span>ZRÓB ZDJĘCIE APARATEM</span>
                  </button>

                  {/* Przycisk 2: Wybierz z galerii / dysku (bez capture, 100% kompatybilne z galerią) */}
                  <label className="min-h-[58px] py-3.5 px-4 rounded-2xl bg-zinc-950 hover:bg-zinc-800 active:scale-[0.99] text-white border border-zinc-700 font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2.5 cursor-pointer transition">
                    <ImagePlus className="w-5 h-5 text-sky-400" />
                    <span>
                      {isCompressingPhoto ? 'PRZETWARZANIE...' : 'WYBIERZ Z GALERII / DYSKU'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleGalleryUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              ) : (
                <div className="rounded-2xl border border-zinc-700 bg-zinc-950 p-3.5 flex flex-col sm:flex-row items-center gap-4">
                  <img
                    src={currentAnswer.photoDataUrl}
                    alt="Podgląd usterki"
                    className="w-full sm:w-48 h-36 object-cover rounded-xl border border-zinc-800 bg-black"
                  />
                  <div className="flex-1 w-full space-y-2.5">
                    <span className="inline-block text-xs font-extrabold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
                      ✓ Zdjęcie załączone (~{estimatedPhotoKb} KB)
                    </span>
                    <p className="text-xs text-zinc-400">
                      Skompresowano automatycznie (max 800px JPEG) do pamięci offline i wydruku w Karcie Mistrza PDF.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsCameraOpen(true)}
                        className="py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition inline-flex items-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5 text-amber-400" />
                        Nowe z aparatu
                      </button>

                      <label className="py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition inline-flex items-center gap-1.5 cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5 text-sky-400" />
                        <span>Inne z galerii</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleGalleryUpload}
                          className="sr-only"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => updateErrorField({ photoDataUrl: undefined })}
                        className="py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold text-xs transition inline-flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Usuń
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {photoError && (
                <p className="text-xs font-bold text-rose-400">{photoError}</p>
              )}
            </div>

            {/* 2. PRIORYTET */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  <Flag className="w-4 h-4 text-amber-400" />
                  2. Priorytet niezgodności
                </span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: 'LOW' as DefectPriority,
                      label: 'Niski',
                      activeClass: 'bg-sky-500 text-zinc-950 border-sky-400',
                      idleClass: 'bg-zinc-950 text-sky-300 border-zinc-800 hover:border-sky-500/40',
                    },
                    {
                      id: 'MEDIUM' as DefectPriority,
                      label: 'Średni',
                      activeClass: 'bg-amber-400 text-zinc-950 border-amber-300',
                      idleClass: 'bg-zinc-950 text-amber-300 border-zinc-800 hover:border-amber-500/40',
                    },
                    {
                      id: 'CRITICAL' as DefectPriority,
                      label: 'Krytyczny (BHP/Stop)',
                      activeClass: 'bg-rose-600 text-white border-rose-500',
                      idleClass: 'bg-zinc-950 text-rose-300 border-zinc-800 hover:border-rose-500/40',
                    },
                  ] as const
                ).map((p) => {
                  const isSelected = (currentAnswer.priority || 'MEDIUM') === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateErrorField({ priority: p.id })}
                      className={`min-h-[52px] px-2.5 py-2 rounded-xl font-extrabold text-xs sm:text-sm border transition leading-tight ${
                        isSelected ? `${p.activeClass} shadow-md scale-[1.01]` : p.idleClass
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
              {currentAnswer.priority === 'CRITICAL' && (
                <p className="text-[11px] font-bold text-rose-300 bg-rose-500/15 border border-rose-500/30 px-3 py-2 rounded-xl">
                  Uwaga: Usterka krytyczna pojawi się również w Raporcie Zarządczym dla Dyrekcji!
                </p>
              )}
            </div>

            {/* 3. KAIZEN + DYKTOWANIE */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="kaizen-textarea"
                  className="text-xs font-extrabold uppercase tracking-wider text-zinc-300"
                >
                  3. Zalecane usprawnienie (Kaizen dla mistrza)
                </label>

                <button
                  type="button"
                  onClick={handleToggleDictation}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-extrabold text-xs border transition ${
                    isListening
                      ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-white border-zinc-700'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      <span>Zatrzymaj</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 text-amber-400" />
                      <span>Dyktuj głosem (PL)</span>
                    </>
                  )}
                </button>
              </div>

              {isListening && (
                <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
                  🎙️ Słucham (język polski)... Podyktuj zalecenie dla mistrza linii.
                </div>
              )}

              {speechError && (
                <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold">
                  {speechError}
                </div>
              )}

              <textarea
                id="kaizen-textarea"
                rows={3}
                value={currentAnswer.kaizenNote || ''}
                onChange={(e) => updateErrorField({ kaizenNote: e.target.value })}
                placeholder="Opisz co należy poprawić, np. Usunąć wyciek pod prasą i uzupełnić oznakowanie..."
                className="w-full p-3.5 rounded-2xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none text-sm font-semibold text-white placeholder:text-zinc-600"
              />
            </div>

            {/* 4. TERMIN REALIZACJI */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-amber-400" />
                  4. Termin realizacji działania
                </span>
              </label>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { label: 'Dziś', value: getQuickDueDate('today') },
                    { label: 'Do jutra', value: getQuickDueDate('tomorrow') },
                    { label: 'Do piątku', value: getQuickDueDate('friday') },
                  ] as const
                ).map((preset) => {
                  const active = currentAnswer.dueDate === preset.value;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => updateErrorField({ dueDate: preset.value })}
                      className={`h-11 rounded-xl font-extrabold text-xs sm:text-sm border transition ${
                        active
                          ? 'bg-amber-400 text-zinc-950 border-amber-400'
                          : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-300 border-zinc-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <input
                type="date"
                value={currentAnswer.dueDate || getQuickDueDate('tomorrow')}
                onChange={(e) => updateErrorField({ dueDate: e.target.value })}
                className="w-full h-12 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none font-bold text-sm text-white [color-scheme:dark]"
              />
            </div>

            {currentIndex < totalQuestions - 1 && (
              <button
                type="button"
                onClick={goNextOrStay}
                className="w-full min-h-[54px] py-3.5 px-5 rounded-2xl bg-zinc-100 hover:bg-white text-zinc-950 font-black text-sm tracking-wide flex items-center justify-center gap-2 transition shadow-md"
              >
                <span>ZAPISZ USTERKĘ I NASTĘPNE PYTANIE</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}
          </section>
        )}
      </main>

      {/* DOLNY PASEK NAWIGACJI PYTAŃ */}
      <footer className="fixed bottom-0 inset-x-0 z-40 bg-zinc-950/95 backdrop-blur-xl border-t border-zinc-800 pb-safe shadow-[0_-8px_24px_rgba(0,0,0,0.6)]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2.5">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
            className="h-12 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 text-zinc-100 font-extrabold text-xs sm:text-sm border border-zinc-800 flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Wstecz</span>
          </button>

          {allAnswered ? (
            <button
              type="button"
              onClick={handleFinishAudit}
              className="flex-1 h-12 px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 active:scale-[0.99] text-zinc-950 font-black text-sm sm:text-base tracking-wide shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition"
            >
              <Check className="w-5 h-5 stroke-[3]" />
              <span>ZAKOŃCZ AUDYT ({liveStats.scorePercent}%)</span>
            </button>
          ) : (
            <div className="flex-1 text-center text-xs font-bold text-zinc-400">
              Oceniono <strong className="text-white">{answeredCount}</strong> z{' '}
              <strong className="text-white">{totalQuestions}</strong>
            </div>
          )}

          <button
            type="button"
            disabled={currentIndex === totalQuestions - 1}
            onClick={() => setCurrentIndex((idx) => Math.min(totalQuestions - 1, idx + 1))}
            className="h-12 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 text-zinc-100 font-extrabold text-xs sm:text-sm border border-zinc-800 flex items-center gap-1.5 transition"
          >
            <span>Dalej</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {/* Wbudowany wizjer kamery na żywo */}
      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCaptureDataUrl={(dataUrl) => updateErrorField({ photoDataUrl: dataUrl })}
      />
    </div>
  );
};
