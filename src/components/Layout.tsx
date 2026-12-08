import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  Download,
  Home,
  PlusCircle,
  Settings,
  ShieldCheck,
  WifiOff,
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

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };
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
      label: 'Ustawienia',
      shortLabel: 'Ustawienia',
      icon: <Settings className="w-5 h-5" />,
    },
  ];

  if (hideNavigation) {
    return <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col md:flex-row">
      {/* Nawigacja boczna (Desktop) */}
      <aside className="hidden md:flex md:w-72 md:flex-col md:fixed md:inset-y-0 bg-[#0F172A] text-white border-r border-slate-800 z-30">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500 text-[#0F172A] flex items-center justify-center shadow-sm">
              <ClipboardCheck className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-xl tracking-tight text-white">
                  Kaizen<span className="text-amber-400">.io</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                  5S PWA
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate max-w-[175px] mt-0.5" title={companyName}>
                {companyName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartNewAudit}
            className="mt-5 w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-[#0F172A] font-extrabold text-sm tracking-wide transition shadow-sm"
          >
            <PlusCircle className="w-5 h-5 stroke-[2.5]" />
            NOWY AUDYT 5S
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
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-bold transition ${
                  isActive
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 m-4 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400 space-y-2">
          {installPrompt && (
            <button
              type="button"
              onClick={handleInstallPwa}
              className="w-full mb-2 py-2.5 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0F172A] font-black text-xs flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>ZAINSTALUJ APLIKACJĘ</span>
            </button>
          )}
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Tryb Offline Ready</span>
          </div>
          <p className="leading-relaxed text-[11px] text-slate-400">
            Wszystkie audyty, zdjęcia oraz szablony są zapisywane lokalnie w pamięci urządzenia.
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1 border-t border-slate-800">
            <WifiOff className="w-3.5 h-3.5" />
            <span>Działa bez zasięgu Wi-Fi na hali</span>
          </div>
        </div>
      </aside>

      {/* Górny pasek marki na urządzeniach mobilnych */}
      <header className="md:hidden bg-[#0F172A] text-white px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 text-[#0F172A] flex items-center justify-center">
            <ClipboardCheck className="w-4 h-4 stroke-[2.5]" />
          </div>
          <span className="font-black text-lg tracking-tight text-white">
            Kaizen<span className="text-amber-400">.io</span>
          </span>
        </div>
        {installPrompt ? (
          <button
            type="button"
            onClick={handleInstallPwa}
            className="px-3 py-1.5 rounded-lg bg-amber-400 text-[#0F172A] font-black text-xs flex items-center gap-1.5 shrink-0"
          >
            <Download className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Zainstaluj apkę</span>
          </button>
        ) : (
          <span className="text-[11px] font-bold text-slate-300 truncate max-w-[190px]">
            {companyName}
          </span>
        )}
      </header>

      {/* Główna zawartość */}
      <main className="flex-1 md:pl-72 pb-24 md:pb-10 flex flex-col justify-between">
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
          {children}
        </div>

        {/* Stopka aplikacji na wszystkich ekranach (Start, Historia, Ustawienia) */}
        <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 font-extrabold text-[#0F172A]">
            <span>
              Kaizen<span className="text-amber-500">.io</span>
            </span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold text-slate-500">
              Mobilne Audyty Produkcji i 5S
            </span>
          </div>
          <div className="text-[11px] font-medium text-slate-400">
            Tryb Offline PWA • Dane przechowywane lokalnie ({companyName})
          </div>
        </footer>
      </main>

      {/* Nawigacja dolna pod kciuk (Mobile) */}
      <nav
        aria-label="Nawigacja główna"
        className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t-2 border-slate-200 z-40 pb-safe shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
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
                  isActive ? 'text-[#0F172A]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div
                  className={`px-4 py-1 rounded-full transition ${
                    isActive ? 'bg-[#0F172A] text-white' : 'bg-transparent'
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
    </div>
  );
};
