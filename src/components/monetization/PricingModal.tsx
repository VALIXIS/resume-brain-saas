import React, { useState } from 'react';
import {
  addCreditsWithReceipt,
  BillingState,
  getAvailableCredits,
  getPurchaseReceipts,
  PRICE_PER_RESUME_INR,
  PurchaseReceipt,
} from '../../core/services/creditsService';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  HelpCircle,
  Receipt,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreditsUpdated?: (credits: number) => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({
  isOpen,
  onClose,
  onCreditsUpdated,
}) => {
  const [credits, setCredits] = useState<number>(getAvailableCredits);
  const [receipts, setReceipts] = useState<PurchaseReceipt[]>(getPurchaseReceipts);
  const [billingState, setBillingState] = useState<BillingState>('idle');
  const [selectedPack, setSelectedPack] = useState<{ name: string; credits: number; amount: number }>({
    name: 'Single Resume Output',
    credits: 1,
    amount: PRICE_PER_RESUME_INR,
  });
  const [showSupport, setShowSupport] = useState(false);

  if (!isOpen) return null;

  const handleCheckout = (pack: { name: string; credits: number; amount: number }) => {
    setSelectedPack(pack);
    setBillingState('processing');
    window.setTimeout(() => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setBillingState('failed');
        return;
      }
      const res = addCreditsWithReceipt(pack.credits, pack.amount, pack.name);
      setCredits(res.credits);
      setReceipts(getPurchaseReceipts());
      onCreditsUpdated?.(res.credits);
      setBillingState('success');
    }, 500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150 print:hidden"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl text-slate-100 p-4 sm:p-7 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close export credits and pricing"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition min-w-[40px] min-h-[40px] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header + Available Export Credits Badge */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pr-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Export Credits & Pricing</h2>
              <p className="text-xs text-slate-400">
                Pay only ₹{PRICE_PER_RESUME_INR} per Resume Output — zero recurring subscriptions
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-300">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Available Export Credits: {credits}</span>
          </div>
        </div>

        {/* Billing Status Banners (Success / Pending / Failed / Cancelled) */}
        {billingState === 'success' && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3 text-xs text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Added <strong>{selectedPack.credits}</strong> export credit(s) for ₹{selectedPack.amount}.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBillingState('idle')}
              className="text-[11px] font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {billingState === 'pending' && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs text-amber-200">
            <div className="flex items-center gap-2 font-bold">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Payment Pending Confirmation</span>
            </div>
            <p className="text-slate-300">
              Your payment for {selectedPack.name} is still confirming. Click below to re-check or contact support if debited.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCheckout(selectedPack)}
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 font-semibold flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Check Status
              </button>
              <button
                type="button"
                onClick={() => setShowSupport(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
              >
                Contact Support
              </button>
            </div>
          </div>
        )}

        {(billingState === 'failed' || billingState === 'cancelled') && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2 text-xs text-rose-200">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <span>
                {billingState === 'cancelled'
                  ? 'Checkout Cancelled — No Charge Made'
                  : 'Payment Could Not Complete'}
              </span>
            </div>
            <p className="text-slate-300">
              Your resume draft is safe. You can retry checkout anytime or reach out to VALIXIS Support.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCheckout(selectedPack)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Retry Payment
              </button>
              <button
                type="button"
                onClick={() => setShowSupport(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1"
              >
                <HelpCircle className="w-3 h-3" /> Support
              </button>
            </div>
          </div>
        )}

        {/* Pricing Cards (₹50 per Resume Output) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          <div className="p-4 rounded-xl bg-slate-950 border border-indigo-500/40 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold text-white">1 Resume Output</span>
                <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
                  Pay-Per-Use
                </span>
              </div>
              <p className="text-2xl font-black text-white mb-1">
                ₹{PRICE_PER_RESUME_INR}
                <span className="text-xs font-normal text-slate-400"> / export</span>
              </p>
              <p className="text-xs text-slate-400 mb-4">
                1 vector-crisp ATS PDF export credit. Editing, ATS Radar & Job Match remain 100% free.
              </p>
            </div>
            <button
              type="button"
              disabled={billingState === 'processing'}
              onClick={() =>
                handleCheckout({
                  name: 'Single Resume Output',
                  credits: 1,
                  amount: PRICE_PER_RESUME_INR,
                })
              }
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-bold text-white transition"
            >
              {billingState === 'processing' ? 'Processing...' : `Add 1 Credit (₹${PRICE_PER_RESUME_INR})`}
            </button>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/40 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold text-white">5 Resume Pack</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                  Save ₹50
                </span>
              </div>
              <p className="text-2xl font-black text-white mb-1">
                ₹200
                <span className="text-xs font-normal text-slate-400"> / 5 exports</span>
              </p>
              <p className="text-xs text-slate-400 mb-4">
                Ideal for tailoring multiple role-specific resumes (SWE, PM, Data) across applications.
              </p>
            </div>
            <button
              type="button"
              disabled={billingState === 'processing'}
              onClick={() =>
                handleCheckout({
                  name: '5 Resume Pack',
                  credits: 5,
                  amount: 200,
                })
              }
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white transition"
            >
              {billingState === 'processing' ? 'Processing...' : 'Add 5 Credits (₹200)'}
            </button>
          </div>
        </div>

        {/* Purchase Receipt List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" /> Purchase Receipts ({receipts.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowSupport((p) => !p)}
              className="text-[11px] text-indigo-400 hover:text-indigo-300 transition flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" /> Billing Help
            </button>
          </div>

          {showSupport && (
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-1">
              <p className="font-bold text-white">VALIXIS Billing Support</p>
              <p>
                Need help with a pending or failed payment? Email{' '}
                <a href="mailto:support@valixis.tech" className="text-indigo-400 underline">
                  support@valixis.tech
                </a>{' '}
                with your receipt ID.
              </p>
            </div>
          )}

          {receipts.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400">
              No purchases yet. You start with 2 complimentary export credits.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {receipts.map((r) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">{r.packName}</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(r.createdAt).toLocaleString()} • +{r.creditsAdded} credit(s)
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-emerald-400">₹{r.amountInr}</p>
                    <span className="text-[10px] uppercase text-slate-400">{r.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
