import React, { useEffect, useRef, useState } from 'react';
import { Resume, TemplateId } from '../../core/types/resume';
import { TemplateRenderer, ALL_TEMPLATES } from '../templates/TemplateRenderer';
import { ZoomIn, ZoomOut, RotateCcw, Palette, SlidersHorizontal } from 'lucide-react';

interface PreviewPaneProps {
  resume: Resume;
  onSelectTemplate: (templateId: TemplateId) => void;
}

const A4_HEIGHT_PX = 1123; // 297mm at 96dpi
const PDF_CONFIG_KEY = 'resumebrain_pdf_export_config_v1';

interface WebPdfConfig {
  margin: 'compact' | 'standard' | 'spacious';
  fontScale: '92%' | '100%' | '106%';
  accentId: string;
  hideIcons: boolean;
  showPageGuide: boolean;
}

const ACCENT_PALETTES = [
  { id: 'default', label: 'Default', hex: '' },
  { id: 'navy', label: 'Navy', hex: '#1e3a8a' },
  { id: 'charcoal', label: 'Charcoal', hex: '#1e293b' },
  { id: 'burgundy', label: 'Burgundy', hex: '#701a28' },
  { id: 'emerald', label: 'Emerald', hex: '#064e3b' },
  { id: 'teal', label: 'Teal', hex: '#115e59' },
  { id: 'indigo', label: 'Indigo', hex: '#312e81' },
  { id: 'mono', label: 'Black', hex: '#111827' },
] as const;

const DEFAULT_PDF_CONFIG: WebPdfConfig = {
  margin: 'standard',
  fontScale: '100%',
  accentId: 'default',
  hideIcons: false,
  showPageGuide: true,
};

