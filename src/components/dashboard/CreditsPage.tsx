import React, { useState } from 'react';
import {
  addCreditsWithReceipt,
  getAvailableCredits,
  getPurchaseReceipts,
  PRICE_PER_RESUME_INR,
  PurchaseReceipt,
} from '../../core/services/creditsService';
import {
  CheckCircle2,
  CreditCard,
  Info,
  Receipt,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';

interface CreditsPageProps {
  onCreditsUpdated?: (credits: number) => void;
}

export const CreditsPage: React.FC<CreditsPageProps> = ({ onCreditsUpdated }) => {
  const [credits, setCredits] = useState<number>(getAvailableCredits);
  const [receipts, setReceipts] = useState<PurchaseReceipt[]>(getPurchaseReceipts);
  const [notice, setNotice] = useState<string | null>(null);

  const handleApplyCredits = (count: number, amountInr: number, packName: string) => {
    const res = addCreditsWithReceipt(count, amountInr, packName, {
      paymentId: `preview_credit_${Date.now()}`,
    });
    setCredits(res.credits);
    setReceipts(getPurchaseReceipts());
    onCreditsUpdated?.(res.credits);
    setNotice(`Applied ${count} export credit(s) (${packName}). You now have ${res.credits} credits.`);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Hero Advertising Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-indigo-950/70 via-slate-900 to-emerald-950/50 border border-indigo-500/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-xs font-bold text-indigo-300">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Pay-As-You-Export • Zero Monthly Subscriptions</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs font-extrabold text-emerald-300">
            <CreditCard className="w-4 h-4 text-emerald-400" />
            <span>Available Credits: {credits}</span>
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
          Export Credits Built for Real Job Seekers
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
          Most resume builders lock you into expensive ₹1,500/month subscriptions just to download a PDF. With Resume Brain, editing, ATS Radar diagnostics, Job Description matching, Cover Letters, and STAR Interview prep are <strong>100% free</strong>—you only use a credit when exporting a final vector-crisp PDF.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
            <Zap className="w-4 h-4 text-amber-400" />
            <p className="text-xs font-bold text-white">Credits Never Expire</p>
            <p className="text-[11px] text-slate-400">Use them today or six months from now.</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <p className="text-xs font-bold text-white">ATS-Readable Vector PDF</p>
            <p className="text-[11px] text-slate-400">100% selectable text with zero watermarks.</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
            <CheckCircle2 className="w-4 h-4 text-cyan-400" />
            <p className="text-xs font-bold text-white">Unlimited Free Edits</p>
            <p className="text-[11px] text-slate-400">Tweak and re-score as many times as you like.</p>
          </div>
        </div>
      </div>

      {/* Notice */}
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Razorpay Coming Soon Info */}
      <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 flex items-start gap-3 text-xs text-indigo-200">
        <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-white">Preview Credit Application Active</p>
          <p className="text-slate-300 mt-0.5">
            Live Razorpay UPI / Card checkout will be connected in the upcoming billing release. You can apply credit packs below right now to test PDF exports.
          </p>
        </div>
      </div>

      {/* Credit Packs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Starter</span>
            <h2 className="text-lg font-bold text-white">Single Resume Output</h2>
            <p className="text-3xl font-black text-white">
              ₹{PRICE_PER_RESUME_INR} <span className="text-xs font-normal text-slate-400">/ 1 credit</span>
            </p>
            <ul className="space-y-1.5 text-xs text-slate-300 pt-2">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 1 ATS PDF Export</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> All Templates Included</li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => handleApplyCredits(1, PRICE_PER_RESUME_INR, 'Single Resume Output')}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition"
          >
            Apply 1 Credit (₹{PRICE_PER_RESUME_INR})
          </button>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900 border-2 border-emerald-500/50 flex flex-col justify-between space-y-5 shadow-xl shadow-emerald-950/30">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Most Popular</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">Save ₹50</span>
            </div>
            <h2 className="text-lg font-bold text-white">5 Resume Pack</h2>
            <p className="text-3xl font-black text-white">
              ₹200 <span className="text-xs font-normal text-slate-400">/ 5 credits</span>
            </p>
            <ul className="space-y-1.5 text-xs text-slate-300 pt-2">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 5 ATS PDF Exports</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Tailor for 5 Different Roles</li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => handleApplyCredits(5, 200, '5 Resume Pack')}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition"
          >
            Apply 5 Credits (₹200)
          </button>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider text-cyan-400">Job Hunt Pro</span>
              <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[10px] font-bold">Best Value</span>
            </div>
            <h2 className="text-lg font-bold text-white">12 Resume Pack</h2>
            <p className="text-3xl font-black text-white">
              ₹400 <span className="text-xs font-normal text-slate-400">/ 12 credits</span>
            </p>
            <ul className="space-y-1.5 text-xs text-slate-300 pt-2">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 12 ATS PDF Exports</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> ~₹33 per Resume Output</li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => handleApplyCredits(12, 400, '12 Resume Pack')}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-indigo-600 text-xs font-bold text-white transition"
          >
            Apply 12 Credits (₹400)
          </button>
        </div>
      </div>

      {/* Purchase / Credit History */}
      <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Receipt className="w-4 h-4" /> Credit & Receipt History ({receipts.length})
        </h3>
        {receipts.length === 0 ? (
          <p className="text-xs text-slate-400">
            No credit transactions yet. You start with 2 complimentary export credits.
          </p>
        ) : (
          <div className="space-y-2">
            {receipts.map((r) => (
              <div
                key={r.id}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-semibold text-white">{r.packName}</p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(r.createdAt).toLocaleString()} • +{r.creditsAdded} credit(s)
                  </p>
                </div>
                <span className="font-mono font-bold text-emerald-400">₹{r.amountInr}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
