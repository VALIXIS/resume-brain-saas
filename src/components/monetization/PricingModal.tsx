import React, { useState } from 'react';
import {
  addCreditsWithReceipt,
  BillingState,
  createRazorpayOrder,
  getAvailableCredits,
  getPurchaseReceipts,
  loadRazorpayCheckoutScript,
  PRICE_PER_RESUME_INR,
  PurchaseReceipt,
  verifyRazorpayPayment,
} from '../../core/services/creditsService';
import { LegalModal, LegalTab } from '../legal/LegalModal';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  HelpCircle,
  Printer,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreditsUpdated?: (credits: number) => void;
  onFreeWatermarkExport?: () => void;
  emptyCreditPrompt?: boolean;
}

export const PricingModal: React.FC<PricingModalProps> = ({
  isOpen,
  onClose,
  onCreditsUpdated,
  onFreeWatermarkExport,
  emptyCreditPrompt = false,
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
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  if (!isOpen) return null;

  const handleCheckout = async (pack: { name: string; credits: number; amount: number }) => {
    setSelectedPack(pack);
    setBillingState('processing');

    try {
      const order = await createRazorpayOrder(pack.credits);

      if (order.mode === 'razorpay' && order.orderId && order.keyId) {
        const sdkLoaded = await loadRazorpayCheckoutScript();
        const RazorpayCtor = (window as unknown as { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;

        if (sdkLoaded && RazorpayCtor) {
          const rzp = new RazorpayCtor({
            key: order.keyId,
            amount: order.amountPaise,
            currency: order.currency,
            name: 'Resume Brain',
            description: pack.name,
            order_id: order.orderId,
            theme: { color: '#4f46e5' },
            modal: {
              ondismiss: () => setBillingState('cancelled'),
            },
            handler: async (response: {
              razorpay_order_id: string;
              razorpay_payment_id: string;
              razorpay_signature: string;
            }) => {
              try {
                const verify = await verifyRazorpayPayment({
                  ...response,
                  credits: pack.credits,
                });
                if (!verify.verified) {
                  setBillingState('failed');
                  return;
                }
                const res = addCreditsWithReceipt(pack.credits, pack.amount, pack.name, {
                  paymentId: response.razorpay_payment_id,
                  orderId: response.razorpay_order_id,
                });
                setCredits(res.credits);
                setReceipts(getPurchaseReceipts());
                onCreditsUpdated?.(res.credits);
                setBillingState('success');
              } catch {
                setBillingState('pending');
              }
            },
          });
          rzp.open();
          return;
        }
      }

      // Test-mode / offline-safe fallback when Razorpay live/test keys aren't active on backend yet
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setBillingState('failed');
        return;
      }
      const res = addCreditsWithReceipt(pack.credits, pack.amount, pack.name, {
        paymentId: `test_pay_${Date.now()}`,
      });
      setCredits(res.credits);
      setReceipts(getPurchaseReceipts());
      onCreditsUpdated?.(res.credits);
      setBillingState('success');
    } catch {
      setBillingState('failed');
    }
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
              <h2 className="text-lg font-bold text-white">Export Credits & Receipts</h2>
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

        {/* Empty Credit Gate Prompt (Day 24) */}
        {emptyCreditPrompt && credits === 0 && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
            <div>
              <p className="font-bold text-amber-300">0 Export Credits Remaining</p>
              <p className="text-slate-300 mt-0.5">
                Add 1 credit for ₹{PRICE_PER_RESUME_INR} to export a clean, unwatermarked ATS PDF, or preview with a watermark.
              </p>
            </div>
            {onFreeWatermarkExport && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFreeWatermarkExport();
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Free Preview Print</span>
              </button>
            )}
          </div>
        )}

        {/* Billing Status Banners */}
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
              Your payment for {selectedPack.name} is still confirming. Click below to retry or contact support if debited.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCheckout(selectedPack)}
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
                onClick={() => void handleCheckout(selectedPack)}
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
                void handleCheckout({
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
                void handleCheckout({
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
                      {r.paymentId ? ` • ${r.paymentId}` : ''}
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

        {/* Compliance Footer (Day 27) */}
        <div className="mt-5 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Secured by Razorpay UPI, Cards & Netbanking
          </span>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setLegalTab('terms')} className="hover:text-white underline">
              Terms
            </button>
            <button type="button" onClick={() => setLegalTab('refund')} className="hover:text-white underline">
              Refund Policy
            </button>
            <button type="button" onClick={() => setLegalTab('privacy')} className="hover:text-white underline">
              Privacy
            </button>
          </div>
        </div>
      </div>

      <LegalModal
        isOpen={legalTab !== null}
        activeTab={legalTab ?? 'terms'}
        onSelectTab={setLegalTab}
        onClose={() => setLegalTab(null)}
      />
    </div>
  );
};
