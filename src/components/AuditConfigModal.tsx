import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Factory,
  Play,
  ShieldAlert,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { AppStateData, SHIFTS, ShiftType } from '../types';
import { getTemplateAccentClasses, renderTemplateIcon } from './StartScreen';

export interface AuditSessionConfig {
  lineId: string;
  lineName: string;
  shift: ShiftType;
  foremanId: string;
  foremanName: string;
  templateId: string;
  templateName: string;
  auditorName: string;
  scheduledRuleId?: string;
}

interface AuditConfigModalProps {
  isOpen: boolean;
  data: AppStateData;
  preselectedLineId?: string;
  preselectedTemplateId?: string;
  onClose: () => void;
  onConfirmStart: (config: AuditSessionConfig) => void;
}

export const AuditConfigModal: React.FC<AuditConfigModalProps> = ({
  isOpen,
  data,
  preselectedLineId,
  preselectedTemplateId,
  onClose,
  onConfirmStart,
}) => {
  const { lines, foremen, templates, settings } = data;

  const [lineId, setLineId] = useState<string>(preselectedLineId || lines[0]?.id || '');
  const [foremanId, setForemanId] = useState<string>(foremen[0]?.id || '');
  const [shift, setShift] = useState<ShiftType>('Zmiana I');
  const [templateId, setTemplateId] = useState<string>(
    preselectedTemplateId || templates[0]?.id || ''
  );
  const [auditorName, setAuditorName] = useState<string>(settings.defaultAuditorName);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    const initialLine = lines.find((l) => l.id === preselectedLineId) || lines[0];
    if (initialLine) {
      setLineId(initialLine.id);
      const assignedForeman =
        foremen.find((f) => f.id === initialLine.defaultForemanId) || foremen[0];
      if (assignedForeman) {
        setForemanId(assignedForeman.id);
        setShift(assignedForeman.defaultShift);
      }
    }
    const initialTpl =
      templates.find((t) => t.id === preselectedTemplateId) || templates[0];
    if (initialTpl) {
      setTemplateId(initialTpl.id);
    }
    setAuditorName(settings.defaultAuditorName);
    setErrorMsg('');
  }, [
    isOpen,
    preselectedLineId,
    preselectedTemplateId,
    lines,
    foremen,
    templates,
    settings.defaultAuditorName,
  ]);

  if (!isOpen) return null;

  const handleLineChange = (newLineId: string) => {
    setLineId(newLineId);
    const foundLine = lines.find((l) => l.id === newLineId);
    if (foundLine) {
      const assignedForeman = foremen.find((f) => f.id === foundLine.defaultForemanId);
      if (assignedForeman) {
        setForemanId(assignedForeman.id);
        setShift(assignedForeman.defaultShift);
      }
    }
  };

  const selectedTemplate = templates.find((t) => t.id === templateId) || templates[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedLine = lines.find((l) => l.id === lineId);
    const selectedForeman = foremen.find((f) => f.id === foremanId);

    if (!selectedLine) {
      setErrorMsg('Wybierz linię lub obszar produkcyjny (dodaj linię w Ustawieniach).');
      return;
    }
    if (!selectedForeman) {
      setErrorMsg('Wybierz przypisanego Mistrza Linii.');
      return;
    }
    if (!selectedTemplate || selectedTemplate.questions.length === 0) {
      setErrorMsg('Wybrany szablon nie zawiera żadnych pytań kontrolnych.');
      return;
    }
    if (!auditorName.trim()) {
      setErrorMsg('Wpisz imię i nazwisko audytora przeprowadzającego obchód.');
      return;
    }

    onConfirmStart({
      lineId: selectedLine.id,
      lineName: selectedLine.name,
      shift,
      foremanId: selectedForeman.id,
      foremanName: selectedForeman.name,
      templateId: selectedTemplate.id,
      templateName: selectedTemplate.name,
      auditorName: auditorName.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-config-title"
    >
      <div className="bg-zinc-900 w-full sm:max-w-xl sm:rounded-3xl rounded-t-3xl border border-zinc-800 shadow-2xl overflow-hidden">
        {/* Nagłówek modala */}
        <div className="bg-zinc-950 text-white px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
              Krok 1 • Przygotowanie obchodu
            </span>
            <h2 id="audit-config-title" className="text-lg font-black tracking-tight text-white">
              Konfiguracja Nowego Audytu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 flex items-center justify-center transition"
            aria-label="Zamknij"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[84vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. Wizualny wybór rodzaju audytu */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-zinc-400 mb-2">
              <span className="inline-flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-amber-400" />
                1. Wybierz Rodzaj Audytu (Dedykowana lista pytań)
              </span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {templates.map((tpl) => {
                const isSelected = tpl.id === templateId;
                const accent = getTemplateAccentClasses(tpl.accentColor);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateId(tpl.id)}
                    className={`text-left p-3.5 rounded-2xl border transition flex items-start gap-3 ${
                      isSelected
                        ? accent.activeRing
                        : 'bg-zinc-950/80 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${accent.iconBox}`}
                    >
                      {renderTemplateIcon(tpl.iconKey, 'w-4 h-4')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-white truncate">
                          {tpl.name}
                        </span>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] font-bold text-zinc-400 mt-0.5">
                        {tpl.questions.length} pytań • {tpl.categories.length} sekcje
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Wybór linii produkcyjnej */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-zinc-400 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <Factory className="w-4 h-4 text-amber-400" />
                2. Linia / Obszar Produkcyjny
              </span>
            </label>
            <select
              value={lineId}
              onChange={(e) => handleLineChange(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none font-bold text-sm text-white"
            >
              {lines.map((line) => (
                <option key={line.id} value={line.id}>
                  {line.name} ({line.code})
                </option>
              ))}
            </select>
          </div>

          {/* 3. Wybór zmiany roboczej */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-zinc-400 mb-1.5">
              3. Zmiana Robocza
            </label>
            <div className="grid grid-cols-3 gap-2">
              {SHIFTS.map((s) => {
                const active = shift === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setShift(s)}
                    className={`h-11 rounded-xl font-extrabold text-xs sm:text-sm border transition ${
                      active
                        ? 'bg-amber-400 text-zinc-950 border-amber-400 shadow-md shadow-amber-500/15'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Przypisany Mistrz Linii */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-zinc-400 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-amber-400" />
                4. Przypisany Mistrz Linii (Adresat Karty Działań)
              </span>
            </label>
            <select
              value={foremanId}
              onChange={(e) => setForemanId(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none font-bold text-sm text-white"
            >
              {foremen.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} — {f.role}
                </option>
              ))}
            </select>
          </div>

          {/* 5. Imię i nazwisko audytora */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-zinc-400 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-amber-400" />
                5. Imię i Nazwisko Audytora
              </span>
            </label>
            <input
              type="text"
              value={auditorName}
              onChange={(e) => setAuditorName(e.target.value)}
              placeholder="np. inż. Krzysztof Adamski"
              className="w-full h-12 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none font-bold text-sm text-white placeholder:text-zinc-600"
            />
          </div>

          {/* Przyciski akcji */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row gap-2.5 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="h-12 py-3 px-5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-extrabold text-sm border border-zinc-700 transition"
            >
              Anuluj
            </button>
            <button
              type="submit"
              className="flex-1 h-12 py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 active:scale-[0.99] text-zinc-950 font-black text-sm sm:text-base tracking-wide shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                ROZPOCZNIJ ({selectedTemplate ? selectedTemplate.questions.length : 0} PYTAŃ)
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
