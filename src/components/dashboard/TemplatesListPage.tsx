import React from 'react';
import { ALL_TEMPLATES } from '../templates/TemplateRenderer';
import { TemplateId } from '../../core/types/resume';
import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';

interface TemplatesListPageProps {
  activeTemplateId?: TemplateId;
  onSelectTemplate: (templateId: TemplateId) => void;
}

export const TemplatesListPage: React.FC<TemplatesListPageProps> = ({
  activeTemplateId,
  onSelectTemplate,
}) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400 mb-1">
          <FileText className="w-4 h-4" />
          <span>Resume Templates</span>
        </div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">
          Choose an ATS-Tested Resume Template
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Browse every layout from top to bottom and click <strong>Use Template</strong> to open it in your workspace.
        </p>
      </div>

      {/* Vertical Top-to-Down Template Stack */}
      <div className="space-y-3">
        {ALL_TEMPLATES.map((tmpl, index) => {
          const isCurrent = activeTemplateId === tmpl.id;
          return (
            <div
              key={tmpl.id}
              onClick={() => onSelectTemplate(tmpl.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTemplate(tmpl.id);
                }
              }}
              className={`w-full cursor-pointer p-5 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isCurrent
                  ? 'bg-indigo-950/30 border-indigo-500 shadow-lg shadow-indigo-950/30'
                  : 'bg-slate-900/70 hover:bg-slate-900 border-slate-800 hover:border-indigo-500/50'
              }`}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-slate-500">#{index + 1}</span>
                  <h2 className="text-base font-bold text-white">{tmpl.name}</h2>
                  <span className={`text-[10px] px-2 py-0.5 rounded border ${tmpl.badgeColor}`}>
                    {tmpl.category}
                  </span>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" /> Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{tmpl.tagline}</p>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectTemplate(tmpl.id);
                }}
                className="shrink-0 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition shadow-md shadow-indigo-600/20"
              >
                <span>Use Template</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
