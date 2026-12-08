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
  const [isCompressingPhoto, setIsCompressingPhoto] = useState<boolean>(false);
  const [photoError, setPhotoError] = useState<string>('');

  // Stan rozpoznawania mowy
  const [isListening, setIsListening] = useState<boolean>(false);
  const [speechError, setSpeechError] = useState<string>('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentQuestion = questions[currentIndex];
  const currentAnswer: AuditAnswer | undefined = answers[currentQuestion.id];

  // Zatrzymaj dyktowanie przy zmianie pytania lub odmontowaniu ekranu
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
      // Automatyczne przejście do następnego pytania przy OK lub N/D
      if (currentIndex < totalQuestions - 1) {
        setTimeout(() => {
          setCurrentIndex((idx) => Math.min(idx + 1, totalQuestions - 1));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 140);
      }
    } else {
      // BŁĄD / DO POPRAWY – otwiera panel niezgodności z domyślnymi wartościami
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

  const handlePhotoCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError('');
    setIsCompressingPhoto(true);
    try {
      const compressedDataUrl = await compressImageFile(file, 800, 0.7);
      updateErrorField({ photoDataUrl: compressedDataUrl });
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Nie udało się przetworzyć zdjęcia.'
      );
    } finally {
      setIsCompressingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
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
        'Twoja przeglądarka nie wspiera rozpoznawania mowy (Web Speech API). Użyj Chrome / Edge lub wpisz zalecenie z klawiatury.'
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
    // Jeśli jakieś pytania nie zostały kliknięte, przenosimy do pierwszego nieocenionego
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
    if (score >= 85) return 'bg-emerald-500 text-[#0F172A]';
    if (score >= 70) return 'bg-amber-400 text-[#0F172A]';
    return 'bg-red-500 text-white';
  };

  const estimatedPhotoKb = currentAnswer?.photoDataUrl
    ? Math.round((currentAnswer.photoDataUrl.length * 3) / 4 / 1024)
    : 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* STICKY HEADER (Widok na halę) */}
      <header className="sticky top-0 z-40 bg-[#0F172A] text-white border-b-2 border-slate-800 shadow-md">
        <div className="max-w-3xl mx-auto px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleExitConfirm}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
            >
              <X className="w-4 h-4" />
              <span>Przerwij</span>
            </button>

            <div className="text-center truncate px-1">
              <p className="text-xs font-extrabold text-white truncate">
                <span className="text-slate-300 mr-1.5">
                  Kaizen<span className="text-amber-400">.io</span> •
                </span>
                {config.lineName}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {config.shift} • Mistrz: {config.foremanName}
              </p>
            </div>

            {/* Wynik procentowy na żywo */}
            <div
              className={`px-3 py-1 rounded-xl font-black text-sm shrink-0 shadow-sm ${getLiveScoreColor(
                liveStats.scorePercent
              )}`}
              title="Wynik procentowy przeliczany na żywo"
            >
              {liveStats.scorePercent}%
            </div>
          </div>

          {/* Filar + licznik pytań */}
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="px-2.5 py-0.5 rounded-md bg-slate-800 text-emerald-400 border border-slate-700 truncate max-w-[65%]">
              {currentQuestion.pillar}
            </span>
            <span className="text-slate-300">
              Pytanie <strong className="text-white">{currentIndex + 1}</strong> z{' '}
              <strong className="text-white">{totalQuestions}</strong>
            </span>
          </div>

          {/* Pasek postępu */}
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-200 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Szybka mapa pytań (kropki statusów) */}
          <div className="flex items-center gap-1 overflow-x-auto py-0.5 no-scrollbar">
            {questions.map((q, idx) => {
              const ans = answers[q.id];
              const isCurrent = idx === currentIndex;
              let dotClass = 'bg-slate-800 text-slate-400 border-slate-700';
              if (ans?.status === 'OK') dotClass = 'bg-emerald-600 text-white border-emerald-400';
              if (ans?.status === 'ERROR') dotClass = 'bg-red-600 text-white border-red-400';
              if (ans?.status === 'NA') dotClass = 'bg-slate-600 text-slate-200 border-slate-400';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`min-w-[26px] h-6 rounded-md text-[11px] font-black border transition flex items-center justify-center ${dotClass} ${
                    isCurrent ? 'ring-2 ring-white scale-105' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* GŁÓWNA KARTA PYTANIA I PRZYCISKI POD KCIUK */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 pt-4 pb-28 space-y-4">
        {/* Karta pytania */}
        <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 uppercase tracking-wider">
            <span>Punkt kontrolny #{currentIndex + 1}</span>
            {currentAnswer && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                  currentAnswer.status === 'OK'
                    ? 'bg-emerald-100 text-emerald-800'
                    : currentAnswer.status === 'ERROR'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-slate-200 text-slate-700'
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

          <h1 className="text-xl sm:text-2xl font-black text-[#0F172A] leading-snug">
            {currentQuestion.text}
          </h1>

          {/* Podpowiedź na co zwrócić uwagę */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
            <Info className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
              <strong className="text-slate-800">Na co zwrócić uwagę:</strong> {currentQuestion.hint}
            </p>
          </div>

          {/* TRZY DUŻE PRZYCISKI OCENY POD KCIUK */}
          <div className="pt-2 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* 1. OK (Zielony) */}
              <button
                type="button"
                onClick={() => handleSelectStatus('OK')}
                className={`min-h-[64px] py-4 px-5 rounded-2xl font-black text-base sm:text-lg tracking-wide border-2 flex items-center justify-center gap-3 transition active:scale-[0.98] ${
                  currentAnswer?.status === 'OK'
                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-md ring-2 ring-emerald-300'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-400'
                }`}
              >
                <CheckCircle2 className="w-7 h-7 stroke-[2.5] shrink-0" />
                <span>OK (ZGODNE)</span>
              </button>

              {/* 2. BŁĄD / DO POPRAWY (Czerwony) */}
              <button
                type="button"
                onClick={() => handleSelectStatus('ERROR')}
                className={`min-h-[64px] py-4 px-5 rounded-2xl font-black text-base sm:text-lg tracking-wide border-2 flex items-center justify-center gap-3 transition active:scale-[0.98] ${
                  currentAnswer?.status === 'ERROR'
                    ? 'bg-red-600 text-white border-red-700 shadow-md ring-2 ring-red-300'
                    : 'bg-red-50 hover:bg-red-100 text-red-900 border-red-400'
                }`}
              >
                <AlertOctagon className="w-7 h-7 stroke-[2.5] shrink-0" />
                <span>BŁĄD / DO POPRAWY</span>
              </button>
            </div>

            {/* 3. N/D (Szary) */}
            <button
              type="button"
              onClick={() => handleSelectStatus('NA')}
              className={`w-full min-h-[50px] py-3 px-4 rounded-xl font-extrabold text-sm tracking-wide border-2 flex items-center justify-center gap-2 transition active:scale-[0.99] ${
                currentAnswer?.status === 'NA'
                  ? 'bg-slate-700 text-white border-slate-800 shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
              }`}
            >
              <MinusCircle className="w-5 h-5" />
              <span>N/D — Nie dotyczy tego obszaru (pomija w wyniku)</span>
            </button>
          </div>
        </section>

        {/* PANEL NIEZGODNOŚCI (Rozwijany po kliknięciu BŁĄD) */}
        {currentAnswer?.status === 'ERROR' && (
          <section className="bg-white rounded-2xl border-2 border-red-500 p-5 sm:p-6 shadow-md space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-red-100">
              <div className="flex items-center gap-2 text-red-700">
                <AlertTriangle className="w-5 h-5 stroke-[2.5]" />
                <h2 className="text-base font-black uppercase tracking-wide">
                  Rejestracja Niezgodności dla Mistrza
                </h2>
              </div>
              <span className="text-xs font-bold text-slate-500">Trafi do Karty PDF</span>
            </div>

            {/* 1. ZDJĘCIE Z APARATU (kompresja Canvas API max 800px, JPEG 0.7) */}
            <div className="space-y-2.5">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                1. Dokumentacja fotograficzna usterki
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoCapture}
                className="hidden"
                id="camera-photo-input"
              />

              {!currentAnswer.photoDataUrl ? (
                <button
                  type="button"
                  disabled={isCompressingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[60px] py-4 px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 active:scale-[0.99] text-white font-black text-sm tracking-wide flex items-center justify-center gap-2.5 shadow-sm transition disabled:opacity-60"
                >
                  <Camera className="w-5 h-5 text-emerald-400" />
                  <span>
                    {isCompressingPhoto
                      ? 'KOMPRESOWANIE ZDJĘCIA (800px JPEG)...'
                      : 'ZRÓB ZDJĘCIE / DODAJ FOTO'}
                  </span>
                </button>
              ) : (
                <div className="rounded-xl border-2 border-slate-300 bg-slate-50 p-3 flex flex-col sm:flex-row items-center gap-3.5">
                  <img
                    src={currentAnswer.photoDataUrl}
                    alt="Podgląd usterki"
                    className="w-full sm:w-44 h-36 object-cover rounded-lg border border-slate-300 bg-slate-900"
                  />
                  <div className="flex-1 w-full space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 rounded-md">
                        ✓ Zdjęcie skompresowane (~{estimatedPhotoKb} KB)
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Obraz został przeskalowany (max 800px, JPEG 0.7) do szybkiego zapisu offline i wydruku w Karcie Mistrza.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 py-2 px-3 rounded-lg bg-slate-200 hover:bg-slate-300 text-[#0F172A] font-extrabold text-xs transition flex items-center justify-center gap-1.5"
                      >
                        <Camera className="w-4 h-4" />
                        Zmień foto
                      </button>
                      <button
                        type="button"
                        onClick={() => updateErrorField({ photoDataUrl: undefined })}
                        className="py-2 px-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-300 font-extrabold text-xs transition flex items-center justify-center gap-1.5"
                      >
                        <Trash2 className="w-4 h-4" />
                        Usuń
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {photoError && (
                <p className="text-xs font-bold text-red-600">{photoError}</p>
              )}
            </div>

            {/* 2. PRIORYTET USTERKI */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Flag className="w-4 h-4 text-[#0F172A]" />
                  2. Priorytet niezgodności
                </span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: 'LOW' as DefectPriority,
                      label: 'Niski',
                      activeClass: 'bg-blue-600 text-white border-blue-700',
                      idleClass: 'bg-blue-50 text-blue-900 border-blue-300',
                    },
                    {
                      id: 'MEDIUM' as DefectPriority,
                      label: 'Średni',
                      activeClass: 'bg-amber-500 text-[#0F172A] border-amber-600',
                      idleClass: 'bg-amber-50 text-amber-900 border-amber-300',
                    },
                    {
                      id: 'CRITICAL' as DefectPriority,
                      label: 'Krytyczny (BHP/Stop)',
                      activeClass: 'bg-red-600 text-white border-red-700',
                      idleClass: 'bg-red-50 text-red-900 border-red-300',
                    },
                  ] as const
                ).map((p) => {
                  const isSelected = (currentAnswer.priority || 'MEDIUM') === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateErrorField({ priority: p.id })}
                      className={`min-h-[52px] px-2.5 py-2 rounded-xl font-extrabold text-xs sm:text-sm border-2 transition leading-tight ${
                        isSelected ? `${p.activeClass} shadow-sm scale-[1.01]` : p.idleClass
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
              {currentAnswer.priority === 'CRITICAL' && (
                <p className="text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
                  Uwaga: Usterka krytyczna pojawi się również w Raporcie Zarządczym dla Dyrekcji!
                </p>
              )}
            </div>

            {/* 3. ZALECANE USPRAWNIENIE (KAIZEN) + DYKTOWANIE GŁOSOWE pl-PL */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="kaizen-textarea"
                  className="text-xs font-extrabold uppercase tracking-wider text-slate-700"
                >
                  3. Zalecane usprawnienie (Kaizen dla mistrza)
                </label>

                <button
                  type="button"
                  onClick={handleToggleDictation}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-extrabold text-xs border-2 transition ${
                    isListening
                      ? 'bg-red-600 text-white border-red-700 animate-pulse'
                      : 'bg-[#0F172A] hover:bg-slate-800 text-white border-[#0F172A]'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      <span>Zatrzymaj dyktowanie</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 text-emerald-400" />
                      <span>Dyktuj głosem (PL)</span>
                    </>
                  )}
                </button>
              </div>

              {isListening && (
                <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">
                  🎙️ Słucham (język polski)... Podyktuj zalecenie dla mistrza linii.
                </div>
              )}

              {speechError && (
                <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-300 text-red-800 text-xs font-bold">
                  {speechError}
                </div>
              )}

              <textarea
                id="kaizen-textarea"
                rows={3}
                value={currentAnswer.kaizenNote || ''}
                onChange={(e) => updateErrorField({ kaizenNote: e.target.value })}
                placeholder="Opisz co należy poprawić, np. Usunąć wyciek pod prasą i wyznaczyć żółtą linię odkładczą..."
                className="w-full p-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none text-sm font-semibold text-[#0F172A]"
              />
            </div>

            {/* 4. TERMIN REALIZACJI */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#0F172A]" />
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
                      className={`h-11 rounded-xl font-extrabold text-xs sm:text-sm border-2 transition ${
                        active
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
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
                className="w-full h-12 px-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none font-bold text-sm text-[#0F172A]"
              />
            </div>

            {/* Zatwierdzenie usterki i przejście do następnego pytania */}
            {currentIndex < totalQuestions - 1 && (
              <button
                type="button"
                onClick={goNextOrStay}
                className="w-full min-h-[54px] py-3.5 px-5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-black text-sm tracking-wide flex items-center justify-center gap-2 transition shadow-sm"
              >
                <span>ZAPISZ USTERKĘ I NASTĘPNE PYTANIE</span>
                <ArrowRight className="w-4 h-4 text-emerald-400" />
              </button>
            )}
          </section>
        )}
      </main>

      {/* DOLNY PASEK NAWIGACJI PYTAŃ I ZAKOŃCZENIA AUDYTU */}
      <footer className="fixed bottom-0 inset-x-0 z-40 bg-white border-t-2 border-slate-200 pb-safe shadow-[0_-4px_16px_rgba(15,23,42,0.07)]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2.5">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
            className="h-12 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-[#0F172A] font-extrabold text-xs sm:text-sm border border-slate-300 flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Wstecz</span>
          </button>

          {allAnswered ? (
            <button
              type="button"
              onClick={handleFinishAudit}
              className="flex-1 h-12 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-black text-sm sm:text-base tracking-wide shadow-md flex items-center justify-center gap-2 transition"
            >
              <Check className="w-5 h-5 stroke-[3]" />
              <span>ZAKOŃCZ AUDYT ({liveStats.scorePercent}%)</span>
            </button>
          ) : (
            <div className="flex-1 text-center text-xs font-bold text-slate-500">
              Oceniono <strong className="text-[#0F172A]">{answeredCount}</strong> z{' '}
              <strong className="text-[#0F172A]">{totalQuestions}</strong>
            </div>
          )}

          <button
            type="button"
            disabled={currentIndex === totalQuestions - 1}
            onClick={() => setCurrentIndex((idx) => Math.min(totalQuestions - 1, idx + 1))}
            className="h-12 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-[#0F172A] font-extrabold text-xs sm:text-sm border border-slate-300 flex items-center gap-1.5 transition"
          >
            <span>Dalej</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
};
