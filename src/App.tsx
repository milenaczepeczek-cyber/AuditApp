import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppStateData,
  CompletedAudit,
  NavTab,
  ScheduledAuditRule,
} from './types';
import {
  loadAppState,
  resetAppStateToDemo,
  saveAppState,
} from './utils/storage';
import {
  pushStateToBackend,
  resetBackendDatabase,
  SyncConnectionMode,
  syncInitialStateWithBackend,
} from './utils/apiClient';
import { getRemindersList } from './utils/calendarHelpers';
import { Layout } from './components/Layout';
import { StartScreen } from './components/StartScreen';
import {
  AuditConfigModal,
  AuditSessionConfig,
} from './components/AuditConfigModal';
import { ActiveAuditScreen } from './components/ActiveAuditScreen';
import { AuditSummaryScreen } from './components/AuditSummaryScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { CalendarScreen } from './components/CalendarScreen';
import { SettingsScreen } from './components/SettingsScreen';

export const App: React.FC = () => {
  const [appData, setAppData] = useState<AppStateData>(() => loadAppState());
  const [syncMode, setSyncMode] = useState<SyncConnectionMode>('checking');
  const [activeTab, setActiveTab] = useState<NavTab>('start');

  // Modal konfiguracji audytu (Krok 1)
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);
  const [preselectedLineId, setPreselectedLineId] = useState<string | undefined>(
    undefined
  );
  const [preselectedTemplateId, setPreselectedTemplateId] = useState<
    string | undefined
  >(undefined);

  // Aktywny obchód na hali
  const [activeSession, setActiveSession] = useState<AuditSessionConfig | null>(
    null
  );

  // Podgląd zakończonego lub historycznego audytu
  const [summaryAudit, setSummaryAudit] = useState<{
    audit: CompletedAudit;
    justCompleted: boolean;
  } | null>(null);

  const isInitialSyncDoneRef = useRef<boolean>(false);
  const notifiedRulesRef = useRef<Set<string>>(new Set());

  // Inicjalna synchronizacja z backendem Node.js REST API (jeśli dostępny)
  useEffect(() => {
    let mounted = true;
    syncInitialStateWithBackend(appData).then(({ mode, state }) => {
      if (!mounted) return;
      setSyncMode(mode);
      setAppData(state);
      saveAppState(state);
      isInitialSyncDoneRef.current = true;
    });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Zapis do localStorage + debounced PUT /api/state do backendu
  useEffect(() => {
    saveAppState(appData);
    if (!isInitialSyncDoneRef.current) return;
    const timer = window.setTimeout(() => {
      pushStateToBackend(appData).then((ok) => {
        if (ok && syncMode !== 'backend-api') {
          setSyncMode('backend-api');
        }
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [appData, syncMode]);

  // Lista aktywnych przypomnień z kalendarza cyklicznego
  const reminders = useMemo(
    () => getRemindersList(appData.schedules, appData.audits),
    [appData.schedules, appData.audits]
  );

  const urgentCount = useMemo(
    () => reminders.filter((r) => !r.isCompleted && (r.isOverdue || r.isToday)).length,
    [reminders]
  );

  // Automatyczny sprawdzacz godziny przypominajki w tle (co 45 sekund)
  useEffect(() => {
    const checkDueTime = () => {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
        return;
      }
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      reminders.forEach((occ) => {
        if (!occ.isToday || occ.isCompleted) return;
        const key = `${occ.rule.id}-${occ.dateIso}`;
        if (notifiedRulesRef.current.has(key)) return;
        if (hhmm >= occ.rule.reminderTime) {
          notifiedRulesRef.current.add(key);
          try {
            new Notification('🔔 Czas na zaplanowany audyt — Kaizen.io', {
              body: `${occ.rule.title} (godz. ${occ.rule.reminderTime})`,
              icon: './icon-192.png',
            });
          } catch {
            // ignoruj
          }
        }
      });
    };

    checkDueTime();
    const interval = window.setInterval(checkDueTime, 45000);
    return () => window.clearInterval(interval);
  }, [reminders]);

  const handleStartFromSchedule = (rule: ScheduledAuditRule) => {
    const line =
      appData.lines.find((l) => l.id === rule.lineId) || appData.lines[0];
    const foreman =
      appData.foremen.find((f) => f.id === rule.foremanId) ||
      appData.foremen[0];
    const tpl =
      appData.templates.find((t) => t.id === rule.templateId) ||
      appData.templates[0];
    if (!line || !foreman || !tpl) return;

    setSummaryAudit(null);
    setActiveSession({
      lineId: line.id,
      lineName: line.name,
      shift: rule.shift,
      foremanId: foreman.id,
      foremanName: foreman.name,
      templateId: tpl.id,
      templateName: tpl.name,
      auditorName: appData.settings.defaultAuditorName,
      scheduledRuleId: rule.id,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAuditModal = (
    lineId?: string,
    templateId?: string,
    scheduledRule?: ScheduledAuditRule
  ) => {
    if (scheduledRule) {
      handleStartFromSchedule(scheduledRule);
      return;
    }
    setPreselectedLineId(lineId);
    setPreselectedTemplateId(templateId);
    setIsConfigOpen(true);
  };

  const handleConfirmStartAudit = (config: AuditSessionConfig) => {
    setIsConfigOpen(false);
    setSummaryAudit(null);
    setActiveSession(config);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompleteAudit = (completed: CompletedAudit) => {
    setAppData((prev) => ({
      ...prev,
      audits: [completed, ...prev.audits],
      schedules: completed.scheduledRuleId
        ? prev.schedules.map((s) =>
            s.id === completed.scheduledRuleId &&
            !s.completedDates.includes(completed.dateShort)
              ? {
                  ...s,
                  completedDates: [...s.completedDates, completed.dateShort],
                }
              : s
          )
        : prev.schedules,
    }));
    setActiveSession(null);
    setSummaryAudit({
      audit: completed,
      justCompleted: true,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tab: NavTab) => {
    setSummaryAudit(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetDemo = () => {
    const fresh = resetAppStateToDemo();
    setAppData(fresh);
    setSummaryAudit(null);
    resetBackendDatabase(fresh);
  };

  if (activeSession) {
    const tpl =
      appData.templates.find((t) => t.id === activeSession.templateId) ||
      appData.templates[0];
    return (
      <ActiveAuditScreen
        config={activeSession}
        companyName={appData.settings.companyName}
        template={tpl}
        onCancelAudit={() => setActiveSession(null)}
        onCompleteAudit={handleCompleteAudit}
      />
    );
  }

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      onStartNewAudit={() => handleOpenAuditModal()}
      companyName={appData.settings.companyName}
      dueRemindersCount={urgentCount}
      syncMode={syncMode}
    >
      {summaryAudit ? (
        <AuditSummaryScreen
          audit={summaryAudit.audit}
          allLines={appData.lines}
          allAudits={appData.audits}
          currentCompanyName={appData.settings.companyName}
          isJustCompleted={summaryAudit.justCompleted}
          onBackToStart={() => {
            setSummaryAudit(null);
            setActiveTab('start');
          }}
          onGoToHistory={() => {
            setSummaryAudit(null);
            setActiveTab('history');
          }}
        />
      ) : activeTab === 'start' ? (
        <StartScreen
          data={appData}
          reminders={reminders}
          onStartAudit={(lineId, templateId, rule) =>
            handleOpenAuditModal(lineId, templateId, rule)
          }
          onOpenCalendar={() => handleSelectTab('calendar')}
          onOpenDashboards={() => handleSelectTab('history')}
          onViewAuditSummary={(audit) =>
            setSummaryAudit({ audit, justCompleted: false })
          }
        />
      ) : activeTab === 'calendar' ? (
        <CalendarScreen
          data={appData}
          reminders={reminders}
          onUpdateData={(updater) => setAppData((prev) => updater(prev))}
          onStartScheduledAudit={handleStartFromSchedule}
          onViewAuditSummary={(audit) =>
            setSummaryAudit({ audit, justCompleted: false })
          }
        />
      ) : activeTab === 'history' ? (
        <HistoryScreen
          data={appData}
          onSelectAudit={(audit) =>
            setSummaryAudit({ audit, justCompleted: false })
          }
          onUpdateData={(updater) => setAppData((prev) => updater(prev))}
        />
      ) : (
        <SettingsScreen
          data={appData}
          onUpdateData={(updater) => setAppData((prev) => updater(prev))}
          onResetDemo={handleResetDemo}
        />
      )}

      <AuditConfigModal
        isOpen={isConfigOpen}
        data={appData}
        preselectedLineId={preselectedLineId}
        preselectedTemplateId={preselectedTemplateId}
        onClose={() => setIsConfigOpen(false)}
        onConfirmStart={handleConfirmStartAudit}
      />
    </Layout>
  );
};

export default App;
