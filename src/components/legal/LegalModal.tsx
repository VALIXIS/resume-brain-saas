import React from 'react';
import { FileText, ShieldCheck, RefreshCw, X } from 'lucide-react';

export type LegalTab = 'terms' | 'refund' | 'privacy';

interface LegalModalProps {
  isOpen: boolean;
  activeTab: LegalTab;
  onSelectTab: (tab: LegalTab) => void;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  activeTab,
  onSelectTab,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150 print:hidden"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl text-slate-100 p-5 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close legal policy modal"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition min-w-[40px] min-h-[40px] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-4 pr-10">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">VALIXIS CORE • Policies & Legal</h2>
            <p className="text-xs text-slate-400">Effective Date: December 31, 2026 • resumebrain.valixis.tech</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 mb-5">
          <button
            type="button"
            onClick={() => onSelectTab('terms')}
            className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'terms' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Terms</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('refund')}
            className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'refund' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refund Policy</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('privacy')}
            className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'privacy' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Privacy Policy</span>
          </button>
        </div>

        {/* Policy Body */}
        <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
          {activeTab === 'terms' && (
            <>
              <h3 className="text-sm font-bold text-white">Terms of Service</h3>
              <p>
                By accessing <strong>Resume Brain</strong> (operated by <strong>VALIXIS CORE</strong> at{' '}
                <code>https://resumebrain.valixis.tech</code>), you agree to use the resume editor, ATS Radar,
                and AI tailoring tools solely for lawful personal or career-search purposes.
              </p>
              <p>
                <strong>Pay-Per-Export Credits:</strong> Editing, ATS scoring, job description matching, and
                on-device previews are free. PDF export credits are priced at ₹50 per single export (or ₹200 for
                a 5-export pack) with no recurring subscription or automatic renewal.
              </p>
              <p>
                <strong>Intellectual Property:</strong> You retain 100% ownership of all resume content you
                author, import, or export. VALIXIS CORE makes no claim over your career data.
              </p>
            </>
          )}

          {activeTab === 'refund' && (
            <>
              <h3 className="text-sm font-bold text-white">Refund & Cancellation Policy</h3>
              <p>
                Resume Brain uses a transparent <strong>pay-per-resume-output</strong> model (₹50 per export
                credit) with zero recurring subscriptions, so there is nothing to cancel.
              </p>
              <p>
                <strong>Failed or Duplicate Debits:</strong> If your UPI, card, or netbanking payment was
                debited by Razorpay but your export credit was not added, or if you were charged twice due to a
                network interruption, email{' '}
                <a href="mailto:support@valixis.tech" className="text-indigo-400 underline">
                  support@valixis.tech
                </a>{' '}
                with your Razorpay Payment ID / Receipt ID within 7 days.
              </p>
              <p>
                <strong>Refund Timeline:</strong> Verified duplicate or unfulfilled charges are refunded 100% to
                your original payment method within 5–7 business days.
              </p>
            </>
          )}

          {activeTab === 'privacy' && (
            <>
              <h3 className="text-sm font-bold text-white">Privacy & Data Protection Policy</h3>
              <p>
                <strong>Local-First Storage:</strong> Your active resume drafts, ATS score history, and PDF
                preferences are stored locally inside your browser&apos;s <code>localStorage</code>.
              </p>
              <p>
                <strong>Optional Cloud Sync:</strong> If you sign in with Firebase Auth (Google or Email), your
                resumes can be backed up to Supabase (<code>resume-cloud-sync</code>) so you can access them on
                both Web and the Resume Brain mobile app.
              </p>
              <p>
                <strong>Zero Key Exposure & Payment Security:</strong> We never ask for or store user AI API
                keys. Payments are processed securely via Razorpay; VALIXIS CORE never stores your card, UPI
                PIN, or banking credentials. Contact:{' '}
                <a href="mailto:support@valixis.tech" className="text-indigo-400 underline">
                  support@valixis.tech
                </a>
                .
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
