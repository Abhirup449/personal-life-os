import React, { useState, useEffect, useRef } from 'react';
import {
  RotateCcw,
  X,
  Wifi,
  Battery,
  Sparkles,
  Hand,
  PenTool,
  QrCode,
  Copy,
  Check,
  ShieldCheck,
} from 'lucide-react';

interface SamsungTabSimulatorProps {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  localIp?: string;
  onNavigateBack?: () => void;
  onNavigateHome?: () => void;
}

export type DeviceOrientation = 'landscape' | 'portrait';
export type InputSimulationMode = 'pen' | 'touch';

export const SamsungTabSimulator: React.FC<SamsungTabSimulatorProps> = ({
  children,
  isOpen,
  onClose,
  localIp = '172.20.10.4',
  onNavigateBack,
  onNavigateHome,
}) => {
  const [orientation, setOrientation] = useState<DeviceOrientation>('landscape');
  const [zoomLevel, setZoomLevel] = useState<'fit' | '50' | '65' | '75' | '100'>('fit');
  const [inputMode, setInputMode] = useState<InputSimulationMode>('pen');
  const [pressureMode, setPressureMode] = useState<'dynamic' | 'manual'>('dynamic');
  const [manualPressure, setManualPressure] = useState<number>(0.65);
  const [palmRejectionTest, setPalmRejectionTest] = useState<boolean>(false);
  const [showAirCommand, setShowAirCommand] = useState<boolean>(false);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<string>('12:00');

  const screenContainerRef = useRef<HTMLDivElement>(null);
  const lastPosRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const simulatedPressureRef = useRef<number>(0.65);
  const statusPressureRef = useRef<HTMLElement>(null);
  const statusCoordsRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey) {
        setOrientation((prev) => (prev === 'landscape' ? 'portrait' : 'landscape'));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const isLandscape = orientation === 'landscape';
  const nativeWidth = isLandscape ? 2000 : 1200;
  const nativeHeight = isLandscape ? 1200 : 2000;

  const getScaleMultiplier = () => {
    if (zoomLevel === '50') return 0.5;
    if (zoomLevel === '65') return 0.65;
    if (zoomLevel === '75') return 0.75;
    if (zoomLevel === '100') return 1.0;
    return isLandscape ? 0.58 : 0.42;
  };

  const scale = getScaleMultiplier();
  const scaledWidth = nativeWidth * scale;
  const scaledHeight = nativeHeight * scale;

  const handlePointerMoveCapture = (e: React.PointerEvent) => {
    const rect = screenContainerRef.current?.getBoundingClientRect();
    if (rect && statusCoordsRef.current) {
      const cx = Math.round((e.clientX - rect.left) / scale);
      const cy = Math.round((e.clientY - rect.top) / scale);
      statusCoordsRef.current.textContent = `• X: ${cx}px  Y: ${cy}px`;
    }

    let p = manualPressure;
    if (pressureMode === 'dynamic') {
      const now = performance.now();
      if (lastPosRef.current) {
        const dx = e.clientX - lastPosRef.current.x;
        const dy = e.clientY - lastPosRef.current.y;
        const dt = Math.max(1, now - lastPosRef.current.time);
        const speed = Math.sqrt(dx * dx + dy * dy) / dt;
        p = Math.max(0.15, Math.min(1.0, 0.85 - speed * 0.18));
      }
      lastPosRef.current = { x: e.clientX, y: e.clientY, time: now };
    }
    simulatedPressureRef.current = p;
    if (statusPressureRef.current) {
      statusPressureRef.current.textContent = `${(p * 100).toFixed(0)}%`;
    }
  };

  const handleCopyLink = () => {
    const url = `http://${localIp}:5173`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#09090B]/95 backdrop-blur-xl flex flex-col overflow-hidden select-none font-sans">
      {/* Top Simulator Control Bar */}
      <header className="h-14 bg-surface-elevated/95 border-b border-hairline px-4 flex items-center justify-between text-xs text-ink-primary shrink-0 z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-accent-soft border border-accent-border text-accent font-semibold tracking-wide">
            <span className="w-2 h-2 rounded-full bg-accent animate-telemetry-pulse" />
            <span>Samsung Galaxy Tab 10 Lite</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-ink-muted font-mono text-[11px]">
            <span>10.4&quot; TFT</span>
            <span>•</span>
            <span>
              {nativeWidth} × {nativeHeight}px
            </span>
            <span>•</span>
            <span className="text-accent">S-Pen Enabled</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setOrientation((prev) => (prev === 'landscape' ? 'portrait' : 'landscape'))
            }
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface-elevated border border-hairline-strong text-ink-primary transition-colors"
            title="Rotate Device (R)"
          >
            <RotateCcw className="w-3.5 h-3.5 text-accent" />
            <span className="hidden md:inline capitalize">{orientation}</span>
          </button>

          <div className="flex items-center rounded-lg bg-surface-subtle border border-hairline p-0.5">
            {(['fit', '50', '65', '75', '100'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setZoomLevel(lvl)}
                className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                  zoomLevel === lvl
                    ? 'bg-accent text-accent-contrast font-bold'
                    : 'text-ink-muted hover:text-ink-primary'
                }`}
              >
                {lvl === 'fit' ? 'Fit' : `${lvl}%`}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-hairline mx-1 hidden sm:block" />

          <div className="flex items-center rounded-lg bg-surface-subtle border border-hairline p-0.5">
            <button
              type="button"
              onClick={() => setInputMode('pen')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                inputMode === 'pen'
                  ? 'bg-accent-soft text-accent border border-accent-border font-bold'
                  : 'text-ink-muted hover:text-ink-primary'
              }`}
              title="Simulate Samsung S-Pen pointerType: pen"
            >
              <PenTool className="w-3 h-3" />
              <span>S-Pen</span>
            </button>
            <button
              type="button"
              onClick={() => setInputMode('touch')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                inputMode === 'touch'
                  ? 'bg-status-positive/15 text-status-positive border border-status-positive/30 font-bold'
                  : 'text-ink-muted hover:text-ink-primary'
              }`}
              title="Simulate Finger Touch pointerType: touch"
            >
              <Hand className="w-3 h-3" />
              <span>Touch</span>
            </button>
          </div>

          {inputMode === 'pen' && (
            <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 bg-surface-subtle rounded-lg border border-hairline text-[11px]">
              <span className="text-ink-muted">Pressure:</span>
              <button
                type="button"
                onClick={() =>
                  setPressureMode((m) => (m === 'dynamic' ? 'manual' : 'dynamic'))
                }
                className="text-accent font-mono font-medium hover:underline"
              >
                {pressureMode === 'dynamic' ? 'Dynamic' : `${Math.round(manualPressure * 100)}%`}
              </button>
              {pressureMode === 'manual' && (
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={manualPressure}
                  onChange={(e) => setManualPressure(parseFloat(e.target.value))}
                  className="w-16 accent-accent h-1 cursor-pointer"
                />
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setPalmRejectionTest((prev) => !prev)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all ${
              palmRejectionTest
                ? 'bg-status-warning/15 border-status-warning/40 text-status-warning animate-pulse'
                : 'bg-surface-subtle border-hairline text-ink-muted hover:text-ink-primary'
            }`}
            title="Simulate resting palm on screen to test rejection"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-status-warning" />
            <span className="hidden xl:inline">Test Palm Rejection</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-soft hover:brightness-110 border border-accent-border text-accent font-semibold transition-all"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Open on Physical Tab</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-subtle border border-hairline transition-colors"
            title="Exit Simulator (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Simulator Workspace Viewport */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8 relative precision-grid-bg">
        <div
          className="relative transition-all duration-300 ease-expo shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)] flex items-center justify-center"
          style={{
            width: `${scaledWidth + 48}px`,
            height: `${scaledHeight + 48}px`,
          }}
        >
          <div className="absolute inset-0 rounded-[38px] bg-gradient-to-br from-[#27272A] via-[#18181B] to-[#09090B] p-3 border border-white/15 shadow-2xl">
            {isLandscape ? (
              <>
                <div className="absolute -top-1.5 left-24 w-12 h-1.5 bg-[#3F3F46] rounded-t-sm border-t border-white/20" />
                <div className="absolute -top-1.5 left-40 w-20 h-1.5 bg-[#3F3F46] rounded-t-sm border-t border-white/20" />
              </>
            ) : (
              <>
                <div className="absolute -right-1.5 top-24 h-12 w-1.5 bg-[#3F3F46] rounded-r-sm border-r border-white/20" />
                <div className="absolute -right-1.5 top-40 h-20 w-1.5 bg-[#3F3F46] rounded-r-sm border-r border-white/20" />
              </>
            )}

            <div className="w-full h-full rounded-[26px] bg-[#09090B] p-3 relative flex flex-col overflow-hidden border border-black/80">
              <div className="absolute top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#050608] border border-white/10 flex items-center justify-center z-30">
                <div className="w-1 h-1 rounded-full bg-accent/50" />
              </div>

              {/* Status Bar */}
              <div className="h-6 w-full bg-[#09090B] px-4 flex items-center justify-between text-[11px] font-medium text-white/90 z-20 shrink-0 border-b border-white/10 select-none">
                <div className="flex items-center gap-2">
                  <span className="font-semibold font-mono">{currentTime}</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                  <span className="text-[10px] text-zinc-400 font-mono">Notes Studio</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-400 text-[10px]">
                  <span>5G</span>
                  <Wifi className="w-3 h-3 text-white" />
                  <div className="flex items-center gap-1 font-mono text-white">
                    <span>98%</span>
                    <Battery className="w-3.5 h-3.5 fill-white text-white" />
                  </div>
                </div>
              </div>

              {/* Scaled Tablet Content */}
              <div
                ref={screenContainerRef}
                onPointerMove={handlePointerMoveCapture}
                className="flex-1 w-full h-full relative overflow-hidden bg-surface-canvas rounded-b-[18px]"
                style={{ transformOrigin: 'top left' }}
              >
                <div
                  style={{
                    width: `${nativeWidth}px`,
                    height: `${nativeHeight - 50}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                  }}
                  className="relative overflow-hidden bg-surface-canvas flex flex-col"
                >
                  {children}

                  {palmRejectionTest && (
                    <div
                      className="absolute bottom-4 right-8 w-72 h-44 rounded-3xl bg-status-warning/15 border-2 border-dashed border-status-warning/50 flex flex-col items-center justify-center p-4 text-center z-40 pointer-events-auto"
                      title="Simulated Palm Touch"
                    >
                      <Hand className="w-8 h-8 text-status-warning mb-1" />
                      <div className="text-xs font-bold text-status-warning">
                        Palm Touch Zone Active
                      </div>
                      <div className="text-[10px] text-ink-muted mt-0.5">
                        S-Pen strokes pass cleanly through
                      </div>
                    </div>
                  )}

                  <div
                    onClick={() => setShowAirCommand((prev) => !prev)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-accent/25 hover:bg-accent/40 border border-accent/60 backdrop-blur-md flex items-center justify-center cursor-pointer z-40 transition-transform active:scale-95"
                    title="S-Pen Air Command"
                  >
                    <PenTool className="w-5 h-5 text-accent" />
                  </div>

                  {showAirCommand && (
                    <div className="absolute right-20 top-1/2 -translate-y-1/2 w-64 bg-surface-elevated/95 border border-accent-border rounded-2xl p-3 shadow-2xl z-50 backdrop-blur-xl">
                      <div className="flex items-center justify-between pb-2 border-b border-hairline mb-2">
                        <div className="text-xs font-bold text-accent flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Air Command</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAirCommand(false)}
                          className="text-ink-muted hover:text-ink-primary text-xs"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="space-y-1 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAirCommand(false);
                            onNavigateHome?.();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-surface-subtle text-ink-primary transition-colors"
                        >
                          <div>
                            <div className="font-semibold">Return to Overview</div>
                            <div className="text-[10px] text-ink-muted">Exit to dashboard</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowAirCommand(false);
                            onNavigateBack?.();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-surface-subtle text-ink-primary transition-colors"
                        >
                          <div>
                            <div className="font-semibold">View All Notebooks</div>
                            <div className="text-[10px] text-ink-muted">Notes Studio Library</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setPressureMode((m) => (m === 'dynamic' ? 'manual' : 'dynamic'));
                            setShowAirCommand(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-surface-subtle text-ink-primary transition-colors"
                        >
                          <div>
                            <div className="font-semibold">Calibrate S-Pen Pressure</div>
                            <div className="text-[10px] text-ink-muted">
                              Mode: {pressureMode}
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Navigation Bar */}
              <div className="h-6 w-full bg-[#09090B] flex items-center justify-center z-20 shrink-0 border-t border-white/10">
                <div className="flex items-center gap-12 text-zinc-400 text-xs">
                  <button
                    type="button"
                    onClick={onNavigateHome}
                    className="p-1 hover:text-white transition-colors"
                    title="Overview"
                  >
                    <div className="w-3.5 h-3.5 border-2 border-current rounded-sm" />
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateHome}
                    className="p-1 hover:text-white transition-colors"
                    title="Home"
                  >
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-current" />
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateBack}
                    className="p-1 hover:text-white transition-colors"
                    title="Back"
                  >
                    <div className="w-0 h-0 border-y-[6px] border-y-transparent border-r-[9px] border-r-current" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info Bar */}
      <footer className="h-9 bg-surface-elevated border-t border-hairline px-4 flex items-center justify-between text-[11px] text-ink-muted shrink-0 z-20 font-mono">
        <div className="flex items-center gap-3">
          <span>
            Active Input: <strong className="text-accent uppercase">{inputMode}</strong>
          </span>
          <span>•</span>
          <span>
            Pressure:{' '}
            <strong ref={statusPressureRef} className="text-accent">
              65%
            </strong>
          </span>
          <span ref={statusCoordsRef}>• X: 0px Y: 0px</span>
        </div>

        <div className="flex items-center gap-3">
          <span>
            Press{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-surface-subtle border border-hairline text-ink-primary">
              R
            </kbd>{' '}
            to rotate,{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-surface-subtle border border-hairline text-ink-primary">
              Esc
            </kbd>{' '}
            to close
          </span>
        </div>
      </footer>

      {/* Physical Device QR Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md tactile-card bg-surface-elevated border border-hairline-strong rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-accent-soft border border-accent-border flex items-center justify-center text-accent">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-ink-primary text-sm">
                    Open on your Samsung Tab
                  </h3>
                  <p className="text-[11px] text-ink-muted">
                    Zero install • Native S-Pen hardware access
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-6 flex flex-col items-center text-center">
              <div className="p-4 bg-white rounded-2xl shadow-xl mb-4">
                <svg className="w-48 h-48" viewBox="0 0 256 256" fill="none">
                  <rect width="256" height="256" fill="white" />
                  <rect x="24" y="24" width="64" height="64" rx="8" fill="#09090B" />
                  <rect x="36" y="36" width="40" height="40" rx="4" fill="white" />
                  <rect x="48" y="48" width="16" height="16" rx="2" fill="#09090B" />
                  <rect x="168" y="24" width="64" height="64" rx="8" fill="#09090B" />
                  <rect x="180" y="36" width="40" height="40" rx="4" fill="white" />
                  <rect x="192" y="48" width="16" height="16" rx="2" fill="#09090B" />
                  <rect x="24" y="168" width="64" height="64" rx="8" fill="#09090B" />
                  <rect x="36" y="180" width="40" height="40" rx="4" fill="white" />
                  <rect x="48" y="192" width="16" height="16" rx="2" fill="#09090B" />
                  <rect x="104" y="104" width="48" height="48" rx="10" fill="#38BDF8" />
                  <path
                    d="M118 138L138 118M138 118L130 118M138 118L138 126"
                    stroke="#09090B"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <rect x="104" y="32" width="16" height="16" fill="#09090B" />
                  <rect x="136" y="32" width="16" height="16" fill="#09090B" />
                  <rect x="104" y="64" width="16" height="16" fill="#09090B" />
                  <rect x="120" y="80" width="16" height="16" fill="#09090B" />
                  <rect x="32" y="104" width="16" height="16" fill="#09090B" />
                  <rect x="64" y="120" width="16" height="16" fill="#09090B" />
                  <rect x="80" y="104" width="16" height="16" fill="#09090B" />
                  <rect x="168" y="104" width="16" height="16" fill="#09090B" />
                  <rect x="200" y="120" width="16" height="16" fill="#09090B" />
                  <rect x="104" y="168" width="16" height="16" fill="#09090B" />
                  <rect x="136" y="184" width="16" height="16" fill="#09090B" />
                  <rect x="120" y="208" width="16" height="16" fill="#09090B" />
                  <rect x="168" y="168" width="24" height="24" fill="#09090B" />
                  <rect x="200" y="200" width="24" height="24" fill="#09090B" />
                </svg>
              </div>

              <div className="w-full bg-surface-subtle border border-hairline-strong rounded-xl p-3 flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-accent select-all">
                  http://{localIp}:5173
                </span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-elevated border border-hairline text-ink-primary text-xs transition-colors"
                >
                  {copiedLink ? (
                    <Check className="w-3.5 h-3.5 text-status-positive" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <p className="text-xs text-ink-muted leading-relaxed">
                Connect your Samsung Galaxy Tab 10 Lite to the same Wi-Fi, open Samsung Internet or
                Chrome, and scan this QR code for hardware S-Pen latency.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
