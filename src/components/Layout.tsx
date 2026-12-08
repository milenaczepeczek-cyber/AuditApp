import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  Download,
  Home,
  PlusCircle,
  Settings,
  Share,
  ShieldCheck,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { NavTab } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface LayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onStartNewAudit: () => void;
  companyName: string;
  hideNavigation?: boolean;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  onStartNewAudit,
  companyName,
  hideNavigation = false,
  children,
}) => {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalledStandalone, setIsInstalledStandalone] = useState<boolean>(false);
  const [showInstallHelpModal, setShowInstallHelpModal] = useState<boolean>(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    setIsInstalledStandalone(standalone);

    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const installedHandler = () => {
      setIsInstalledStandalone(true);
      setInstallPrompt(null);
      setShowInstallHelpModal(false);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
      }
      return;
    }
    // Na iPhonie (iOS) lub przeglądarkach bez auto-promptu otwórz czytelną instrukcję 2 kliknięć
    setShowInstallHelpModal(true);
  };

  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent);

  const navItems: { id: NavTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    {
      id: 'start',
      label: 'Start (Panel Główny)',
      shortLabel: 'Start',
      icon: <Home className="w-5 h-5" />,
    },
    {
      id: 'history',
      label: 'Historia i Trendy',
      shortLabel: 'Historia',
      icon: <BarChart3 className="w-5 h-5" />,
    },
    {
      id: 'settings',
      label: 'Ustawienia i Szablony',
      shortLabel: 'Ustawienia',
      icon: <Settings className="w-5 h-5" />,
    },
  ];

  if (hideNavigation) {
    return <div className="min-h-screen bg-[#09090B] text-zinc-100">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col md:flex-row relative overflow-x-hidden">
      {/* Dyskretna poświata tła */}
      <div className="pointer-events-none fixed top-0 left-1/3 w-[520px] h-[320px] bg-amber-500/5 blur-[130px] rounded-full -z-0" />
      <div className="pointer-events-none fixed bottom-0 right-1/4 w-[450px] h-[300px] bg-emerald-500/5 blur-[130px] rounded-full -z-0" />

      {/* Nawigacja boczna (Desktop) */}
      <aside className="hidden md:flex md:w-72 md:flex-col md:fixed md:inset-y-0 bg-zinc-950/95 backdrop-blur-xl text-white border-r border-zinc-800/90 z-30">
        <div className="p-6 border-b border-zinc-800/80">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-zinc-950 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <ClipboardCheck className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-xl tracking-tight text-white">
                  Kaizen<span className="text-amber-400">.io</span>
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-900 text-amber-400 border border-amber-500/30">
                  PRO
                </span>
              </div>
              <p className="text-xs text-zinc-400 truncate max-w-[175px] mt-0.5" title={companyName}>
                {companyName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartNewAudit}
            className="mt-5 w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 active:scale-[0.98] text-zinc-950 font-black text-sm tracking-wide transition shadow-lg shadow-emerald-500/20"
          >
            <PlusCircle className="w-5 h-5 stroke-[2.5]" />
            NOWY AUDYT HALI
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition ${
                  isActive
                    ? 'bg-zinc-900 text-white border border-zinc-700/80 shadow-md'
                    : 'text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100 border border-transparent'
                }`}
              >
                <span className={isActive ? 'text-amber-400' : 'text-zinc-500'}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 m-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-xs text-zinc-400 space-y-2.5">
          {!isInstalledStandalone && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full mb-1 py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs flex items-center justify-center gap-2 transition shadow-md shadow-amber-500/15"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>POBIERZ APLIKACJĘ</span>
            </button>
          )}
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Tryb Offline Ready</span>
          </div>
          <p className="leading-relaxed text-[11px] text-zinc-400">
            Audyty 5S, BHP, Jakości i TPM wraz ze zdjęciami zapisują się lokalnie na urządzeniu.
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 pt-1.5 border-t border-zinc-800">
            <WifiOff className="w-3.5 h-3.5" />
            <span>Pełna praca bez Wi-Fi na hali</span>
          </div>
        </div>
      </aside>

      {/* Górny pasek marki na urządzeniach mobilnych — ZAWSZE widoczny przycisk Pobierz apkę */}
      <header className="md:hidden sticky top-0 z-30 bg-zinc-950/90 backdrop-blur-xl text-white px-4 py-3 border-b border-zinc-800/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-zinc-950 flex items-center justify-center shadow-md shadow-amber-500/20">
            <ClipboardCheck className="w-4 h-4 stroke-[2.5]" />
          </div>
          <span className="font-black text-lg tracking-tight text-white">
            Kaizen<span className="text-amber-400">.io</span>
          </span>
        </div>

        {!isInstalledStandalone ? (
          <button
            type="button"
            onClick={handleInstallClick}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 active:scale-95 text-zinc-950 font-black text-xs flex items-center gap-1.5 shrink-0 shadow-md shadow-amber-500/20 transition"
          >
            <Download className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Pobierz apkę</span>
          </button>
        ) : (
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase">
            Aplikacja PWA
          </span>
        )}
      </header>

      {/* Główna zawartość */}
      <main className="relative z-10 flex-1 md:pl-72 pb-24 md:pb-10 flex flex-col justify-between">
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
          {children}
        </div>

        {/* Stopka aplikacji */}
        <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-5 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <div className="flex items-center gap-1.5 font-extrabold text-zinc-200">
            <span>
              Kaizen<span className="text-amber-400">.io</span>
            </span>
            <span className="text-zinc-700">•</span>
            <span className="font-semibold text-zinc-400">
              Mobilne Audyty Produkcji, BHP, Jakości i 5S
            </span>
          </div>
          <div className="text-[11px] font-medium text-zinc-500">
            Tryb Offline PWA • Dane przechowywane lokalnie ({companyName})
          </div>
        </footer>
      </main>

      {/* Nawigacja dolna pod kciuk (Mobile) */}
      <nav
        aria-label="Nawigacja główna"
        className="md:hidden fixed bottom-0 inset-x-0 bg-zinc-950/95 backdrop-blur-xl border-t border-zinc-800 z-40 pb-safe shadow-[0_-8px_24px_rgba(0,0,0,0.6)]"
      >
        <div className="grid grid-cols-3 h-16">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-xs font-extrabold transition active:scale-95 ${
                  isActive ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <div
                  className={`px-4 py-1 rounded-full transition ${
                    isActive
                      ? 'bg-amber-400/15 text-amber-400 border border-amber-400/30'
                      : 'bg-transparent'
                  }`}
                >
                  {item.icon}
                </div>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modal instalacji PWA (dla iOS / Safari oraz przeglądarek bez automatycznego okna) */}
      {showInstallHelpModal && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md bg-zinc-900 border border-zinc-800 sm:rounded-3xl rounded-t-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-400 flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    Zainstaluj Kaizen<span className="text-amber-400">.io</span> na telefonie
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Pełny ekran bez paska przeglądarki + ikona na pulpicie
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallHelpModal(false)}
                className="w-9 h-9 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center"
                aria-label="Zamknij"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3 text-xs sm:text-sm text-zinc-200">
                <p className="font-extrabold text-amber-400 uppercase text-xs">
                  Instrukcja dla iPhone / iPad (Safari / Chrome):
                </p>
                <ol className="space-y-2.5 list-decimal pl-4 font-semibold">
                  <li>
                    Kliknij ikonę <strong className="text-white inline-flex items-center gap-1">Udostępnij <Share className="w-3.5 h-3.5 text-amber-400 inline" /></strong> na dolnym lub górnym pasku przeglądarki.
                  </li>
                  <li>
                    Przewiń listę w dół i wybierz <strong className="text-white">„Dodaj do ekranu początkowego”</strong>.
                  </li>
                  <li>
                    Potwierdź przyciskiem <strong className="text-amber-400">Dodaj</strong> w prawym górnym rogu.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3 text-xs sm:text-sm text-zinc-200">
                <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2">
                  <p className="font-extrabold text-amber-400 uppercase text-xs">
                    Na telefonie Android (Chrome / Brave / Samsung):
                  </p>
                  <ol className="space-y-1.5 list-decimal pl-4 font-semibold">
                    <li>
                      Kliknij menu przeglądarki <strong className="text-white">⋮ (trzy kropki)</strong> w rogu ekranu.
                    </li>
                    <li>
                      Wybierz <strong className="text-white">„Zainstaluj aplikację”</strong> lub <strong className="text-white">„Dodaj do ekranu głównego”</strong>.
                    </li>
                  </ol>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1.5">
                  <p className="font-extrabold text-emerald-400 uppercase text-xs">
                    Na komputerze (Chrome / Edge / Brave):
                  </p>
                  <p className="font-medium text-zinc-300">
                    Kliknij ikonkę instalacji (monitor ze strzałką w dół) po prawej stronie paska adresu przeglądarki.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowInstallHelpModal(false)}
              className="w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-sm transition"
            >
              Rozumiem
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
