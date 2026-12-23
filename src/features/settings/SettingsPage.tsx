import React, { useState, useRef } from 'react';
import {
  Download,
  Upload,
  Trash2,
  RefreshCw,
  HardDrive,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  User,
  Sliders,
  Palette,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { AppData, AppSettings } from '../../types';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { StorageService } from '../../lib/storage/storage';
import { validateBackupJson, ImportValidationResult } from '../../lib/export/backup';

interface SettingsPageProps {
  data: AppData;
  onUpdateSettings: (settings: Partial<AppSettings>) => void;
  onRestoreBackup: (
    jsonStr: string,
    mode: 'replace' | 'merge'
  ) => { success: boolean; message: string };
  onClearAllData: () => void;
  onResetSampleData: () => void;
  onPopulatePastDays?: () => {
    addedLogs: number;
    addedWorkouts: number;
    addedCompletions: number;
  };
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  data,
  onUpdateSettings,
  onRestoreBackup,
  onClearAllData,
  onResetSampleData,
  onPopulatePastDays,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFileContent, setImportFileContent] = useState<string>('');
  const [importValidation, setImportValidation] = useState<ImportValidationResult | null>(null);
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [sampleConfirmOpen, setSampleConfirmOpen] = useState(false);

  const storageEstimate = StorageService.getStorageEstimate();

  const handleExportJson = () => {
    try {
      const jsonStr = StorageService.exportJson();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const timestamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `personal-life-os-backup-${timestamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMessage({ type: 'success', text: 'Backup JSON downloaded successfully.' });
    } catch {
      setStatusMessage({ type: 'error', text: 'Failed to generate export file.' });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setImportFileContent(content);
      const validation = validateBackupJson(content);
      setImportValidation(validation);
      setImportModalOpen(true);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!importValidation?.valid || !importFileContent) return;

    const result = onRestoreBackup(importFileContent, importMode);
    setImportModalOpen(false);
    if (result.success) {
      setStatusMessage({ type: 'success', text: result.message });
    } else {
      setStatusMessage({ type: 'error', text: result.message });
    }
  };

  const isLight = data.settings.theme === 'light';

  return (
    <div className="space-y-8 animate-kinetic-in">
      <SectionHeader
        index="10"
        eyebrow="System Governance"
        title="Settings & Local Vault"
        subtitle="Configure visual polarity, calibration units, local storage telemetry, and JSON backup recovery."
      />

      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs ${
            statusMessage.type === 'success'
              ? 'bg-status-positive/10 border-status-positive/30 text-status-positive'
              : 'bg-status-negative/10 border-status-negative/30 text-status-negative'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-ink-muted hover:text-ink-primary text-xs font-bold px-2"
          >
            ×
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Profile, Theme & Calibration */}
        <div className="space-y-6">
          <SpotlightSurface className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <span className="text-xs font-semibold text-ink-primary flex items-center gap-2">
                <User className="w-4 h-4 text-accent" />
                <span>Executive Profile</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">
                  User Name
                </label>
                <input
                  type="text"
                  value={data.settings.userName}
                  onChange={(e) => onUpdateSettings({ userName: e.target.value })}
                  className="w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">
                  Profile Title
                </label>
                <input
                  type="text"
                  value={data.settings.userTitle}
                  onChange={(e) => onUpdateSettings({ userTitle: e.target.value })}
                  className="w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          </SpotlightSurface>

          <SpotlightSurface className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <span className="text-xs font-semibold text-ink-primary flex items-center gap-2">
                <Palette className="w-4 h-4 text-accent" />
                <span>Surface Polarity</span>
              </span>
              <span className="font-mono text-[10px] text-ink-muted uppercase">
                {isLight ? 'Swiss Minimal Light' : 'Tactile Dark Precision'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                  !isLight
                    ? 'bg-accent-soft border-accent-border text-ink-primary'
                    : 'bg-surface-subtle border-hairline text-ink-muted hover:text-ink-primary'
                }`}
              >
                <Moon className={`w-4 h-4 ${!isLight ? 'text-accent' : ''}`} />
                <div>
                  <div className="text-xs font-semibold">Dark Precision</div>
                  <div className="text-[10px] text-ink-muted">#09090B Glass</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                  isLight
                    ? 'bg-accent-soft border-accent-border text-ink-primary'
                    : 'bg-surface-subtle border-hairline text-ink-muted hover:text-ink-primary'
                }`}
              >
                <Sun className={`w-4 h-4 ${isLight ? 'text-accent' : ''}`} />
                <div>
                  <div className="text-xs font-semibold">Swiss Light</div>
                  <div className="text-[10px] text-ink-muted">#F5F3EE Paper</div>
                </div>
              </button>
            </div>
          </SpotlightSurface>

          <SpotlightSurface className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <span className="text-xs font-semibold text-ink-primary flex items-center gap-2">
                <Sliders className="w-4 h-4 text-status-positive" />
                <span>Measurement Units &amp; Calendar</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">
                  Default Weight Unit
                </label>
                <select
                  value={data.settings.defaultWeightUnit}
                  onChange={(e) => onUpdateSettings({ defaultWeightUnit: e.target.value as any })}
                  className="w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
                >
                  <option value="kg">Kilograms (kg)</option>
                  <option value="lbs">Pounds (lbs)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">
                  Default Distance Unit
                </label>
                <select
                  value={data.settings.defaultDistanceUnit}
                  onChange={(e) =>
                    onUpdateSettings({ defaultDistanceUnit: e.target.value as any })
                  }
                  className="w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
                >
                  <option value="km">Kilometers (km)</option>
                  <option value="miles">Miles (mi)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">
                  Week Start Day
                </label>
                <select
                  value={data.settings.weekStartDay}
                  onChange={(e) =>
                    onUpdateSettings({ weekStartDay: Number(e.target.value) as any })
                  }
                  className="w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
                >
                  <option value={1}>Monday</option>
                  <option value={0}>Sunday</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">
                  Default Analytics Range
                </label>
                <select
                  value={data.settings.defaultAnalyticsRange}
                  onChange={(e) =>
                    onUpdateSettings({ defaultAnalyticsRange: e.target.value as any })
                  }
                  className="w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
                >
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                  <option value="month">Current Month</option>
                  <option value="year">Current Year</option>
                </select>
              </div>
            </div>
          </SpotlightSurface>
        </div>

        {/* Right Column: Backup, Restore & Storage Integrity */}
        <div className="space-y-6">
          <SpotlightSurface className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <span className="text-xs font-semibold text-ink-primary flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-accent" />
                <span>Backup, Export &amp; Restore</span>
              </span>
              <Badge variant="brand" size="sm">
                Schema v{data.schemaVersion}
              </Badge>
            </div>

            <p className="text-xs text-ink-muted leading-relaxed">
              Export your complete personal database into a validated JSON backup. Restore or
              migrate anytime without any cloud dependencies.
            </p>

            <div className="flex items-center gap-3 pt-1 flex-wrap">
              <Button
                variant="primary"
                size="sm"
                icon={<Download className="w-4 h-4" />}
                onClick={handleExportJson}
              >
                Export JSON Backup
              </Button>

              <Button
                variant="secondary"
                size="sm"
                icon={<Upload className="w-4 h-4" />}
                onClick={() => fileInputRef.current?.click()}
              >
                Restore from Backup
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </SpotlightSurface>

          <SpotlightSurface className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <span className="text-xs font-semibold text-ink-primary flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-status-warning" />
                <span>Local Storage Integrity</span>
              </span>
              <span className="text-xs font-mono text-status-positive font-semibold tabular-nums">
                {storageEstimate.formatted} used
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-hairline space-y-2 text-xs text-ink-muted leading-relaxed">
              <p>
                <strong className="text-ink-primary">Zero Cloud Leakage:</strong> All logs, workouts,
                notes, and habits remain strictly inside your browser&apos;s private local vault.
              </p>
              <p>
                <strong className="text-status-warning">Important Advisory:</strong> Browser
                localStorage is not an external cloud backup. Download a JSON export periodically
                before clearing browser profiles.
              </p>
            </div>

            <div className="pt-2 border-t border-hairline flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Sparkles className="w-3.5 h-3.5 text-accent" />}
                  onClick={() => {
                    const res = onPopulatePastDays
                      ? onPopulatePastDays()
                      : StorageService.populatePastDaysData(30);
                    setStatusMessage({
                      type: 'success',
                      text: `Backfilled ${res.addedLogs} logs, ${res.addedWorkouts} workouts, ${res.addedCompletions} habit checks.`,
                    });
                  }}
                >
                  Add Past Days Data
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={() => setSampleConfirmOpen(true)}
                >
                  Reset to Sample
                </Button>
              </div>

              <Button
                variant="danger"
                size="sm"
                icon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={() => setClearConfirmOpen(true)}
              >
                Clear All Data
              </Button>
            </div>
          </SpotlightSurface>
        </div>
      </div>

      {/* Restore Backup Modal */}
      <Modal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title="Restore Backup Verification"
        maxWidth="md"
      >
        {importValidation && (
          <div className="space-y-4">
            {importValidation.valid ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-status-positive/10 border border-status-positive/25 text-xs text-status-positive flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Valid Personal Life OS backup detected. Schema verified.</span>
                </div>

                {importValidation.summary && (
                  <div className="p-3.5 rounded-xl bg-surface-subtle border border-hairline space-y-2 text-xs">
                    <span className="font-mono font-semibold text-ink-primary uppercase text-[10px] tracking-wider">
                      Backup Contents Summary
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-ink-muted font-mono pt-1 tabular-nums">
                      <div>
                        Daily Logs:{' '}
                        <span className="text-ink-primary font-bold">
                          {importValidation.summary.dailyLogs}
                        </span>
                      </div>
                      <div>
                        Workouts:{' '}
                        <span className="text-ink-primary font-bold">
                          {importValidation.summary.workouts}
                        </span>
                      </div>
                      <div>
                        Knowledge:{' '}
                        <span className="text-ink-primary font-bold">
                          {importValidation.summary.knowledgeEntries}
                        </span>
                      </div>
                      <div>
                        Books:{' '}
                        <span className="text-ink-primary font-bold">
                          {importValidation.summary.books}
                        </span>
                      </div>
                      <div>
                        Goals:{' '}
                        <span className="text-ink-primary font-bold">
                          {importValidation.summary.goals}
                        </span>
                      </div>
                      <div>
                        Habits:{' '}
                        <span className="text-ink-primary font-bold">
                          {importValidation.summary.habits}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1.5">
                    Restore Strategy
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setImportMode('replace')}
                      className={`p-3 rounded-xl border text-left text-xs transition-all ${
                        importMode === 'replace'
                          ? 'bg-accent-soft border-accent-border text-ink-primary'
                          : 'bg-surface-subtle border-hairline text-ink-muted'
                      }`}
                    >
                      <div className="font-bold text-ink-primary">Full Replace</div>
                      <div className="text-[10px] text-ink-muted mt-0.5">
                        Overwrites local vault
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setImportMode('merge')}
                      className={`p-3 rounded-xl border text-left text-xs transition-all ${
                        importMode === 'merge'
                          ? 'bg-accent-soft border-accent-border text-ink-primary'
                          : 'bg-surface-subtle border-hairline text-ink-muted'
                      }`}
                    >
                      <div className="font-bold text-ink-primary">Smart Merge</div>
                      <div className="text-[10px] text-ink-muted mt-0.5">
                        Combines with current data
                      </div>
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-hairline">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setImportModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleConfirmImport}>
                    Confirm &amp; Restore
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-status-negative/10 border border-status-negative/25 text-xs text-status-negative flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Validation Failed</div>
                    <div className="mt-1 text-[11px] opacity-90">{importValidation.error}</div>
                  </div>
                </div>
                <p className="text-xs text-ink-muted">
                  Your current data was preserved and has not been modified.
                </p>
                <div className="flex justify-end pt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setImportModalOpen(false)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          onClearAllData();
          setStatusMessage({
            type: 'success',
            text: 'All application records have been cleared.',
          });
        }}
        title="Clear All Application Data"
        message="Are you sure you want to completely erase all local records? All daily logs, workouts, notes, habits, and goals will be permanently deleted."
        confirmLabel="Clear Everything"
        danger
      />

      <ConfirmDialog
        isOpen={sampleConfirmOpen}
        onClose={() => setSampleConfirmOpen(false)}
        onConfirm={() => {
          onResetSampleData();
          setStatusMessage({
            type: 'success',
            text: 'Application restored to realistic sample data.',
          });
        }}
        title="Reset to Sample Data"
        message="This will replace your current data with the realistic demonstration dataset. Any user entries not exported will be overwritten."
        confirmLabel="Reset to Sample"
        danger={false}
      />
    </div>
  );
};