function loadPdfConfig(): WebPdfConfig {
  try {
    const raw = localStorage.getItem(PDF_CONFIG_KEY);
    if (raw) {
      return { ...DEFAULT_PDF_CONFIG, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore
  }
  return DEFAULT_PDF_CONFIG;
}

export const PreviewPane: React.FC<PreviewPaneProps> = ({ resume, onSelectTemplate }) => {
  const [zoom, setZoom] = useState(90);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [showPdfOptions, setShowPdfOptions] = useState(false);
  const [pdfConfig, setPdfConfig] = useState<WebPdfConfig>(loadPdfConfig);
  const [estimatedPages, setEstimatedPages] = useState(1);
  const sheetContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PDF_CONFIG_KEY, JSON.stringify(pdfConfig));
    } catch {
      // Ignore storage failures
    }
  }, [pdfConfig]);

  useEffect(() => {
    const el = sheetContainerRef.current;
    if (!el) return;
    const updatePages = () => {
      const sheet = el.querySelector('.resume-sheet') as HTMLElement | null;
      const height = sheet ? sheet.scrollHeight : el.scrollHeight;
      setEstimatedPages(Math.max(1, Math.ceil(height / A4_HEIGHT_PX)));
    };
    updatePages();
    const observer = new ResizeObserver(updatePages);
    observer.observe(el);
    return () => observer.disconnect();
  }, [resume, pdfConfig]);

  const marginPaddingMap: Record<WebPdfConfig['margin'], string> = {
    compact: '11mm',
    standard: '16mm',
    spacious: '20mm',
  };

  const selectedAccent = ACCENT_PALETTES.find((p) => p.id === pdfConfig.accentId);
  const customCssVars: React.CSSProperties = {
    '--resume-print-padding': marginPaddingMap[pdfConfig.margin],
    '--resume-font-scale': pdfConfig.fontScale,
    ...(selectedAccent?.hex ? { '--resume-accent': selectedAccent.hex } : {}),
  } as React.CSSProperties;

  const handleZoomIn = () => setZoom((prev) => Math.min(130, prev + 10));
  const handleZoomOut = () => setZoom((prev) => Math.max(60, prev - 10));
  const handleZoomReset = () => setZoom(90);

  const activeTemplate = ALL_TEMPLATES.find((t) => t.id === resume.templateId) || ALL_TEMPLATES[0];

  return (
    <div className="flex flex-col h-full bg-slate-950 overflow-hidden relative">
      {/* Top Floating Controls Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 shrink-0 z-20">
        {/* Template Selector Trigger */}
        <div className="relative">
          <button
            onClick={() => {
              setShowTemplatePicker(!showTemplatePicker);
              setShowPdfOptions(false);
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition border border-slate-700"
          >
            <Palette className="w-3.5 h-3.5 text-indigo-400" />
            <span>
              Template: <strong className="text-white">{activeTemplate.name}</strong>
            </span>
          </button>

          {/* Template Dropdown */}
          {showTemplatePicker && (
            <div className="absolute top-full left-0 mt-2 w-72 p-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-30 space-y-1 animate-in fade-in">
              <p className="text-[10px] uppercase font-bold text-slate-400 px-2 py-1">Select ATS Layout</p>
              {ALL_TEMPLATES.map((tmpl) => (
                <button
                  key={tmpl.id}
                  onClick={() => {
                    onSelectTemplate(tmpl.id);
                    setShowTemplatePicker(false);
                  }}
                  className={`w-full text-left p-2 rounded-lg text-xs transition flex flex-col ${
                    resume.templateId === tmpl.id
                      ? 'bg-indigo-600 text-white font-medium'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="font-semibold">{tmpl.name}</span>
                    <span className={`text-[9px] px-1.5 py-0.2 rounded border ${tmpl.badgeColor}`}>
                      {tmpl.category}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] leading-tight ${
                      resume.templateId === tmpl.id ? 'text-indigo-100' : 'text-slate-500'
                    }`}
                  >
                    {tmpl.tagline}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* PDF / Page-Fit & Zoom Controls */}
        <div className="flex items-center gap-2">
          {/* Page Count Pill */}
          <span
            className={`hidden sm:inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-semibold border ${
              estimatedPages === 1
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
            }`}
            title="Estimated A4 pages when exported to PDF"
          >
            {estimatedPages === 1 ? 'Fits 1 Page' : `${estimatedPages} Pages (A4)`}
          </span>

          {/* PDF Export Customization Popover (Day 17) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowPdfOptions((p) => !p);
                setShowTemplatePicker(false);
              }}
              aria-label="PDF export customization"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">PDF Setup</span>
            </button>

            {showPdfOptions && (
              <div className="absolute top-full right-0 mt-2 w-72 p-3.5 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-30 space-y-3.5 animate-in fade-in">
                {/* Accent Color Palette */}
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 mb-2">
                    Accent Color Palette
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ACCENT_PALETTES.map((pal) => {
                      const active = pdfConfig.accentId === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() => setPdfConfig((prev) => ({ ...prev, accentId: pal.id }))}
                          className={`py-1.5 px-1.5 rounded-lg text-[10px] font-semibold border flex items-center justify-center gap-1 transition ${
                            active
                              ? 'border-indigo-400 bg-indigo-500/20 text-white'
                              : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/20 shrink-0"
                            style={{ backgroundColor: pal.hex || '#6366f1' }}
                          />
                          <span className="truncate">{pal.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Scale */}
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 mb-1.5">
                    Font Scale
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {(['92%', '100%', '106%'] as const).map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => setPdfConfig((prev) => ({ ...prev, fontScale: scale }))}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold transition ${
                          pdfConfig.fontScale === scale
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {scale === '92%' ? 'Small' : scale === '100%' ? 'Normal' : 'Large'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Page Margins */}
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 mb-1.5">
                    Page Margins
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {(['compact', 'standard', 'spacious'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPdfConfig((prev) => ({ ...prev, margin: m }))}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold capitalize transition ${
                          pdfConfig.margin === m
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Toggles */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                    <span>Hide Decorative Link Icons</span>
                    <input
                      type="checkbox"
                      checked={pdfConfig.hideIcons}
                      onChange={(e) =>
                        setPdfConfig((prev) => ({ ...prev, hideIcons: e.target.checked }))
                      }
                      className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-0"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                    <span>Show A4 Page-1 Guide</span>
                    <input
                      type="checkbox"
                      checked={pdfConfig.showPageGuide}
                      onChange={(e) =>
                        setPdfConfig((prev) => ({ ...prev, showPageGuide: e.target.checked }))
                      }
                      className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-0"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-slate-800/80 rounded-lg p-0.5 border border-slate-700 text-slate-300">
            <button
              onClick={handleZoomOut}
              className="p-1 hover:text-white rounded hover:bg-slate-700 transition"
              title="Zoom Out"
              aria-label="Zoom out preview"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono px-2">{zoom}%</span>
            <button
              onClick={handleZoomIn}
              className="p-1 hover:text-white rounded hover:bg-slate-700 transition"
              title="Zoom In"
              aria-label="Zoom in preview"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleZoomReset}
              className="p-1 hover:text-white rounded hover:bg-slate-700 transition text-[10px]"
              title="Reset Zoom"
              aria-label="Reset zoom"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* A4 Live Canvas Viewport */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center items-start print:p-0 print:m-0 print:overflow-visible">
        <div
          ref={sheetContainerRef}
          data-custom-accent={selectedAccent?.hex ? 'true' : 'false'}
          data-hide-icons={pdfConfig.hideIcons ? 'true' : 'false'}
          className="relative transition-transform origin-top print:transform-none"
          style={{
            transform: `scale(${zoom / 100})`,
            ...customCssVars,
          }}
        >
          <TemplateRenderer resume={resume} />
          {pdfConfig.showPageGuide && estimatedPages > 1 && (
            <div
              className="pointer-events-none absolute left-0 right-0 border-t-2 border-dashed border-amber-400/70 flex justify-end print:hidden"
              style={{ top: `${A4_HEIGHT_PX}px` }}
            >
              <span className="bg-amber-500 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded-b">
                Page 1 End (A4)
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
