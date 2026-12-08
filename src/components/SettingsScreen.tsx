import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Factory,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import {
  AppStateData,
  AuditQuestion,
  Foreman,
  PILLARS_5S,
  Pillar5S,
  ProductionLine,
  SHIFTS,
  ShiftType,
} from '../types';

interface SettingsScreenProps {
  data: AppStateData;
  onUpdateData: (updater: (prev: AppStateData) => AppStateData) => void;
  onResetDemo: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  data,
  onUpdateData,
  onResetDemo,
}) => {
  const { settings, lines, foremen, templates } = data;
  const activeTemplate = templates[0];

  // Formularz firmy
  const [companyName, setCompanyName] = useState(settings.companyName);
  const [companySubtitle, setCompanySubtitle] = useState(settings.companySubtitle);
  const [defaultAuditor, setDefaultAuditor] = useState(settings.defaultAuditorName);
  const [targetScore, setTargetScore] = useState(settings.targetScorePercent);
  const [savedBanner, setSavedBanner] = useState<string>('');

  // Nowa linia produkcyjna
  const [newLineName, setNewLineName] = useState('');
  const [newLineCode, setNewLineCode] = useState('');
  const [newLineForemanId, setNewLineForemanId] = useState(foremen[0]?.id || '');

  // Nowy mistrz
  const [newForemanName, setNewForemanName] = useState('');
  const [newForemanRole, setNewForemanRole] = useState('');
  const [newForemanShift, setNewForemanShift] = useState<ShiftType>('Zmiana I');

  // Edycja szablonu pytań 5S
  const [selectedPillarFilter, setSelectedPillarFilter] = useState<Pillar5S | 'ALL'>('ALL');
  const [newQuestionPillar, setNewQuestionPillar] = useState<Pillar5S>(PILLARS_5S[0]);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionHint, setNewQuestionHint] = useState('');

  const showToast = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(''), 3000);
  };

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    onUpdateData((prev) => ({
      ...prev,
      settings: {
        companyName: companyName.trim(),
        companySubtitle: companySubtitle.trim(),
        defaultAuditorName: defaultAuditor.trim() || 'Audytor 5S',
        targetScorePercent: Math.min(100, Math.max(50, Number(targetScore) || 85)),
      },
    }));
    showToast('Zapisano ustawienia firmy w pamięci urządzenia.');
  };

  const handleAddLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLineName.trim()) return;
    const code =
      newLineCode.trim().toUpperCase() ||
      `LIN-${String(lines.length + 1).padStart(2, '0')}`;
    const created: ProductionLine = {
      id: `line-${Date.now().toString(36)}`,
      name: newLineName.trim(),
      code,
      defaultForemanId: newLineForemanId || foremen[0]?.id || '',
    };
    onUpdateData((prev) => ({
      ...prev,
      lines: [...prev.lines, created],
    }));
    setNewLineName('');
    setNewLineCode('');
    showToast(`Dodano nowy obszar produkcyjny: ${created.name}`);
  };

  const handleDeleteLine = (lineId: string) => {
    if (lines.length <= 1) {
      window.alert('W systemie musi pozostać co najmniej jedna linia produkcyjna.');
      return;
    }
    onUpdateData((prev) => ({
      ...prev,
      lines: prev.lines.filter((l) => l.id !== lineId),
    }));
    showToast('Usunięto linię produkcyjną.');
  };

  const handleUpdateLineForeman = (lineId: string, foremanId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      lines: prev.lines.map((l) =>
        l.id === lineId ? { ...l, defaultForemanId: foremanId } : l
      ),
    }));
  };

  const handleAddForeman = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForemanName.trim()) return;
    const created: Foreman = {
      id: `foreman-${Date.now().toString(36)}`,
      name: newForemanName.trim(),
      role: newForemanRole.trim() || 'Mistrz Zmiany',
      defaultShift: newForemanShift,
    };
    onUpdateData((prev) => ({
      ...prev,
      foremen: [...prev.foremen, created],
    }));
    setNewForemanName('');
    setNewForemanRole('');
    showToast(`Dodano mistrza linii: ${created.name}`);
  };

  const handleDeleteForeman = (foremanId: string) => {
    if (foremen.length <= 1) {
      window.alert('W systemie musi pozostać co najmniej jeden mistrz zmiany.');
      return;
    }
    onUpdateData((prev) => {
      const remaining = prev.foremen.filter((f) => f.id !== foremanId);
      const fallbackId = remaining[0].id;
      return {
        ...prev,
        foremen: remaining,
        lines: prev.lines.map((l) =>
          l.defaultForemanId === foremanId ? { ...l, defaultForemanId: fallbackId } : l
        ),
      };
    });
    showToast('Usunięto mistrza z listy.');
  };

  const handleQuestionEdit = (
    questionId: string,
    field: 'text' | 'hint',
    value: string
  ) => {
    onUpdateData((prev) => ({
      ...prev,
      templates: prev.templates.map((tpl, idx) =>
        idx === 0
          ? {
              ...tpl,
              questions: tpl.questions.map((q) =>
                q.id === questionId ? { ...q, [field]: value } : q
              ),
            }
          : tpl
      ),
    }));
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;
    const created: AuditQuestion = {
      id: `q-${Date.now().toString(36)}`,
      pillar: newQuestionPillar,
      text: newQuestionText.trim(),
      hint:
        newQuestionHint.trim() ||
        'Zweryfikuj zgodność ze standardem wizualnym stanowiska.',
    };
    onUpdateData((prev) => ({
      ...prev,
      templates: prev.templates.map((tpl, idx) =>
        idx === 0
          ? {
              ...tpl,
              questions: [...tpl.questions, created],
            }
          : tpl
      ),
    }));
    setNewQuestionText('');
    setNewQuestionHint('');
    showToast('Dodano nowe pytanie do szablonu 5S.');
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (!activeTemplate || activeTemplate.questions.length <= 5) {
      window.alert('Szablon audytu 5S powinien zawierać minimum 5 pytań.');
      return;
    }
    onUpdateData((prev) => ({
      ...prev,
      templates: prev.templates.map((tpl, idx) =>
        idx === 0
          ? {
              ...tpl,
              questions: tpl.questions.filter((q) => q.id !== questionId),
            }
          : tpl
      ),
    }));
    showToast('Usunięto pytanie z szablonu.');
  };

  const handleConfirmResetDemo = () => {
    if (
      window.confirm(
        'Czy na pewno zresetować wszystkie dane (historię audytów, linie, mistrzów i pytania) do fabrycznego stanu DEMO?'
      )
    ) {
      onResetDemo();
      setCompanyName('Zakład Produkcyjny Alfa Sp. z o.o.');
      setCompanySubtitle('Zakład Produkcji Przemysłowej • System Jakości i Lean 5S');
      setDefaultAuditor('inż. Krzysztof Adamski');
      setTargetScore(85);
      showToast('Przywrócono fabryczne dane demonstracyjne Kaizen.io.');
    }
  };

  const visibleQuestions =
    selectedPillarFilter === 'ALL'
      ? activeTemplate?.questions || []
      : (activeTemplate?.questions || []).filter((q) => q.pillar === selectedPillarFilter);

  return (
    <div className="space-y-6 pb-8">
      <div className="bg-white rounded-2xl border-2 border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Administracja Zakładu i Szablonów
          </span>
          <h1 className="text-2xl font-black text-[#0F172A] tracking-tight">
            Ustawienia Systemu Kaizen<span className="text-amber-500">.io</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={handleConfirmResetDemo}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-800 border-2 border-red-300 font-extrabold text-xs sm:text-sm transition"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Resetuj dane demo</span>
        </button>
      </div>

      {savedBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border-2 border-emerald-400 text-emerald-900 text-xs sm:text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* 1. DANE FIRMY KLIENTA */}
      <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Building2 className="w-5 h-5 text-[#0F172A]" />
          <h2 className="text-base sm:text-lg font-black text-[#0F172A]">
            1. Dane Zakładu / Firmy (Widoczne na Ekranie Startowym i w PDF)
          </h2>
        </div>

        <form onSubmit={handleSaveCompany} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-600 mb-1">
              Nazwa firmy / zakładu
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none text-sm font-bold text-[#0F172A]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-600 mb-1">
              Podtytuł / Wydział
            </label>
            <input
              type="text"
              value={companySubtitle}
              onChange={(e) => setCompanySubtitle(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none text-sm font-bold text-[#0F172A]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-600 mb-1">
              Domyślny audytor
            </label>
            <input
              type="text"
              value={defaultAuditor}
              onChange={(e) => setDefaultAuditor(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none text-sm font-bold text-[#0F172A]"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-600 mb-1">
              Cel wynikowy zakładu (%)
            </label>
            <input
              type="number"
              min={50}
              max={100}
              value={targetScore}
              onChange={(e) => setTargetScore(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 focus:border-[#0F172A] focus:outline-none text-sm font-bold text-[#0F172A]"
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-extrabold text-sm transition"
            >
              <Save className="w-4 h-4 text-emerald-400" />
              <span>Zapisz dane firmy</span>
            </button>
          </div>
        </form>
      </section>

      {/* 2. LINIE PRODUKCYJNE I PRZYPISANI MISTRZOWIE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Linie Produkcyjne */}
        <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Factory className="w-5 h-5 text-[#0F172A]" />
            <h2 className="text-base font-black text-[#0F172A]">
              2. Linie i Obszary Produkcyjne ({lines.length})
            </h2>
          </div>

          <div className="space-y-2.5">
            {lines.map((line) => (
              <div
                key={line.id}
                className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 mr-2">
                    {line.code}
                  </span>
                  <span className="font-extrabold text-sm text-[#0F172A]">{line.name}</span>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={line.defaultForemanId}
                    onChange={(e) => handleUpdateLineForeman(line.id, e.target.value)}
                    aria-label={`Mistrz dla ${line.name}`}
                    className="h-9 px-2.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#0F172A]"
                  >
                    {foremen.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDeleteLine(line.id)}
                    className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition"
                    title="Usuń linię"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddLine} className="pt-3 border-t border-slate-200 space-y-2.5">
            <p className="text-xs font-extrabold uppercase text-slate-500">Dodaj nową linię</p>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Nazwa linii (np. Spawalnia C)"
                value={newLineName}
                onChange={(e) => setNewLineName(e.target.value)}
                className="col-span-2 h-10 px-3 rounded-xl bg-[#F8FAFC] border border-slate-300 text-xs font-bold"
              />
              <input
                type="text"
                placeholder="Kod (np. SPW-04)"
                value={newLineCode}
                onChange={(e) => setNewLineCode(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#F8FAFC] border border-slate-300 text-xs font-bold"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={newLineForemanId}
                onChange={(e) => setNewLineForemanId(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl bg-[#F8FAFC] border border-slate-300 text-xs font-bold"
              >
                {foremen.map((f) => (
                  <option key={f.id} value={f.id}>
                    Mistrz: {f.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs inline-flex items-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Dodaj</span>
              </button>
            </div>
          </form>
        </section>

        {/* Mistrzowie Zmian */}
        <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Users className="w-5 h-5 text-[#0F172A]" />
            <h2 className="text-base font-black text-[#0F172A]">
              3. Mistrzowie Linii i Zmian ({foremen.length})
            </h2>
          </div>

          <div className="space-y-2.5">
            {foremen.map((f) => (
              <div
                key={f.id}
                className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-extrabold text-sm text-[#0F172A]">{f.name}</p>
                  <p className="text-xs text-slate-500 font-semibold">
                    {f.role} • {f.defaultShift}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteForeman(f.id)}
                  className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition"
                  title="Usuń mistrza"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddForeman} className="pt-3 border-t border-slate-200 space-y-2.5">
            <p className="text-xs font-extrabold uppercase text-slate-500">Dodaj mistrza linii</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Imię i nazwisko"
                value={newForemanName}
                onChange={(e) => setNewForemanName(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#F8FAFC] border border-slate-300 text-xs font-bold"
              />
              <input
                type="text"
                placeholder="Stanowisko (np. Mistrz CNC)"
                value={newForemanRole}
                onChange={(e) => setNewForemanRole(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#F8FAFC] border border-slate-300 text-xs font-bold"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={newForemanShift}
                onChange={(e) => setNewForemanShift(e.target.value as ShiftType)}
                className="flex-1 h-10 px-3 rounded-xl bg-[#F8FAFC] border border-slate-300 text-xs font-bold"
              >
                {SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs inline-flex items-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Dodaj</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* 4. PODGLĄD I EDYCJA PYTAŃ W SZABLONIE AUDYTU 5S */}
      <section className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#0F172A]" />
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#0F172A]">
                4. Szablon Pytań 5S ({activeTemplate?.questions.length || 0} pytań)
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Zmiany w treści pytań zapisują się automatycznie w pamięci lokalnej.
              </p>
            </div>
          </div>

          <select
            value={selectedPillarFilter}
            onChange={(e) => setSelectedPillarFilter(e.target.value as Pillar5S | 'ALL')}
            className="h-10 px-3 rounded-xl bg-[#F8FAFC] border-2 border-slate-300 text-xs font-extrabold text-[#0F172A]"
          >
            <option value="ALL">Wszystkie 5 filarów</option>
            {PILLARS_5S.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
          {visibleQuestions.map((q, idx) => (
            <div
              key={q.id}
              className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase px-2 py-0.5 rounded bg-[#0F172A] text-emerald-400">
                  #{idx + 1} • {q.pillar}
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteQuestion(q.id)}
                  className="text-xs font-bold text-red-600 hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Usuń
                </button>
              </div>

              <input
                type="text"
                value={q.text}
                onChange={(e) => handleQuestionEdit(q.id, 'text', e.target.value)}
                aria-label="Treść pytania kontrolnego"
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-bold text-[#0F172A]"
              />
              <input
                type="text"
                value={q.hint}
                onChange={(e) => handleQuestionEdit(q.id, 'hint', e.target.value)}
                aria-label="Podpowiedź do pytania"
                className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-600"
              />
            </div>
          ))}
        </div>

        {/* Formularz dodawania nowego pytania */}
        <form
          onSubmit={handleAddQuestion}
          className="pt-4 border-t border-slate-200 space-y-3"
        >
          <p className="text-xs font-extrabold uppercase text-slate-600">
            Dodaj nowe pytanie kontrolne do szablonu 5S
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={newQuestionPillar}
              onChange={(e) => setNewQuestionPillar(e.target.value as Pillar5S)}
              className="h-11 px-3 rounded-xl bg-[#F8FAFC] border border-slate-300 text-xs font-extrabold text-[#0F172A]"
            >
              {PILLARS_5S.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Treść pytania kontrolnego..."
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              className="sm:col-span-2 h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-300 text-xs sm:text-sm font-bold text-[#0F172A]"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              placeholder="Podpowiedź dla audytora (na co zwrócić uwagę na hali)..."
              value={newQuestionHint}
              onChange={(e) => setNewQuestionHint(e.target.value)}
              className="flex-1 h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-300 text-xs text-slate-700 font-medium"
            />
            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>Dodaj pytanie</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
