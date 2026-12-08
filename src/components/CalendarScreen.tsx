import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Play,
  Plus,
  Repeat,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppStateData,
  CompletedAudit,
  RECURRENCE_LABELS,
  RecurrenceFrequency,
  ScheduledAuditRule,
  SHIFTS,
  ShiftType,
} from '../types';
import { toISODateInput } from '../utils/dateHelpers';
import {
  CalendarOccurrence,
  doesScheduleOccurOnDate,
  isOccurrenceCompleted,
  POLISH_MONTHS,
  POLISH_WEEKDAYS_SHORT,
} from '../utils/calendarHelpers';

interface CalendarScreenProps {
  data: AppStateData;
  reminders: CalendarOccurrence[];
  onUpdateData: (updater: (prev: AppStateData) => AppStateData) => void;
  onStartScheduledAudit: (rule: ScheduledAuditRule) => void;
  onViewAuditSummary: (audit: CompletedAudit) => void;
}

export const CalendarScreen: React.FC<CalendarScreenProps> = ({
  data,
  reminders,
  onUpdateData,
  onStartScheduledAudit,
  onViewAuditSummary,
}) => {
  const { schedules, audits, lines, foremen, templates } = data;
  const todayIso = toISODateInput(new Date());

  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => new Date().getMonth());
  const [selectedDateIso, setSelectedDateIso] = useState<string>(todayIso);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Stan powiadomień przeglądarki
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [toastMessage, setToastMessage] = useState<string>('');

  // Formularz nowego cyklicznego audytu
  const [formTitle, setFormTitle] = useState<string>('');
  const [formTemplateId, setFormTemplateId] = useState<string>(templates[0]?.id || '');
  const [formLineId, setFormLineId] = useState<string>(lines[0]?.id || '');
  const [formForemanId, setFormForemanId] = useState<string>(foremen[0]?.id || '');
  const [formShift, setFormShift] = useState<ShiftType>('Zmiana I');
  const [formStartDate, setFormStartDate] = useState<string>(todayIso);
  const [formTime, setFormTime] = useState<string>('09:00');
  const [formFrequency, setFormFrequency] = useState<RecurrenceFrequency>('WEEKLY');
  const [formReminder, setFormReminder] = useState<boolean>(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(''), 3800);
  };

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      showToast('Przeglądarka nie obsługuje systemowych powiadomień Push — aktywne są przypomnienia w aplikacji.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
      if (perm === 'granted') {
        new Notification('Kaizen.io — Przypomnienia aktywne!', {
          body: 'Będziesz otrzymywać powiadomienia o zaplanowanych audytach cyklicznych.',
          icon: './icon-192.png',
        });
        showToast('Włączono systemowe powiadomienia o audytach!');
      } else {
        showToast('Powiadomienia systemowe zablokowane — przypomnienia nadal działają na pasku w aplikacji.');
      }
    } catch {
      showToast('Aktywowano przypomnienia wewnątrz aplikacji Kaizen.io.');
    }
  };

  const handleSendTestReminder = () => {
    const sample = reminders[0];
    const bodyText = sample
      ? `${sample.rule.title} • Godz. ${sample.rule.reminderTime}`
      : 'Cotygodniowy Obchód 5S — Linia Montażowa A • Godz. 09:30';

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('🔔 Przypomnienie o audycie Kaizen.io', {
          body: bodyText,
          icon: './icon-192.png',
        });
      } catch {
        // fallback toast
      }
    }
    showToast(`🔔 Przypomnienie: ${bodyText}`);
  };

  // Nawigacja po miesiącach
  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDateIso(todayIso);
  };

  // Budowanie siatki dni miesiąca (Poniedziałek = 0 ... Niedziela = 6)
  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // getDay(): 0 = Nd, 1 = Pn ... 6 = Sb -> konwersja na Pn=0..Nd=6
    const startWeekday = (firstDay.getDay() + 6) % 7;

    const cells: {
      dateIso: string | null;
      dayNumber: number | null;
      planned: { rule: ScheduledAuditRule; completed: boolean; overdue: boolean }[];
      completedAudits: CompletedAudit[];
    }[] = [];

    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ dateIso: null, dayNumber: null, planned: [], completedAudits: [] });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const mm = String(viewMonth + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const iso = `${viewYear}-${mm}-${dd}`;

      const planned = schedules
        .filter((rule) => doesScheduleOccurOnDate(rule, iso))
        .map((rule) => {
          const completed = isOccurrenceCompleted(rule, iso, audits);
          return {
            rule,
            completed,
            overdue: iso < todayIso && !completed,
          };
        });

      const completedAudits = audits.filter((a) => a.dateShort === iso);

      cells.push({
        dateIso: iso,
        dayNumber: day,
        planned,
        completedAudits,
      });
    }

    return cells;
  }, [viewYear, viewMonth, schedules, audits, todayIso]);

  const selectedDayData = useMemo(() => {
    const planned = schedules
      .filter((rule) => doesScheduleOccurOnDate(rule, selectedDateIso))
      .map((rule) => {
        const completed = isOccurrenceCompleted(rule, selectedDateIso, audits);
        return {
          rule,
          completed,
          overdue: selectedDateIso < todayIso && !completed,
        };
      });
    const completedAudits = audits.filter((a) => a.dateShort === selectedDateIso);
    return { planned, completedAudits };
  }, [schedules, audits, selectedDateIso, todayIso]);

  const openAddModalForDate = (dateIso: string) => {
    const defaultLine = lines[0];
    const defaultForeman =
      foremen.find((f) => f.id === defaultLine?.defaultForemanId) || foremen[0];
    setFormStartDate(dateIso);
    setFormLineId(defaultLine?.id || '');
    setFormForemanId(defaultForeman?.id || '');
    setFormShift(defaultForeman?.defaultShift || 'Zmiana I');
    setFormTemplateId(templates[0]?.id || '');
    setFormTitle('');
    setFormFrequency('WEEKLY');
    setFormTime('09:00');
    setFormReminder(true);
    setIsAddModalOpen(true);
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const tpl = templates.find((t) => t.id === formTemplateId) || templates[0];
    const line = lines.find((l) => l.id === formLineId) || lines[0];
    if (!tpl || !line) return;

    const autoTitle =
      formTitle.trim() || `${RECURRENCE_LABELS[formFrequency]}: ${tpl.shortTag} — ${line.name}`;

    const newRule: ScheduledAuditRule = {
      id: `sched-${Date.now().toString(36)}`,
      title: autoTitle,
      templateId: tpl.id,
      lineId: line.id,
      foremanId: formForemanId || foremen[0]?.id || '',
      shift: formShift,
      startDate: formStartDate || todayIso,
      reminderTime: formTime || '09:00',
      frequency: formFrequency,
      reminderEnabled: formReminder,
      active: true,
      completedDates: [],
      dismissedReminderDates: [],
    };

    onUpdateData((prev) => ({
      ...prev,
      schedules: [newRule, ...prev.schedules],
    }));

    setIsAddModalOpen(false);
    setSelectedDateIso(newRule.startDate);
    showToast(`Dodano harmonogram cykliczny: ${newRule.title}`);
  };

  const handleToggleMarkDone = (ruleId: string, dateIso: string) => {
    onUpdateData((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) => {
        if (s.id !== ruleId) return s;
        const exists = s.completedDates.includes(dateIso);
        return {
          ...s,
          completedDates: exists
            ? s.completedDates.filter((d) => d !== dateIso)
            : [...s.completedDates, dateIso],
        };
      }),
    }));
  };

  const handleDismissReminder = (ruleId: string, dateIso: string) => {
    onUpdateData((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) => {
        if (s.id !== ruleId) return s;
        const prevDismissed = s.dismissedReminderDates || [];
        return {
          ...s,
          dismissedReminderDates: [...prevDismissed, dateIso],
        };
      }),
    }));
    showToast('Wyciszono przypomnienie na ten dzień.');
  };

  const handleToggleRuleReminder = (ruleId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) =>
        s.id === ruleId ? { ...s, reminderEnabled: !s.reminderEnabled } : s
      ),
    }));
  };

  const handleDeleteRule = (ruleId: string) => {
    if (!window.confirm('Czy na pewno usunąć ten cykliczny harmonogram audytów?')) return;
    onUpdateData((prev) => ({
      ...prev,
      schedules: prev.schedules.filter((s) => s.id !== ruleId),
    }));
    showToast('Usunięto harmonogram cykliczny.');
  };

  const pendingReminders = reminders.filter((r) => !r.isCompleted);

  return (
    <div className="space-y-6 pb-8">
      {/* Nagłówek Kalendarza + Przyciski Przypominajek i Dodawania Cyklu */}
      <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Harmonogram Obchodów i Alerty
          </span>
          <h1 className="text-2xl font-black text-white tracking-tight mt-0.5">
            Kalendarz i Cykliczne Audyty
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Planuj powtarzalne audyty 5S, BHP, Jakości i TPM z automatycznymi przypominajkami
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {notifPermission !== 'granted' ? (
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="h-11 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 font-extrabold text-xs inline-flex items-center gap-2 transition"
            >
              <BellRing className="w-4 h-4 text-amber-400" />
              <span>Włącz powiadomienia Push</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSendTestReminder}
              className="h-11 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-extrabold text-xs inline-flex items-center gap-2 transition"
            >
              <Bell className="w-4 h-4 text-emerald-400" />
              <span>Testuj przypominajkę</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openAddModalForDate(selectedDateIso)}
            className="h-11 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-black text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg shadow-amber-500/20 transition"
          >
            <CalendarPlus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Zaplanuj cykliczny audyt</span>
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs sm:text-sm font-bold flex items-center gap-2.5">
          <BellRing className="w-5 h-5 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* SEKCJA AKTYWNYCH PRZYPOMINAJEK (Zaległe, Dziś i Nadchodzące 5 dni) */}
      <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 space-y-3.5 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-black text-white">
              Centrum Przypomnień ({pendingReminders.length} nadchodzących)
            </h2>
          </div>
          <button
            type="button"
            onClick={handleSendTestReminder}
            className="text-xs font-extrabold text-amber-400 hover:underline"
          >
            Wyślij alert testowy
          </button>
        </div>

        {pendingReminders.length === 0 ? (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs sm:text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>Wszystkie zaplanowane audyty na najbliższe dni są wykonane!</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingReminders.map((occ) => {
              const line = lines.find((l) => l.id === occ.rule.lineId);
              const tpl = templates.find((t) => t.id === occ.rule.templateId);
              const foreman = foremen.find((f) => f.id === occ.rule.foremanId);

              return (
                <div
                  key={`${occ.rule.id}-${occ.dateIso}`}
                  className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                    occ.isOverdue
                      ? 'bg-rose-500/10 border-rose-500/40'
                      : occ.isToday
                      ? 'bg-amber-500/10 border-amber-500/40'
                      : 'bg-zinc-950 border-zinc-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            occ.isOverdue
                              ? 'bg-rose-600 text-white'
                              : occ.isToday
                              ? 'bg-amber-400 text-zinc-950'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          {occ.isOverdue
                            ? `ZALEGŁY • ${occ.dateIso}`
                            : occ.isToday
                            ? `DZIŚ • ${occ.rule.reminderTime}`
                            : `${occ.dateIso} • ${occ.rule.reminderTime}`}
                        </span>
                        <span className="text-[10px] font-extrabold text-zinc-400 px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800">
                          {RECURRENCE_LABELS[occ.rule.frequency]}
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-white">{occ.rule.title}</h3>
                      <p className="text-xs text-zinc-400">
                        {line?.name} • {tpl?.name} • Mistrz: {foreman?.name || '—'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDismissReminder(occ.rule.id, occ.dateIso)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition"
                      title="Wycisz przypomnienie na ten dzień"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onStartScheduledAudit(occ.rule)}
                      className="flex-1 py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Rozpocznij audyt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleMarkDone(occ.rule.id, occ.dateIso)}
                      className="py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 font-bold text-xs flex items-center gap-1.5 transition"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Odhacz</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SIATKA KALENDARZA MIESIĘCZNEGO + SZCZEGÓŁY WYBRANEGO DNIA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kalendarz Miesiąca (2 kolumny na desktopie) */}
        <section className="lg:col-span-2 bg-zinc-900/95 rounded-3xl border border-zinc-800 p-4 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CalendarIcon className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-black text-white">
                {POLISH_MONTHS[viewMonth]} {viewYear}
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="w-9 h-9 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 flex items-center justify-center transition"
                aria-label="Poprzedni miesiąc"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleJumpToday}
                className="h-9 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-amber-400 font-extrabold text-xs transition"
              >
                Dziś
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="w-9 h-9 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 flex items-center justify-center transition"
                aria-label="Następny miesiąc"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Nagłówki dni tygodnia */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-extrabold uppercase text-zinc-500">
            {POLISH_WEEKDAYS_SHORT.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Komórki dni */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.dateIso || !cell.dayNumber) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[64px] sm:min-h-[78px] rounded-2xl bg-zinc-950/30 border border-transparent"
                  />
                );
              }

              const isToday = cell.dateIso === todayIso;
              const isSelected = cell.dateIso === selectedDateIso;
              const hasOverdue = cell.planned.some((p) => p.overdue);
              const hasPending = cell.planned.some((p) => !p.completed && !p.overdue);
              const totalDone =
                cell.completedAudits.length +
                cell.planned.filter((p) => p.completed).length;

              return (
                <button
                  key={cell.dateIso}
                  type="button"
                  onClick={() => setSelectedDateIso(cell.dateIso!)}
                  className={`min-h-[64px] sm:min-h-[78px] p-1.5 sm:p-2 rounded-2xl border text-left flex flex-col justify-between transition ${
                    isSelected
                      ? 'bg-amber-400/15 border-amber-400 ring-1 ring-amber-400/50'
                      : isToday
                      ? 'bg-zinc-950 border-amber-500/50'
                      : 'bg-zinc-950/80 border-zinc-800/90 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs sm:text-sm font-black ${
                        isToday
                          ? 'px-1.5 py-0.5 rounded-md bg-amber-400 text-zinc-950'
                          : isSelected
                          ? 'text-white'
                          : 'text-zinc-300'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    {cell.planned.length > 0 && (
                      <Repeat className="w-3 h-3 text-zinc-500 hidden sm:block" />
                    )}
                  </div>

                  {/* Znaczniki audytów w danym dniu */}
                  <div className="space-y-1 mt-1">
                    {hasOverdue && (
                      <div className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[9px] sm:text-[10px] font-extrabold truncate">
                        ! Zaległy
                      </div>
                    )}
                    {hasPending && (
                      <div className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[9px] sm:text-[10px] font-extrabold truncate">
                        • Plan ({cell.planned.filter((p) => !p.completed).length})
                      </div>
                    )}
                    {totalDone > 0 && (
                      <div className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] sm:text-[10px] font-extrabold truncate">
                        ✓ {cell.completedAudits[0] ? `${cell.completedAudits[0].scorePercent}%` : 'OK'}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legenda */}
          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-bold text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              Zaplanowany cykliczny
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              Zaległy do wykonania
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              Wykonany audyt
            </span>
          </div>
        </section>

        {/* Panel wybranego dnia (1 kolumna) */}
        <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 shadow-xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div>
                <span className="text-[11px] font-extrabold uppercase text-amber-400">
                  Wybrany dzień
                </span>
                <h3 className="text-lg font-black text-white">{selectedDateIso}</h3>
              </div>
              <button
                type="button"
                onClick={() => openAddModalForDate(selectedDateIso)}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-400 border border-zinc-700 font-extrabold text-xs inline-flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Dodaj</span>
              </button>
            </div>

            {/* Zaplanowane w tym dniu */}
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold uppercase text-zinc-400">
                Zaplanowane z cyklu ({selectedDayData.planned.length})
              </p>
              {selectedDayData.planned.length === 0 ? (
                <p className="text-xs text-zinc-500 bg-zinc-950 p-3 rounded-2xl border border-zinc-800">
                  Brak zaplanowanych obchodów cyklicznych w tym dniu.
                </p>
              ) : (
                selectedDayData.planned.map(({ rule, completed, overdue }) => {
                  const line = lines.find((l) => l.id === rule.lineId);
                  const tpl = templates.find((t) => t.id === rule.templateId);
                  return (
                    <div
                      key={rule.id}
                      className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-zinc-900 text-amber-400 border border-zinc-800 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {rule.reminderTime} • {RECURRENCE_LABELS[rule.frequency]}
                        </span>
                        {completed ? (
                          <span className="text-[10px] font-black text-emerald-400">
                            ✓ WYKONANY
                          </span>
                        ) : overdue ? (
                          <span className="text-[10px] font-black text-rose-400">ZALEGŁY</span>
                        ) : null}
                      </div>
                      <div>
                        <p className="text-sm font-black text-white">{rule.title}</p>
                        <p className="text-xs text-zinc-400">
                          {line?.name} • {tpl?.shortTag}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {!completed && (
                          <button
                            type="button"
                            onClick={() => onStartScheduledAudit(rule)}
                            className="flex-1 py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs flex items-center justify-center gap-1"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Wykonaj teraz</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleMarkDone(rule.id, selectedDateIso)}
                          className="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 font-bold text-xs"
                        >
                          {completed ? 'Cofnij odhaczenie' : 'Odhacz'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Zrealizowane audyty w tym dniu */}
            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-extrabold uppercase text-zinc-400">
                Ukończone raporty ({selectedDayData.completedAudits.length})
              </p>
              {selectedDayData.completedAudits.length === 0 ? (
                <p className="text-xs text-zinc-500 bg-zinc-950 p-3 rounded-2xl border border-zinc-800">
                  Brak zapisanych raportów z tego dnia.
                </p>
              ) : (
                selectedDayData.completedAudits.map((audit) => (
                  <div
                    key={audit.id}
                    className="p-3.5 rounded-2xl bg-zinc-950 border border-emerald-500/30 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-white truncate">{audit.lineName}</p>
                      <p className="text-[11px] text-amber-400 truncate">{audit.templateName}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-black text-xs">
                        {audit.scorePercent}%
                      </span>
                      <button
                        type="button"
                        onClick={() => onViewAuditSummary(audit)}
                        className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white"
                        title="Otwórz raport PDF"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => openAddModalForDate(selectedDateIso)}
            className="w-full py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700 font-extrabold text-xs flex items-center justify-center gap-2 transition"
          >
            <CalendarPlus className="w-4 h-4 text-amber-400" />
            <span>Zaplanuj audyt od {selectedDateIso}</span>
          </button>
        </section>
      </div>

      {/* LISTA WSZYSTKICH SERII CYKLICZNYCH */}
      <section className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Repeat className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-black text-white">
              Aktywne Serie Cyklicznych Audytów ({schedules.length})
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {schedules.map((rule) => {
            const line = lines.find((l) => l.id === rule.lineId);
            const tpl = templates.find((t) => t.id === rule.templateId);
            const foreman = foremen.find((f) => f.id === rule.foremanId);

            return (
              <div
                key={rule.id}
                className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-400 border border-amber-400/30">
                        {RECURRENCE_LABELS[rule.frequency]}
                      </span>
                      <span className="text-[11px] font-bold text-zinc-400">
                        Start: {rule.startDate} • Godz. {rule.reminderTime}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-white mt-1.5">
                      {rule.title}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {line?.name} • {tpl?.name} • {rule.shift} ({foreman?.name})
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleRuleReminder(rule.id)}
                      className={`p-2 rounded-xl border transition ${
                        rule.reminderEnabled
                          ? 'bg-amber-400/15 border-amber-400/30 text-amber-400'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                      }`}
                      title={
                        rule.reminderEnabled
                          ? 'Przypominajka włączona (kliknij aby wyłączyć)'
                          : 'Przypominajka wyłączona'
                      }
                    >
                      {rule.reminderEnabled ? (
                        <Bell className="w-4 h-4" />
                      ) : (
                        <BellOff className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRule(rule.id)}
                      className="p-2 rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-zinc-800 text-rose-400 transition"
                      title="Usuń cykl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* MODAL DODAWANIA NOWEGO CYKLICZNEGO AUDYTU */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-zinc-900 w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl border border-zinc-800 shadow-2xl overflow-hidden">
            <div className="bg-zinc-950 px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-extrabold uppercase text-amber-400">
                  Harmonogram i Przypominajka
                </span>
                <h3 className="text-lg font-black text-white">
                  Zaplanuj Cykliczny Audyt
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSchedule} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                  Nazwa harmonogramu (opcjonalnie)
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="np. Cotygodniowy Audyt BHP — Montaż A"
                  className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none text-sm font-bold text-white placeholder:text-zinc-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Rodzaj audytu
                  </label>
                  <select
                    value={formTemplateId}
                    onChange={(e) => setFormTemplateId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white"
                  >
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Linia produkcyjna
                  </label>
                  <select
                    value={formLineId}
                    onChange={(e) => {
                      setFormLineId(e.target.value);
                      const ln = lines.find((l) => l.id === e.target.value);
                      if (ln) setFormForemanId(ln.defaultForemanId);
                    }}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white"
                  >
                    {lines.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Mistrz linii
                  </label>
                  <select
                    value={formForemanId}
                    onChange={(e) => setFormForemanId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white"
                  >
                    {foremen.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Zmiana
                  </label>
                  <select
                    value={formShift}
                    onChange={(e) => setFormShift(e.target.value as ShiftType)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white"
                  >
                    {SHIFTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Wybór cykliczności */}
              <div>
                <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1.5">
                  Częstotliwość powtarzania (Cykl)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(RECURRENCE_LABELS) as RecurrenceFrequency[]).map((freq) => {
                    const active = formFrequency === freq;
                    return (
                      <button
                        key={freq}
                        type="button"
                        onClick={() => setFormFrequency(freq)}
                        className={`py-2.5 px-2.5 rounded-xl text-xs font-extrabold border transition ${
                          active
                            ? 'bg-amber-400 text-zinc-950 border-amber-400'
                            : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                        }`}
                      >
                        {RECURRENCE_LABELS[freq]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Data pierwszego audytu
                  </label>
                  <input
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white [color-scheme:dark]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase text-zinc-400 mb-1">
                    Godzina przypominajki
                  </label>
                  <input
                    type="time"
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-700 text-xs sm:text-sm font-bold text-white [color-scheme:dark]"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <BellRing className="w-4 h-4 text-amber-400" />
                  <span className="text-xs sm:text-sm font-bold text-white">
                    Włącz automatyczne przypominajki przed obchodem
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={formReminder}
                  onChange={(e) => setFormReminder(e.target.checked)}
                  className="w-5 h-5 accent-amber-400 rounded"
                />
              </label>

              <div className="pt-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="py-3 px-4 rounded-xl bg-zinc-800 text-zinc-200 font-extrabold text-xs sm:text-sm"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950 font-black text-xs sm:text-sm shadow-lg shadow-amber-500/20"
                >
                  Zapisz w kalendarzu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
