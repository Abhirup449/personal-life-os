import React, { useState, useMemo } from 'react';
import {
  Smartphone,
  Upload,
  CheckCircle2,
  FileText,
  Brain,
  Tv,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { SegmentedControl } from '../common/SegmentedControl';
import { parseScreenTimeText, ScreenTimeParseResult } from '../../lib/parsers/screenTimeParser';
import { getTodayDateString } from '../../lib/dates/dateUtils';

interface ScreenTimeImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (result: ScreenTimeParseResult) => void;
}

export const ScreenTimeImportModal: React.FC<ScreenTimeImportModalProps> = ({
  isOpen,
  onClose,
  onImport,
}) => {
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [inputText, setInputText] = useState('');
  const [activeTab, setActiveTab] = useState<'paste' | 'file' | 'guide'>('paste');
  const [appliedSuccess, setAppliedSuccess] = useState(false);

  const parseResult: ScreenTimeParseResult = useMemo(() => {
    return parseScreenTimeText(inputText, selectedDate);
  }, [inputText, selectedDate]);

  const handleApply = () => {
    if (parseResult.totalMinutes === 0 && !inputText.trim()) return;
    onImport({ ...parseResult, date: selectedDate });
    setAppliedSuccess(true);
    setTimeout(() => {
      setAppliedSuccess(false);
      onClose();
      setInputText('');
    }, 1200);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setInputText(content);
        setActiveTab('paste');
      }
    };
    reader.readAsText(file);
  };

  const applyPreset = (preset: 'dev' | 'social' | 'balanced') => {
    if (preset === 'dev') {
      setInputText(
        `VS Code: 3h 15m\nTerminal / Git: 45m\nSlack: 30m\nYouTube: 40m\nKindle: 30m`
      );
    } else if (preset === 'social') {
      setInputText(
        `Instagram: 1h 20m\nYouTube: 1h 45m\nNetflix: 1h\nProductivity & Finance: 45m`
      );
    } else {
      setInputText(
        `Productivity & Work: 2h 30m\nEntertainment & Social: 45m\nApple Books: 40m`
      );
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Import Screen Time Telemetry" maxWidth="lg">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-hairline gap-3">
          <p className="text-xs text-ink-muted">
            Auto-categorize device usage into Deep Focus, Reading, and baseline Entertainment deductions.
          </p>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-ink-muted">Target Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-surface-subtle border border-hairline-strong rounded-lg px-2.5 py-1.5 text-xs text-ink-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>
        </div>

        <SegmentedControl
          ariaLabel="Import Source Mode"
          size="sm"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { id: 'paste', label: 'Paste Text or Apps' },
            { id: 'file', label: 'Upload CSV / JSON' },
            { id: 'guide', label: 'iOS & Mac Guide' },
          ]}
        />

        {activeTab === 'paste' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-ink-muted flex-wrap gap-2">
              <span>Paste summary text, app lines, or categories:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-ink-faint">Presets:</span>
                {(['dev', 'social', 'balanced'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="px-2 py-0.5 rounded bg-surface-subtle border border-hairline hover:border-accent/40 hover:text-accent text-[11px] font-mono transition-colors capitalize"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={5}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste Apple Screen Time or Digital Wellbeing summary here...&#10;Examples:&#10;Productivity & Finance: 2h 45m&#10;Social & Entertainment: 1h 20m&#10;Reading: 35m"
              className="w-full bg-surface-canvas border border-hairline-strong rounded-xl p-3 text-xs text-ink-primary placeholder-ink-faint font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent resize-y"
            />
          </div>
        )}

        {activeTab === 'file' && (
          <div className="border border-dashed border-hairline-strong rounded-2xl p-8 text-center space-y-3 hover:border-accent/50 transition-colors bg-surface-subtle/20">
            <div className="w-12 h-12 rounded-xl bg-surface-subtle border border-hairline flex items-center justify-center mx-auto text-accent">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-ink-primary">
                Upload Screen Time CSV, JSON, or ActivityWatch export
              </p>
              <p className="text-[11px] text-ink-muted mt-1">
                Supports RescueTime daily export, Apple Shortcut CSV, or JSON dump.
              </p>
            </div>
            <label className="inline-block cursor-pointer">
              <span className="min-h-[40px] px-4 py-2 rounded-xl bg-surface-subtle border border-hairline-strong hover:border-accent/50 text-ink-primary font-medium text-xs flex items-center gap-2 transition-colors">
                <FileText className="w-4 h-4 text-accent" />
                <span>Select File (.csv, .json, .txt)</span>
              </span>
              <input type="file" accept=".csv,.json,.txt" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        )}

        {activeTab === 'guide' && (
          <div className="p-4 rounded-xl border border-hairline bg-surface-subtle/30 space-y-3 text-xs text-ink-body">
            <div className="flex items-center gap-2 text-ink-primary font-semibold">
              <Smartphone className="w-4 h-4 text-accent" />
              <span>How to Export from iOS / macOS</span>
            </div>
            <p className="text-ink-muted leading-relaxed">
              Apple restricts direct browser access to the private Screen Time database. You can import your data in two easy ways:
            </p>
            <ol className="list-decimal pl-4 space-y-2 text-ink-muted">
              <li>
                <strong className="text-ink-primary">Copy Category Summary</strong>: Open{' '}
                <span className="font-mono text-ink-primary">Settings → Screen Time → See All Activity</span> and paste totals directly.
              </li>
              <li>
                <strong className="text-ink-primary">1-Tap Apple Shortcut</strong>: Compile today's app hours into clipboard or CSV and import above.
              </li>
            </ol>
          </div>
        )}

        {/* Live Parsed Preview */}
        <div className="p-4 rounded-xl border border-hairline bg-surface-subtle/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-semibold text-ink-primary tracking-wider uppercase">
              Parsed Telemetry Breakdown
            </span>
            <span className="text-[11px] font-mono text-ink-muted tabular-nums">
              Total: {Math.floor(parseResult.totalMinutes / 60)}h {parseResult.totalMinutes % 60}m
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 border border-hairline rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-hairline bg-surface-elevated/60 overflow-hidden">
            <div className="p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4 text-accent" />
                <div>
                  <div className="text-[11px] text-ink-muted">Deep Focus</div>
                  <div className="font-mono text-xs font-bold text-accent tabular-nums">
                    {parseResult.focusMinutes}m
                  </div>
                </div>
              </div>
              <span className="text-[10px] text-status-positive font-mono">+Baseline</span>
            </div>

            <div className="p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-status-negative" />
                <div>
                  <div className="text-[11px] text-ink-muted">Entertainment</div>
                  <div className="font-mono text-xs font-bold text-status-negative tabular-nums">
                    {parseResult.entertainmentMinutes}m
                  </div>
                </div>
              </div>
              <span className="text-[10px] text-status-negative font-mono">-Penalty</span>
            </div>

            <div className="p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-status-positive" />
                <div>
                  <div className="text-[11px] text-ink-muted">Reading</div>
                  <div className="font-mono text-xs font-bold text-status-positive tabular-nums">
                    {parseResult.readingMinutes}m
                  </div>
                </div>
              </div>
              <span className="text-[10px] text-ink-muted font-mono">+Volume</span>
            </div>
          </div>

          {parseResult.items.length > 0 && (
            <div className="pt-2 border-t border-hairline flex items-center gap-2 flex-wrap text-[11px]">
              <span className="text-ink-faint">Detected items:</span>
              {parseResult.items.map((item, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-full font-mono text-[10px] border border-hairline bg-surface-elevated text-ink-muted"
                >
                  {item.name}: {item.durationMinutes}m
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2">
          <Button variant="ghost" size="md" onClick={onClose}>
            Cancel
          </Button>

          <Button
            variant="primary"
            size="md"
            disabled={parseResult.totalMinutes === 0}
            onClick={handleApply}
            icon={
              appliedSuccess ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )
            }
          >
            {appliedSuccess ? 'Applied to Daily Log' : `Apply to Daily Log (${selectedDate})`}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
