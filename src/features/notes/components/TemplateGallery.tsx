import React, { useEffect, useRef } from 'react';
import { PageTemplate } from '../types';
import { renderPageTemplate } from '../canvas/strokeRenderer';

interface TemplateGalleryProps {
  onSelect: (template: PageTemplate) => void;
  onClose: () => void;
  currentTemplate?: PageTemplate;
}

const TEMPLATES: { key: PageTemplate; label: string }[] = [
  { key: 'blank', label: 'Blank' },
  { key: 'ruled', label: 'Ruled' },
  { key: 'grid', label: 'Grid' },
  { key: 'dotted', label: 'Dotted' },
  { key: 'cornell', label: 'Cornell Notes' },
  { key: 'isometric', label: 'Isometric' },
];

const PREVIEW_W = 80;
const PREVIEW_H = 110;

const TemplatePreview: React.FC<{ template: PageTemplate }> = ({ template }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = PREVIEW_W * dpr;
    canvas.height = PREVIEW_H * dpr;
    canvas.style.width = `${PREVIEW_W}px`;
    canvas.style.height = `${PREVIEW_H}px`;

    const transform = { scale: dpr, translateX: 0, translateY: 0 };
    renderPageTemplate(ctx, template, PREVIEW_W, PREVIEW_H, transform);
  }, [template]);

  return (
    <canvas
      ref={canvasRef}
      className="rounded-lg shadow-md border border-dark-border/40"
      style={{ width: PREVIEW_W, height: PREVIEW_H }}
    />
  );
};

export const TemplateGallery: React.FC<TemplateGalleryProps> = ({
  onSelect,
  onClose,
  currentTemplate,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-dark-surface border border-dark-border rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-bold text-white">Choose Template</h2>
          <button
            onClick={onClose}
            className="text-dark-muted hover:text-white text-xs px-3 py-1.5 rounded-lg hover:bg-dark-card/70"
          >
            Cancel
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {TEMPLATES.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => {
                onSelect(key);
                onClose();
              }}
              className={`flex flex-col items-center gap-2 p-2 rounded-xl transition-all ${
                currentTemplate === key
                  ? 'ring-2 ring-brand-accent bg-brand-accent/10'
                  : 'hover:bg-dark-card/60'
              }`}
            >
              <TemplatePreview template={key} />
              <span className="text-xs text-dark-muted font-medium">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
