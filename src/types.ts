export type AuditCategory = string;

export const PILLARS_5S: string[] = [
  '1. Sortowanie (Seiri)',
  '2. Systematyka (Seiton)',
  '3. Sprzątanie (Seiso)',
  '4. Standaryzacja (Seiketsu)',
  '5. Samodyscyplina (Shitsuke)',
];

export type AnswerStatus = 'OK' | 'ERROR' | 'NA';

export type DefectPriority = 'LOW' | 'MEDIUM' | 'CRITICAL';

export type ShiftType = 'Zmiana I' | 'Zmiana II' | 'Zmiana III';

export const SHIFTS: ShiftType[] = ['Zmiana I', 'Zmiana II', 'Zmiana III'];

export type AuditIconKey = '5s' | 'bhp' | 'quality' | 'tpm' | 'custom';

export type RecurrenceFrequency =
  | 'ONCE'
  | 'DAILY_WORKDAYS'
  | 'WEEKLY'
  | 'BIWEEKLY'
  | 'MONTHLY';

export const RECURRENCE_LABELS: Record<RecurrenceFrequency, string> = {
  ONCE: 'Jednorazowo',
  DAILY_WORKDAYS: 'Codziennie (Pn–Pt)',
  WEEKLY: 'Co tydzień',
  BIWEEKLY: 'Co 2 tygodnie',
  MONTHLY: 'Co miesiąc',
};

export interface ScheduledAuditRule {
  id: string;
  title: string;
  templateId: string;
  lineId: string;
  foremanId: string;
  shift: ShiftType;
  startDate: string; // YYYY-MM-DD
  reminderTime: string; // HH:mm
  frequency: RecurrenceFrequency;
  reminderEnabled: boolean;
  active: boolean;
  completedDates: string[]; // Lista dat YYYY-MM-DD, w których wykonano lub odhaczono ten cykl
  dismissedReminderDates?: string[]; // Daty YYYY-MM-DD wyciszonych przypomnień
}

export interface DashboardWidgetConfig {
  chartStyle: 'area' | 'bar';
  defaultPeriod: 'prev_month' | 'current_month' | 'last_90_days' | 'all';
  showKpiCards: boolean;
  showTrendChart: boolean;
  showCategoryDonut: boolean;
  showLineRanking: boolean;
  showExecutiveNote: boolean;
  executiveNoteTitle: string;
  executiveNoteContent: string;
}

export interface ProductionLine {
  id: string;
  name: string;
  code: string;
  defaultForemanId: string;
}

export interface Foreman {
  id: string;
  name: string;
  role: string;
  defaultShift: ShiftType;
}

export interface AuditQuestion {
  id: string;
  pillar: AuditCategory;
  text: string;
  hint: string;
}

export interface AuditTemplate {
  id: string;
  name: string;
  shortTag: string;
  iconKey: AuditIconKey;
  accentColor: 'amber' | 'emerald' | 'sky' | 'violet' | 'rose';
  description: string;
  categories: string[];
  questions: AuditQuestion[];
}

export interface AuditAnswer {
  questionId: string;
  pillar: AuditCategory;
  questionText: string;
  status: AnswerStatus;
  photoDataUrl?: string;
  priority?: DefectPriority;
  kaizenNote?: string;
  dueDate?: string; // YYYY-MM-DD
}

export interface CompletedAudit {
  id: string;
  date: string; // YYYY-MM-DD HH:mm
  dateShort: string; // YYYY-MM-DD
  companyName: string;
  lineId: string;
  lineName: string;
  shift: ShiftType;
  foremanId: string;
  foremanName: string;
  templateId: string;
  templateName: string;
  auditorName: string;
  scorePercent: number;
  okCount: number;
  errorCount: number;
  naCount: number;
  answers: AuditAnswer[];
  scheduledRuleId?: string;
}

export interface CompanySettings {
  companyName: string;
  companySubtitle: string;
  defaultAuditorName: string;
  targetScorePercent: number;
}

export interface AppStateData {
  settings: CompanySettings;
  lines: ProductionLine[];
  foremen: Foreman[];
  templates: AuditTemplate[];
  audits: CompletedAudit[];
  schedules: ScheduledAuditRule[];
  dashboardConfig: DashboardWidgetConfig;
}

export type NavTab = 'start' | 'calendar' | 'history' | 'settings';
