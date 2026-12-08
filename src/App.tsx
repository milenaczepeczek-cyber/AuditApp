import React, { useEffect, useState } from 'react';
import { AppStateData, CompletedAudit, NavTab } from './types';
import {
  loadAppState,
  resetAppStateToDemo,
  saveAppState,
} from './utils/storage';
import { Layout } from './components/Layout';
import { StartScreen } from './components/StartScreen';
import {
  AuditConfigModal,
  AuditSessionConfig,
} from './components/AuditConfigModal';
import { ActiveAuditScreen } from './components/ActiveAuditScreen';
import { AuditSummaryScreen } from './components/AuditSummaryScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { SettingsScreen } from './components/SettingsScreen';

export const App: React.FC = () => {
  const [appData, setAppData] = useState<AppStateData>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<NavTab>('start');

  // Modal konfiguracji audytu (Krok 1)
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);
  const [preselectedLineId, setPreselectedLineId] = useState<string | undefined>(
    undefined
  );

  // Aktywny obchód na hali
  const [activeSession, setActiveSession] = useState<AuditSessionConfig | null>(
    null
  );

  // Podgląd zakończonego lub historycznego audytu
  const [summaryAudit, setSummaryAudit] = useState<{
    audit: CompletedAudit;
    justCompleted: boolean;
  } | null>(null);

  // Automatyczny zapis zmian w localStorage (pełny tryb offline)
  useEffect(() => {
    saveAppState(appData);
  }, [appData]);

  const handleOpenAuditModal = (lineId?: string) => {
    setPreselectedLineId(lineId);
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
  };

  // Jeśli trwa aktywny audyt na hali – pełnoekranowy widok bez dolnej nawigacji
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
          onStartAudit={(lineId) => handleOpenAuditModal(lineId)}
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
        onClose={() => setIsConfigOpen(false)}
        onConfirmStart={handleConfirmStartAudit}
      />
    </Layout>
  );
};

export default App;
