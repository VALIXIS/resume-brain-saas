import React, { useState } from 'react';
import { CheckCircle2, Cpu, KeyRound, ShieldCheck, X } from 'lucide-react';

interface AiSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
}

export const AiSettingsModal: React.FC<AiSettingsModalProps> = ({
  isOpen,
  onClose,
  isOnline,
}) => {
  const [byokEnabled, setByokEnabled] = useState(false);
  const [sessionKey, setSessionKey] = useState('');

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150 print:hidden"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl text-slate-100 p-4 sm:p-6 pb-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition min-w-[40px] min-h-[40px] flex items-center justify-center"
          aria-label="Close AI settings"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">AI Engine & Privacy Status</h2>
            <p className="text-xs text-slate-400">
              Dual-Shield architecture with zero mandatory API keys
            </p>
          </div>
        </div>

        {/* Default VALIXIS Cloud AI Active Card */}
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 mb-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              VALIXIS Cloud AI Active (Zero-Key)
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-500/30">
              {isOnline ? 'Online' : 'Offline Fallback'}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Requests route through our rate-limited Supabase & Cloudflare AI Gateway with automatic offline heuristic fallback.
          </p>
        </div>

        {/* Optional BYOK Toggle (Memory-Only) */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-400" />
              <div>
                <p className="text-xs font-bold text-white">Optional BYOK (Session Memory Only)</p>
                <p className="text-[11px] text-slate-400">
                  Not required. Never saved to localStorage or servers.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={byokEnabled}
              onClick={() => {
                setByokEnabled((prev) => !prev);
                if (byokEnabled) setSessionKey('');
              }}
              className={`w-10 h-6 rounded-full transition p-0.5 ${
                byokEnabled ? 'bg-indigo-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  byokEnabled ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {byokEnabled && (
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <input
                type="password"
                value={sessionKey}
                onChange={(e) => setSessionKey(e.target.value)}
                placeholder="Optional custom key (held in RAM for this tab only)"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <p className="text-[10px] text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                Cleared automatically when you close or refresh this tab.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
