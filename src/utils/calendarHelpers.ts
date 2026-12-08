import { CompletedAudit, ScheduledAuditRule } from '../types';
import { toISODateInput } from './dateHelpers';

export function parseISODateLocal(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function diffCalendarDays(startIso: string, targetIso: string): number {
  const d1 = parseISODateLocal(startIso);
  const d2 = parseISODateLocal(targetIso);
  return Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
}

export function doesScheduleOccurOnDate(
  rule: ScheduledAuditRule,
  targetDateIso: string
): boolean {
  if (!rule.active) return false;
  if (targetDateIso < rule.startDate) return false;

  const start = parseISODateLocal(rule.startDate);
  const target = parseISODateLocal(targetDateIso);
  const diffDays = diffCalendarDays(rule.startDate, targetDateIso);

  switch (rule.frequency) {
    case 'ONCE':
      return targetDateIso === rule.startDate;
    case 'DAILY_WORKDAYS': {
      const dow = target.getDay(); // 0 = Nd, 6 = Sb
      return dow >= 1 && dow <= 5;
    }
    case 'WEEKLY':
      return diffDays >= 0 && diffDays % 7 === 0;
    case 'BIWEEKLY':
      return diffDays >= 0 && diffDays % 14 === 0;
    case 'MONTHLY': {
      const startDay = start.getDate();
      const lastDayOfTargetMonth = new Date(
        target.getFullYear(),
        target.getMonth() + 1,
        0
      ).getDate();
      const effectiveDay = Math.min(startDay, lastDayOfTargetMonth);
      return target.getDate() === effectiveDay;
    }
    default:
      return false;
  }
}

export function isOccurrenceCompleted(
  rule: ScheduledAuditRule,
  dateIso: string,
  audits: CompletedAudit[]
): boolean {
  if (rule.completedDates.includes(dateIso)) return true;
  return audits.some(
    (a) =>
      a.dateShort === dateIso &&
      (a.scheduledRuleId === rule.id ||
        (a.lineId === rule.lineId && a.templateId === rule.templateId))
  );
}

export interface CalendarOccurrence {
  rule: ScheduledAuditRule;
  dateIso: string;
  isCompleted: boolean;
  isOverdue: boolean;
  isToday: boolean;
}

export function getRemindersList(
  schedules: ScheduledAuditRule[],
  audits: CompletedAudit[],
  lookbackDays = 7,
  lookaheadDays = 5
): CalendarOccurrence[] {
  const now = new Date();
  const todayIso = toISODateInput(now);
  const results: CalendarOccurrence[] = [];

  for (let offset = -lookbackDays; offset <= lookaheadDays; offset += 1) {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    const iso = toISODateInput(d);

    schedules.forEach((rule) => {
      if (!rule.active || !rule.reminderEnabled) return;
      if (rule.dismissedReminderDates?.includes(iso)) return;
      if (!doesScheduleOccurOnDate(rule, iso)) return;

      const completed = isOccurrenceCompleted(rule, iso, audits);
      // Dla dni przeszłych pokazujemy tylko niewykonane (zaległe)
      if (offset < 0 && completed) return;

      results.push({
        rule,
        dateIso: iso,
        isCompleted: completed,
        isOverdue: iso < todayIso && !completed,
        isToday: iso === todayIso,
      });
    });
  }

  return results.sort((a, b) => {
    if (a.dateIso !== b.dateIso) return a.dateIso.localeCompare(b.dateIso);
    return a.rule.reminderTime.localeCompare(b.rule.reminderTime);
  });
}

export const POLISH_MONTHS = [
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień',
];

export const POLISH_WEEKDAYS_SHORT = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'];
