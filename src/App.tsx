import React, { useState, useEffect, useCallback } from 'react';
import { useAppData } from './hooks/useAppData';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { QuickAddModal } from './components/layout/QuickAddModal';
import { CommandPalette } from './components/layout/CommandPalette';
import { ScreenTimeTelemetryModal } from './components/layout/ScreenTimeTelemetryModal';

// Pages
import { OverviewDashboard } from './features/dashboard/OverviewDashboard';
import { DailyLogPage } from './features/daily-log/DailyLogPage';
import { StudyPage } from './features/study/StudyPage';
import { FitnessPage } from './features/fitness/FitnessPage';
import { KnowledgePage } from './features/knowledge/KnowledgePage';
import { ReadingPage } from './features/reading/ReadingPage';
import { GoalsHabitsPage } from './features/goals-habits/GoalsHabitsPage';
import { AnalyticsPage } from './features/analytics/AnalyticsPage';
import { HistoryPage } from './features/history/HistoryPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { NotesPage } from './features/notes/NotesPage';
import { SamsungTabSimulator } from './components/preview/SamsungTabSimulator';
import { getTodayDateString } from './lib/dates/dateUtils';
import { transitionView } from './lib/motion/transitions';

const validTabs: NavTab[] = [
  'overview',
  'daily-log',
  'study',
  'fitness',
  'knowledge',
  'reading',
  'goals-habits',
  'analytics',
  'history',
  'settings',
  'notes',
];

const getInitialTab = (): NavTab => {
  if (typeof window !== 'undefined' && window.location.hash) {
    const raw = window.location.hash.replace('#/', '').replace('#', '');
    if (validTabs.includes(raw as NavTab)) {
      return raw as NavTab;
    }
  }
  return 'overview';
};

