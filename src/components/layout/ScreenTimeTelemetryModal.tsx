import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  X,
  RefreshCw,
  ShieldCheck,
  Code,
  Terminal,
  Bot,
  Globe,
  Book,
  Video,
  Twitter,
  Laptop,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { AppData, ScreenTimeAppUsage } from '../../types';
import { formatDisplayDate, getTodayDateString } from '../../lib/dates/dateUtils';
import { StorageService } from '../../lib/storage/storage';

interface ScreenTimeTelemetryModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: AppData;
  initialDate?: string;
}

export const ScreenTimeTelemetryModal: React.FC<ScreenTimeTelemetryModalProps> = ({
  isOpen,
  onClose,
  data,
  initialDate,
}) => {
  const todayStr = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState<string>(initialDate || todayStr);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshSuccess, setRefreshSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentLog = data.dailyLogs.find((l) => l.date === selectedDate);
  const telemetry = currentLog?.screenTimeBreakdown;

  const totalMin = telemetry?.totalMinutes || currentLog?.totalScreenTimeMinutes || 0;
  const focusMin = telemetry?.focusMinutes || currentLog?.studyDurationMinutes || 0;
  const readingMin = telemetry?.readingMinutes || currentLog?.readingDurationMinutes || 0;
  const entertainmentMin = telemetry?.entertainmentMinutes || currentLog?.entertainmentDurationMinutes || 0;

  const focusPct = totalMin > 0 ? Math.round((focusMin / totalMin) * 100) : 0;
  const readingPct = totalMin > 0 ? Math.round((readingMin / totalMin) * 100) : 0;
  const entertainmentPct = totalMin > 0 ? Math.round((entertainmentMin / totalMin) * 100) : 0;

  const topApps = telemetry?.topApps || [];

  const handleForceSync = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      StorageService.syncCurrentScreenTime();
      setIsRefreshing(false);
      setRefreshSuccess(true);
      setTimeout(() => setRefreshSuccess(false), 2000);
    }, 400);
  };

  const getAppIcon = (app: ScreenTimeAppUsage) => {
    switch (app.icon) {
      case 'code':
        return <Code className="w-3.5 h-3.5 text-accent" />;
      case 'terminal':
        return <Terminal className="w-3.5 h-3.5 text-accent" />;
      case 'bot':
        return <Bot className="w-3.5 h-3.5 text-accent" />;
      case 'globe':
        return <Globe className="w-3.5 h-3.5 text-ink-body" />;
      case 'book':
        return <Book className="w-3.5 h-3.5 text-status-positive" />;
      case 'video':
        return <Video className="w-3.5 h-3.5 text-status-negative" />;
      case 'twitter':
        return <Twitter className="w-3.5 h-3.5 text-status-negative" />;
      default:
        return <Laptop className="w-3.5 h-3.5 text-ink-muted" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="screen-time-telemetry-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-spring-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl tactile-card bg-surface-elevated border border-hairline-strong rounded-2xl shadow-2xl p-6 space-y-5 animate-spring-modal">
        {/* Header */}
        <div className="flex items-start justify-between pb-3.5 border-b border-hairline gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="p-2 rounded-xl bg-accent-soft border border-accent-border text-accent">
                <Smartphone className="w-4 h-4" />
              </span>
              <h2
                id="screen-time-telemetry-title"
                className="text-sm font-semibold tracking-wider uppercase text-ink-primary"
              >
                Device Screen Time Telemetry
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-status-positive/10 border border-status-positive/25 text-status-positive flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-status-positive animate-telemetry-pulse" />
                <span>AUTO-SYNC ACTIVE</span>
              </span>
            </div>
            <p className="text-xs text-ink-muted">
              {telemetry?.deviceSource || 'MacBook Pro • macOS Screen Time Telemetry'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close telemetry inspector"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-surface-subtle hover:bg-surface-elevated border border-hairline text-ink-muted hover:text-ink-primary transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Date Selector Row */}
        <div className="flex items-center justify-between gap-3 bg-surface-subtle/60 p-2.5 rounded-xl border border-hairline">
          <div className="flex items-center gap-2 text-xs font-mono text-ink-primary">
            <Calendar className="w-3.5 h-3.5 text-accent" />
            <span>{formatDisplayDate(selectedDate)}</span>
            {selectedDate === todayStr && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-accent-soft text-accent">
                TODAY
              </span>
            )}
          </div>

          <select
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Select date for screen time inspection"
            className="bg-surface-elevated border border-hairline-strong text-xs text-ink-primary rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-accent font-mono"
          >
            {data.dailyLogs.slice(0, 15).map((l) => (
              <option key={l.date} value={l.date}>
                {l.date === todayStr ? `Today (${l.date})` : l.date}
              </option>
            ))}
          </select>
        </div>

        {/* Hairline Metric Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border border-hairline rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-hairline overflow-hidden bg-surface-subtle/30">
          <div className="p-3.5 space-y-1">
            <div className="text-[10px] font-mono text-ink-muted uppercase tracking-wider">Total Screen</div>
            <div className="text-base font-bold font-mono tabular-nums text-ink-primary">
              {Math.floor(totalMin / 60)}h {totalMin % 60}m
            </div>
            <div className="text-[10px] text-ink-faint">Device activity</div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-[10px] font-mono text-accent uppercase tracking-wider">Deep Focus</div>
            <div className="text-base font-bold font-mono tabular-nums text-accent">
              {Math.floor(focusMin / 60)}h {focusMin % 60}m
            </div>
            <div className="text-[10px] text-ink-muted">{focusPct}% of total</div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-[10px] font-mono text-status-positive uppercase tracking-wider">Reading & Docs</div>
            <div className="text-base font-bold font-mono tabular-nums text-status-positive">
              {Math.floor(readingMin / 60)}h {readingMin % 60}m
            </div>
            <div className="text-[10px] text-ink-muted">{readingPct}% of total</div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-[10px] font-mono text-status-negative uppercase tracking-wider">Entertainment</div>
            <div className="text-base font-bold font-mono tabular-nums text-status-negative">
              {Math.floor(entertainmentMin / 60)}h {entertainmentMin % 60}m
            </div>
            <div className="text-[10px] text-ink-muted">{entertainmentPct}% penalty</div>
          </div>
        </div>

        {/* Proportional Duty Cycle Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-ink-muted font-mono">
            <span>Session Composition</span>
            <span className="text-accent font-semibold">{focusPct}% Focus Ratio</span>
          </div>
          <div className="w-full h-2 rounded-full overflow-hidden bg-surface-subtle flex border border-hairline">
            <div
              style={{ width: `${focusPct}%` }}
              className="h-full bg-accent transition-all duration-300"
              title={`Focus: ${focusMin}m`}
            />
            <div
              style={{ width: `${readingPct}%` }}
              className="h-full bg-status-positive transition-all duration-300"
              title={`Reading: ${readingMin}m`}
            />
            <div
              style={{ width: `${entertainmentPct}%` }}
              className="h-full bg-status-negative transition-all duration-300"
              title={`Entertainment: ${entertainmentMin}m`}
            />
          </div>
        </div>

        {/* Top Apps Ledger */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-ink-primary">
            <span>Top Applications Breakdown</span>
            <span className="text-[10px] font-mono text-ink-muted">Auto-mapped to Daily Log</span>
          </div>

          <div className="max-h-52 overflow-y-auto divide-y divide-hairline border border-hairline rounded-xl bg-surface-subtle/20">
            {topApps.length > 0 ? (
              topApps.map((app, idx) => {
                const appPct = totalMin > 0 ? Math.round((app.durationMinutes / totalMin) * 100) : 0;
                return (
                  <div
                    key={`${app.name}-${idx}`}
                    className="flex items-center justify-between px-3 py-2.5 hover:bg-surface-subtle/60 transition-colors text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-1.5 rounded-lg bg-surface-elevated border border-hairline">
                        {getAppIcon(app)}
                      </div>
                      <div className="truncate">
                        <div className="font-medium text-ink-primary truncate">{app.name}</div>
                        <div className="text-[10px] text-ink-muted capitalize">
                          {app.category === 'focus'
                            ? 'Focus / Dev'
                            : app.category === 'reading'
                            ? 'Research & Docs'
                            : 'Entertainment & Social'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right flex items-center gap-3">
                      <div className="w-16 h-1.5 rounded-full bg-surface-subtle overflow-hidden hidden sm:block">
                        <div
                          className={`h-full rounded-full ${
                            app.category === 'focus'
                              ? 'bg-accent'
                              : app.category === 'reading'
                              ? 'bg-status-positive'
                              : 'bg-status-negative'
                          }`}
                          style={{ width: `${appPct}%` }}
                        />
                      </div>
                      <span className="font-mono font-semibold text-ink-primary tabular-nums">
                        {Math.floor(app.durationMinutes / 60) > 0
                          ? `${Math.floor(app.durationMinutes / 60)}h ${app.durationMinutes % 60}m`
                          : `${app.durationMinutes}m`}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-xs text-ink-muted">
                No app breakdown recorded for this date.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-ink-muted text-[11px]">
            <ShieldCheck className="w-4 h-4 text-status-positive shrink-0" />
            <span>Synced automatically into Daily Log & Trends.</span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleForceSync}
              disabled={isRefreshing}
              aria-label="Force synchronize device screen time now"
              className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                refreshSuccess
                  ? 'bg-status-positive/15 border-status-positive/40 text-status-positive'
                  : 'bg-surface-subtle border-hairline-strong hover:border-accent/50 text-ink-primary'
              }`}
            >
              {refreshSuccess ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Synced Just Now</span>
                </>
              ) : (
                <>
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>Sync Device Now</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 rounded-xl bg-accent text-accent-contrast font-bold text-xs hover:brightness-110 transition-all active:scale-95"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
