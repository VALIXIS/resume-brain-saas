import React, { useEffect, useRef, useState } from 'react';
import { Resume, TemplateId } from '../../core/types/resume';
import { TemplateRenderer, ALL_TEMPLATES } from '../templates/TemplateRenderer';
import { ZoomIn, ZoomOut, RotateCcw, Palette, SlidersHorizontal } from 'lucide-react';

interface PreviewPaneProps {
  resume: Resume;
  onSelectTemplate: (templateId: TemplateId) => void;
}

const A4_HEIGHT_PX = 1123; // 297mm at 96dpi

export const PreviewPane: React.FC<PreviewPaneProps> = ({ resume, onSelectTemplate }) => {
  const [zoom, setZoom] = useState(90);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [showPdfOptions, setShowPdfOptions] = useState(false);
  const [pdfDensity, setPdfDensity] = useState<'compact' | 'standard' | 'spacious'>('standard');
  const [showPageGuide, setShowPageGuide] = useState(true);
  const [estimatedPages, setEstimatedPages] = useState(1);
  const sheetContainerRef = useRef<HTMLDivElement>(null);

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
  }, [resume, pdfDensity]);

  const densityStyles: Record<'compact' | 'standard' | 'spacious', React.CSSProperties> = {
    compact: { '--resume-print-padding': '11mm', '--resume-font-scale': '94%' } as React.CSSProperties,
    standard: { '--resume-print-padding': '16mm', '--resume-font-scale': '100%' } as React.CSSProperties,
    spacious: { '--resume-print-padding': '20mm', '--resume-font-scale': '104%' } as React.CSSProperties,
  };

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
            onClick={() => setShowTemplatePicker(!showTemplatePicker)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition border border-slate-700"
          >
            <Palette className="w-3.5 h-3.5 text-indigo-400" />
            <span>Template: <strong className="text-white">{activeTemplate.name}</strong></span>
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
                  <span className={`text-[10px] leading-tight ${resume.templateId === tmpl.id ? 'text-indigo-100' : 'text-slate-500'}`}>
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

          {/* PDF Customization Trigger */}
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
              <div className="absolute top-full right-0 mt-2 w-60 p-3 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-30 space-y-3 animate-in fade-in">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 mb-1.5">
                    Print Margin & Density
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {(['compact', 'standard', 'spacious'] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setPdfDensity(d)}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold capitalize transition ${
                          pdfDensity === d
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer pt-1 border-t border-slate-800">
                  <span>Show A4 Page-1 Guide</span>
                  <input
                    type="checkbox"
                    checked={showPageGuide}
                    onChange={(e) => setShowPageGuide(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-0"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-slate-800/80 rounded-lg p-0.5 border border-slate-700 text-slate-300">
          <button
            onClick={handleZoomOut}
            className="p-1 hover:text-white rounded hover:bg-slate-700 transition"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono px-2">{zoom}%</span>
          <button
            onClick={handleZoomIn}
            className="p-1 hover:text-white rounded hover:bg-slate-700 transition"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleZoomReset}
            className="p-1 hover:text-white rounded hover:bg-slate-700 transition text-[10px]"
            title="Reset Zoom"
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
          className="relative transition-transform origin-top print:transform-none"
          style={{
            transform: `scale(${zoom / 100})`,
            ...densityStyles[pdfDensity],
          }}
        >
          <TemplateRenderer resume={resume} />
          {showPageGuide && estimatedPages > 1 && (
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
