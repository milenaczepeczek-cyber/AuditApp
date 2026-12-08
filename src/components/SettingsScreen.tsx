import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Factory,
  FolderPlus,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import {
  AppStateData,
  AuditQuestion,
  AuditTemplate,
  Foreman,
  ProductionLine,
  SHIFTS,
  ShiftType,
} from '../types';
import { getTemplateAccentClasses, renderTemplateIcon } from './StartScreen';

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

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    templates[0]?.id || ''
  );
  const activeTemplate =
    templates.find((t) => t.id === selectedTemplateId) || templates[0];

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

  // Nowy rodzaj audytu (szablon)
  const [newTplName, setNewTplName] = useState('');
  const [newTplDesc, setNewTplDesc] = useState('');

  // Edycja szablonu pytań
  const [selectedPillarFilter, setSelectedPillarFilter] = useState<string>('ALL');
  const [newQuestionPillar, setNewQuestionPillar] = useState<string>('');
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionHint, setNewQuestionHint] = useState('');

  const showToast = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(''), 3200);
  };

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    onUpdateData((prev) => ({
      ...prev,
      settings: {
        companyName: companyName.trim(),
        companySubtitle: companySubtitle.trim(),
        defaultAuditorName: defaultAuditor.trim() || 'Audytor Kaizen.io',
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

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplName.trim()) return;
    const defaultCategories = [
      '1. Przygotowanie i Dokumentacja',
      '2. Stanowisko i Proces',
      '3. Bezpieczeństwo i Porządek',
    ];
    const created: AuditTemplate = {
      id: `tpl-${Date.now().toString(36)}`,
      name: newTplName.trim(),
      shortTag: 'WŁASNY AUDYT',
      iconKey: 'custom',
      accentColor: 'rose',
      description:
        newTplDesc.trim() || 'Własna lista kontrolna skonfigurowana dla potrzeb zakładu.',
      categories: defaultCategories,
      questions: [
        {
          id: `q-${Date.now().toString(36)}-1`,
          pillar: defaultCategories[0],
          text: 'Czy wymagana dokumentacja stanowiskowa jest kompletna i aktualna?',
          hint: 'Sprawdź instrukcje oraz potwierdzenia z bieżącej zmiany.',
        },
        {
          id: `q-${Date.now().toString(36)}-2`,
          pillar: defaultCategories[1],
          text: 'Czy proces przebiega zgodnie ze zdefiniowanym standardem jakościowym?',
          hint: 'Zweryfikuj parametry pracy oraz oznaczenia pojemników.',
        },
        {
          id: `q-${Date.now().toString(36)}-3`,
          pillar: defaultCategories[2],
          text: 'Czy stanowisko jest czyste, bezpieczne i wolne od zagrożeń?',
          hint: 'Oceń drożność przejść i dostęp do wyłączników bezpieczeństwa.',
        },
      ],
    };
    onUpdateData((prev) => ({
      ...prev,
      templates: [...prev.templates, created],
    }));
    setSelectedTemplateId(created.id);
    setSelectedPillarFilter('ALL');
    setNewTplName('');
    setNewTplDesc('');
    showToast(`Utworzono nowy rodzaj audytu: ${created.name}`);
  };

  const handleQuestionEdit = (
    questionId: string,
    field: 'text' | 'hint',
    value: string
  ) => {
    if (!activeTemplate) return;
    onUpdateData((prev) => ({
      ...prev,
      templates: prev.templates.map((tpl) =>
        tpl.id === activeTemplate.id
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
    if (!activeTemplate || !newQuestionText.trim()) return;
    const chosenPillar =
      newQuestionPillar.trim() || activeTemplate.categories[0] || '1. Obszar ogólny';
    const created: AuditQuestion = {
      id: `q-${Date.now().toString(36)}`,
      pillar: chosenPillar,
      text: newQuestionText.trim(),
      hint:
        newQuestionHint.trim() ||
        'Zweryfikuj zgodność ze standardem wizualnym stanowiska.',
    };
    onUpdateData((prev) => ({
      ...prev,
      templates: prev.templates.map((tpl) =>
        tpl.id === activeTemplate.id
          ? {
              ...tpl,
              categories: tpl.categories.includes(chosenPillar)
                ? tpl.categories
                : [...tpl.categories, chosenPillar],
              questions: [...tpl.questions, created],
            }
          : tpl
      ),
    }));
    setNewQuestionText('');
    setNewQuestionHint('');
    showToast(`Dodano pytanie do szablonu: ${activeTemplate.name}`);
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (!activeTemplate || activeTemplate.questions.length <= 2) {
      window.alert('Szablon audytu powinien zawierać minimum 2 pytania.');
      return;
    }
    onUpdateData((prev) => ({
      ...prev,
      templates: prev.templates.map((tpl) =>
        tpl.id === activeTemplate.id
          ? {
              ...tpl,
              questions: tpl.questions.filter((q) => q.id !== questionId),
            }
          : tpl
      ),
    }));
    showToast('Usunięto pytanie z wybranego szablonu.');
  };

  const handleConfirmResetDemo = () => {
    if (
      window.confirm(
        'Czy na pewno zresetować wszystkie dane (historię audytów, linie, mistrzów i szablony) do fabrycznego stanu DEMO?'
      )
    ) {
      onResetDemo();
      setCompanyName('Zakład Produkcyjny Alfa Sp. z o.o.');
      setCompanySubtitle('Zakład Produkcji Przemysłowej • System Audytów 5S, BHP, Jakości i TPM');
      setDefaultAuditor('inż. Krzysztof Adamski');
      setTargetScore(85);
      showToast('Przywrócono fabryczne dane demonstracyjne Kaizen.io.');
    }
  };

  const templateCategories = activeTemplate?.categories || [];
  const visibleQuestions =
    selectedPillarFilter === 'ALL'
      ? activeTemplate?.questions || []
      : (activeTemplate?.questions || []).filter((q) => q.pillar === selectedPillarFilter);

  return (
    <div className="space-y-6 pb-8">
      <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-400">
            Administracja Zakładu i Szablonów
          </span>
          <h1 className="text-2xl font-black text-white tracking-tight mt-0.5">
            Ustawienia Systemu Kaizen<span className="text-amber-400">.io</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={handleConfirmResetDemo}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-extrabold text-xs sm:text-sm transition"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Resetuj dane demo</span>
        </button>
      </div>

      {savedBanner && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs sm:text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* 1. DANE FIRMY */}
      <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
          <Building2 className="w-5 h-5 text-amber-400" />
          <h2 className="text-base sm:text-lg font-black text-white">
            1. Dane Zakładu / Firmy (Widoczne na Ekranie Startowym i w PDF)
          </h2>
        </div>

        <form onSubmit={handleSaveCompany} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1.5">
              Nazwa firmy / zakładu
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none text-sm font-bold text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1.5">
              Podtytuł / Wydział
            </label>
            <input
              type="text"
              value={companySubtitle}
              onChange={(e) => setCompanySubtitle(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none text-sm font-bold text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1.5">
              Domyślny audytor
            </label>
            <input
              type="text"
              value={defaultAuditor}
              onChange={(e) => setDefaultAuditor(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none text-sm font-bold text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1.5">
              Cel wynikowy zakładu (%)
            </label>
            <input
              type="number"
              min={50}
              max={100}
              value={targetScore}
              onChange={(e) => setTargetScore(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none text-sm font-bold text-white"
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-sm transition shadow-md shadow-amber-500/15"
            >
              <Save className="w-4 h-4" />
              <span>Zapisz dane firmy</span>
            </button>
          </div>
        </form>
      </section>

      {/* 2. LINIE I MISTRZOWIE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Linie */}
        <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
            <Factory className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-black text-white">
              2. Linie i Obszary Produkcyjne ({lines.length})
            </h2>
          </div>

          <div className="space-y-2.5">
            {lines.map((line) => (
              <div
                key={line.id}
                className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 mr-2">
                    {line.code}
                  </span>
                  <span className="font-extrabold text-sm text-white">{line.name}</span>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={line.defaultForemanId}
                    onChange={(e) => handleUpdateLineForeman(line.id, e.target.value)}
                    aria-label={`Mistrz dla ${line.name}`}
                    className="h-9 px-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-bold text-white"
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
                    className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/15 transition"
                    title="Usuń linię"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddLine} className="pt-3 border-t border-zinc-800 space-y-2.5">
            <p className="text-xs font-extrabold uppercase text-zinc-400">Dodaj nową linię</p>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Nazwa linii (np. Spawalnia C)"
                value={newLineName}
                onChange={(e) => setNewLineName(e.target.value)}
                className="col-span-2 h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-bold text-white placeholder:text-zinc-600"
              />
              <input
                type="text"
                placeholder="Kod (SPW-04)"
                value={newLineCode}
                onChange={(e) => setNewLineCode(e.target.value)}
                className="h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-bold text-white placeholder:text-zinc-600"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={newLineForemanId}
                onChange={(e) => setNewLineForemanId(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-bold text-white"
              >
                {foremen.map((f) => (
                  <option key={f.id} value={f.id}>
                    Mistrz: {f.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Dodaj</span>
              </button>
            </div>
          </form>
        </section>

        {/* Mistrzowie */}
        <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
            <Users className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-black text-white">
              3. Mistrzowie Linii i Zmian ({foremen.length})
            </h2>
          </div>

          <div className="space-y-2.5">
            {foremen.map((f) => (
              <div
                key={f.id}
                className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-extrabold text-sm text-white">{f.name}</p>
                  <p className="text-xs text-zinc-400 font-semibold">
                    {f.role} • {f.defaultShift}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteForeman(f.id)}
                  className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/15 transition"
                  title="Usuń mistrza"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddForeman} className="pt-3 border-t border-zinc-800 space-y-2.5">
            <p className="text-xs font-extrabold uppercase text-zinc-400">Dodaj mistrza linii</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Imię i nazwisko"
                value={newForemanName}
                onChange={(e) => setNewForemanName(e.target.value)}
                className="h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-bold text-white placeholder:text-zinc-600"
              />
              <input
                type="text"
                placeholder="Stanowisko (np. Mistrz CNC)"
                value={newForemanRole}
                onChange={(e) => setNewForemanRole(e.target.value)}
                className="h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-bold text-white placeholder:text-zinc-600"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={newForemanShift}
                onChange={(e) => setNewForemanShift(e.target.value as ShiftType)}
                className="flex-1 h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-bold text-white"
              >
                {SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Dodaj</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* 4. RODZAJE AUDYTÓW I PRZYPISANE PYTANIA */}
      <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                4. Rodzaje Audytów i Przypisane Listy Pytań ({templates.length} szablony)
              </h2>
              <p className="text-xs text-zinc-400 font-medium">
                Wybierz rodzaj audytu poniżej, aby przeglądać lub edytować przypisane do niego pytania
              </p>
            </div>
          </div>

          {activeTemplate && (
            <select
              value={selectedPillarFilter}
              onChange={(e) => setSelectedPillarFilter(e.target.value)}
              className="h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-extrabold text-white"
            >
              <option value="ALL">Wszystkie sekcje ({activeTemplate.questions.length} pytań)</option>
              {templateCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Karty przełączania między szablonami audytów */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {templates.map((tpl) => {
            const isSelected = tpl.id === activeTemplate?.id;
            const accent = getTemplateAccentClasses(tpl.accentColor);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setSelectedTemplateId(tpl.id);
                  setSelectedPillarFilter('ALL');
                  setNewQuestionPillar(tpl.categories[0] || '');
                }}
                className={`text-left p-3.5 rounded-2xl border transition flex items-start gap-3 ${
                  isSelected
                    ? accent.activeRing
                    : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${accent.iconBox}`}
                >
                  {renderTemplateIcon(tpl.iconKey, 'w-4 h-4')}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-white truncate">{tpl.name}</p>
                  <p className="text-[11px] font-bold text-zinc-400 mt-0.5">
                    {tpl.questions.length} pytań przypisanych
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Lista pytań wybranego szablonu */}
        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {visibleQuestions.map((q, idx) => (
            <div
              key={q.id}
              className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-zinc-900 text-amber-400 border border-zinc-800">
                  #{idx + 1} • {q.pillar}
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteQuestion(q.id)}
                  className="text-xs font-bold text-rose-400 hover:underline inline-flex items-center gap-1"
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
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-amber-400 focus:outline-none text-xs sm:text-sm font-bold text-white"
              />
              <input
                type="text"
                value={q.hint}
                onChange={(e) => handleQuestionEdit(q.id, 'hint', e.target.value)}
                aria-label="Podpowiedź do pytania"
                className="w-full px-3 py-1.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 focus:border-amber-400 focus:outline-none text-xs text-zinc-400"
              />
            </div>
          ))}
        </div>

        {/* Dodawanie nowego pytania do aktywnego szablonu */}
        {activeTemplate && (
          <form
            onSubmit={handleAddQuestion}
            className="pt-4 border-t border-zinc-800 space-y-3"
          >
            <p className="text-xs font-extrabold uppercase text-zinc-300">
              Dodaj pytanie do audytu: <span className="text-amber-400">{activeTemplate.name}</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={newQuestionPillar || templateCategories[0] || ''}
                onChange={(e) => setNewQuestionPillar(e.target.value)}
                className="h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-extrabold text-white"
              >
                {templateCategories.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Treść nowego pytania kontrolnego..."
                value={newQuestionText}
                onChange={(e) => setNewQuestionText(e.target.value)}
                className="sm:col-span-2 h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white placeholder:text-zinc-600"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                placeholder="Podpowiedź dla audytora (na co zwrócić uwagę na hali)..."
                value={newQuestionHint}
                onChange={(e) => setNewQuestionHint(e.target.value)}
                className="flex-1 h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 text-xs text-zinc-300 font-medium placeholder:text-zinc-600"
              />
              <button
                type="submit"
                className="h-11 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Dodaj pytanie</span>
              </button>
            </div>
          </form>
        )}

        {/* Tworzenie zupełnie nowego rodzaju audytu */}
        <form
          onSubmit={handleCreateTemplate}
          className="pt-4 border-t border-zinc-800 space-y-2.5"
        >
          <p className="text-xs font-extrabold uppercase text-zinc-400 flex items-center gap-1.5">
            <FolderPlus className="w-4 h-4 text-emerald-400" />
            Utwórz własny nowy rodzaj audytu
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              placeholder="Nazwa nowego audytu (np. Audyt Ekologiczny ISO 14001)"
              value={newTplName}
              onChange={(e) => setNewTplName(e.target.value)}
              className="flex-1 h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white placeholder:text-zinc-600"
            />
            <input
              type="text"
              placeholder="Krótki opis zakresu..."
              value={newTplDesc}
              onChange={(e) => setNewTplDesc(e.target.value)}
              className="flex-1 h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 text-xs text-zinc-300 placeholder:text-zinc-600"
            />
            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Nowy szablon</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
