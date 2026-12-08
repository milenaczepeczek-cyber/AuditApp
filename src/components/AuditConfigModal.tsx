import React, { useEffect, useState } from 'react';
import {
  ClipboardList,
  Factory,
  Play,
  ShieldAlert,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { AppStateData, SHIFTS, ShiftType } from '../types';

export interface AuditSessionConfig {
  lineId: string;
  lineName: string;
  shift: ShiftType;
  foremanId: string;
  foremanName: string;
  templateId: string;
  templateName: string;
  auditorName: string;
}

interface AuditConfigModalProps {
  isOpen: boolean;
  data: AppStateData;
  preselectedLineId?: string;
  onClose: () => void;
  onConfirmStart: (config: AuditSessionConfig) => void;
}

export const AuditConfigModal: React.FC<AuditConfigModalProps> = ({
  isOpen,
  data,
  preselectedLineId,
  onClose,
  onConfirmStart,
}) => {
  const { lines, foremen, templates, settings } = data;

  const [lineId, setLineId] = useState<string>(preselectedLineId || lines[0]?.id || '');
  const [foremanId, setForemanId] = useState<string>(foremen[0]?.id || '');
  const [shift, setShift] = useState<ShiftType>('Zmiana I');
  const [templateId, setTemplateId] = useState<string>(templates[0]?.id || '');
  const [auditorName, setAuditorName] = useState<string>(settings.defaultAuditorName);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    const initialLine =
      lines.find((l) => l.id === preselectedLineId) || lines[0];
    if (initialLine) {
      setLineId(initialLine.id);
      const assignedForeman =
        foremen.find((f) => f.id === initialLine.defaultForemanId) || foremen[0];
      if (assignedForeman) {
        setForemanId(assignedForeman.id);
        setShift(assignedForeman.defaultShift);
      }
    }
    if (templates[0]) {
      setTemplateId(templates[0].id);
    }
    setAuditorName(settings.defaultAuditorName);
    setErrorMsg('');
  }, [isOpen, preselectedLineId, lines, foremen, templates, settings.defaultAuditorName]);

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
      className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-config-title"
    >
      <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-3xl border-2 border-slate-300 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Nagłówek modala */}
        <div className="bg-[#0F172A] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
              Krok 1 • Przygotowanie obchodu
            </span>
            <h2 id="audit-config-title" className="text-lg font-black tracking-tight">
              Konfiguracja Nowego Audytu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition"
            aria-label="Zamknij"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[85vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border-2 border-red-400 text-red-800 text-xs font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. Wybór linii produkcyjnej */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <Factory className="w-4 h-4 text-[#0F172A]" />
                1. Linia / Obszar Produkcyjny
              </span>
            </label>
            <select
              value={lineId}
              onChange={(e) => handleLineChange(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none font-bold text-sm text-[#0F172A]"
            >
              {lines.map((line) => (
                <option key={line.id} value={line.id}>
                  {line.name} ({line.code})
                </option>
              ))}
            </select>
          </div>

          {/* 2. Wybór zmiany roboczej */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              2. Zmiana Robocza
            </label>
            <div className="grid grid-cols-3 gap-2">
              {SHIFTS.map((s) => {
                const active = shift === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setShift(s)}
                    className={`h-12 rounded-xl font-extrabold text-sm border-2 transition ${
                      active
                        ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-sm'
                        : 'bg-[#F8FAFC] text-slate-700 border-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Przypisany Mistrz Linii */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[#0F172A]" />
                3. Przypisany Mistrz Linii (Adresat Karty Działań)
              </span>
            </label>
            <select
              value={foremanId}
              onChange={(e) => setForemanId(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none font-bold text-sm text-[#0F172A]"
            >
              {foremen.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} — {f.role}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Szablon listy kontrolnej */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-[#0F172A]" />
                4. Szablon Listy Kontrolnej
              </span>
            </label>
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none font-bold text-sm text-[#0F172A]"
            >
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name} ({tpl.questions.length} pytań)
                </option>
              ))}
            </select>
          </div>

          {/* 5. Imię i nazwisko audytora */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-[#0F172A]" />
                5. Imię i Nazwisko Audytora
              </span>
            </label>
            <input
              type="text"
              value={auditorName}
              onChange={(e) => setAuditorName(e.target.value)}
              placeholder="np. inż. Krzysztof Adamski"
              className="w-full h-12 px-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none font-bold text-sm text-[#0F172A]"
            />
          </div>

          {/* Przyciski akcji */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row gap-2.5 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="h-12 py-3 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm border border-slate-300 transition"
            >
              Anuluj
            </button>
            <button
              type="submit"
              className="flex-1 h-12 py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-black text-sm sm:text-base tracking-wide shadow-md flex items-center justify-center gap-2 transition"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                WEJDŹ NA HALĘ ({selectedTemplate ? selectedTemplate.questions.length : 0} PYTAŃ)
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
