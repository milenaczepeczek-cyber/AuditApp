export type Pillar5S =
  | '1. Sortowanie (Seiri)'
  | '2. Systematyka (Seiton)'
  | '3. Sprzątanie (Seiso)'
  | '4. Standaryzacja (Seiketsu)'
  | '5. Samodyscyplina (Shitsuke)';

export const PILLARS_5S: Pillar5S[] = [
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
  pillar: Pillar5S;
  text: string;
  hint: string;
}

export interface AuditTemplate {
  id: string;
  name: string;
  description: string;
  questions: AuditQuestion[];
}

export interface AuditAnswer {
  questionId: string;
  pillar: Pillar5S;
  questionText: string;
  status: AnswerStatus;
  photoDataUrl?: string;
  priority?: DefectPriority;
  kaizenNote?: string;
  dueDate?: string; // YYYY-MM-DD
}

export interface CompletedAudit {
  id: string;
  date: string; // ISO string or YYYY-MM-DD HH:mm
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
}

export type NavTab = 'start' | 'history' | 'settings';