export function App() {
  const { data, storage } = useAppData();
  const [currentTab, setCurrentTab] = useState<NavTab>(getInitialTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [screenTimeModalOpen, setScreenTimeModalOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [tabSimulatorOpen, setTabSimulatorOpen] = useState(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const raw = window.location.hash.replace('#/', '').replace('#', '');
      return raw === 'preview' || raw === 'tab-preview';
    }
    return false;
  });

  // Selected item targets when navigating from search or dashboard
  const [targetId, setTargetId] = useState<string | undefined>(undefined);

  // Global ⌘K / Ctrl+K Command Palette toggle
  useEffect(() => {
    const handleGlobalKeys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, []);

  // Synchronize hash changes
  useEffect(() => {
    const handleHashChange = () => {
      const raw = window.location.hash.replace('#/', '').replace('#', '');
      if (raw === 'preview' || raw === 'tab-preview') {
        setTabSimulatorOpen(true);
        setCurrentTab('notes');
        return;
      }
      if (validTabs.includes(raw as NavTab)) {
        setCurrentTab(raw as NavTab);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Apply dark/light polarity class to document root
  useEffect(() => {
    if (data.settings.theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  }, [data.settings.theme]);

  // Navigate to tab with native View Transitions API and hash update
  const handleNavigate = useCallback((tab: NavTab, id?: string) => {
    transitionView(() => {
      setCurrentTab(tab);
      setTargetId(id);
    });
    if (typeof window !== 'undefined') {
      window.location.hash = `#/${tab}`;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Quick Add dispatch
  const handleQuickAddAction = (
    action: 'log' | 'study' | 'workout' | 'knowledge' | 'book' | 'goal' | 'habit' | 'screentime'
  ) => {
    if (action === 'screentime') {
      setScreenTimeModalOpen(true);
      return;
    }
    switch (action) {
      case 'log':
        handleNavigate('daily-log');
        break;
      case 'study':
        handleNavigate('study');
        break;
      case 'workout':
        handleNavigate('fitness');
        break;
      case 'knowledge':
        handleNavigate('knowledge');
        break;
      case 'book':
        handleNavigate('reading');
        break;
      case 'goal':
      case 'habit':
        handleNavigate('goals-habits');
        break;
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas text-ink-primary flex overflow-x-hidden">
      {/* Persistent Architectural Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => handleNavigate(tab)}
        mobileOpen={mobileNavOpen}
        onToggleMobile={() => setMobileNavOpen(!mobileNavOpen)}
      />

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 relative">
        <Header
          currentTab={currentTab}
          onToggleMobile={() => setMobileNavOpen(!mobileNavOpen)}
          onOpenQuickAdd={() => setQuickAddOpen(true)}
          onOpenSearch={() => setCommandPaletteOpen(true)}
          onOpenTabPreview={() => setTabSimulatorOpen(true)}
          userName={data.settings.userName}
        />

        {/* Notes gets full viewport height */}
        {currentTab === 'notes' ? (
          <div className="flex-1 min-w-0 overflow-hidden">
            <NotesPage />
          </div>
        ) : (
          <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 max-w-[1440px] w-full mx-auto">
            {currentTab === 'overview' && (
              <OverviewDashboard
                data={data}
                onNavigate={handleNavigate}
                onToggleHabit={(habitId) =>
                  storage.toggleHabitCompletion(habitId, getTodayDateString())
                }
                onOpenQuickAdd={() => setQuickAddOpen(true)}
                onOpenScreenTime={() => setScreenTimeModalOpen(true)}
                onPopulatePastDays={() => storage.populatePastDaysData(30)}
              />
            )}

            {currentTab === 'daily-log' && (
              <DailyLogPage
                data={data}
                onSaveLog={(log) => storage.saveDailyLog(log)}
                onDeleteLog={(id) => storage.deleteDailyLog(id)}
                initialDate={getTodayDateString()}
              />
            )}

            {currentTab === 'study' && (
              <StudyPage
                data={data}
                onSaveTopic={(t) => storage.saveStudyTopic(t)}
                onDeleteTopic={(id) => storage.deleteStudyTopic(id)}
                onUpdateProgress={(id, pct, isComp) =>
                  storage.updateStudyProgress(id, pct, isComp)
                }
                onToggleStarred={(id) => storage.toggleStudyStarred(id)}
                onToggleSubtopic={(tId, sId) => storage.toggleStudySubtopic(tId, sId)}
                onLogSession={(tId, dur, notes) => storage.logStudySession(tId, dur, notes)}
                onSaveSettings={(s) => storage.saveStudySettings(s)}
                onResetBaseline={() => storage.resetStudyTopicsToBaseline()}
              />
            )}

            {currentTab === 'fitness' && (
              <FitnessPage
                data={data}
                onSaveWorkout={(w) => storage.saveWorkout(w)}
                onDeleteWorkout={(id) => storage.deleteWorkout(id)}
                onSaveTemplate={(t) => storage.saveWorkoutTemplate(t)}
                onDeleteTemplate={(id) => storage.deleteWorkoutTemplate(id)}
                onSaveMeasurement={(m) => storage.saveBodyMeasurement(m)}
                onDeleteMeasurement={(id) => storage.deleteBodyMeasurement(id)}
              />
            )}

            {currentTab === 'knowledge' && (
              <KnowledgePage
                data={data}
                onSaveEntry={(e) => storage.saveKnowledgeEntry(e)}
                onDeleteEntry={(id) => storage.deleteKnowledgeEntry(id)}
                selectedEntryId={targetId}
              />
            )}

            {currentTab === 'reading' && (
              <ReadingPage
                data={data}
                onSaveBook={(b) => storage.saveBook(b)}
                onDeleteBook={(id) => storage.deleteBook(id)}
                selectedBookId={targetId}
              />
            )}

            {currentTab === 'goals-habits' && (
              <GoalsHabitsPage
                data={data}
                onSaveGoal={(g) => storage.saveGoal(g)}
                onDeleteGoal={(id) => storage.deleteGoal(id)}
                onSaveHabit={(h) => storage.saveHabit(h)}
                onDeleteHabit={(id) => storage.deleteHabit(id)}
                onToggleHabitCompletion={(habitId, date, forced) =>
                  storage.toggleHabitCompletion(habitId, date, forced)
                }
                selectedGoalId={targetId}
              />
            )}

            {currentTab === 'analytics' && <AnalyticsPage data={data} />}

            {currentTab === 'history' && (
              <HistoryPage data={data} onNavigate={handleNavigate} />
            )}

            {currentTab === 'settings' && (
              <SettingsPage
                data={data}
                onUpdateSettings={(s) => storage.updateSettings(s)}
                onRestoreBackup={(jsonStr, mode) => storage.importJson(jsonStr, mode)}
                onClearAllData={() => storage.clearAll()}
                onResetSampleData={() => storage.resetToSample()}
                onPopulatePastDays={() => storage.populatePastDaysData(30)}
              />
            )}
          </main>
        )}
      </div>

      {/* Global Overlays */}
      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onSelectAction={handleQuickAddAction}
      />

      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        data={data}
        onNavigate={handleNavigate}
      />

      <ScreenTimeTelemetryModal
        isOpen={screenTimeModalOpen}
        onClose={() => setScreenTimeModalOpen(false)}
        data={data}
      />

      <SamsungTabSimulator
        isOpen={tabSimulatorOpen}
        onClose={() => setTabSimulatorOpen(false)}
        localIp="172.20.10.4"
        onNavigateBack={() => handleNavigate('notes')}
        onNavigateHome={() => handleNavigate('overview')}
      >
        <NotesPage />
      </SamsungTabSimulator>
    </div>
  );
}

export default App;
