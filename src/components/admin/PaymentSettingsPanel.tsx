import React, { useState, useEffect } from 'react';
import { CreditCard, ShieldCheck, AlertTriangle, Loader2, Trash2, Eye, EyeOff } from 'lucide-react';
import { api } from '../../lib/api';

export const PaymentSettingsPanel: React.FC = () => {
  const [status, setStatus] = useState<{
    isConfigured: boolean;
    publicKeyPreview: string | null;
    updatedAt: string | null;
    updatedBy: string | null;
  } | null>(null);

  const [publicKey, setPublicKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [secretHash, setSecretHash] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const loadStatus = async () => {
    setIsLoading(true);
    try {
      const data = await api.getPaymentSettings();
      setStatus(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load payment settings.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);

    if (!publicKey.trim() || !secretKey.trim()) {
      setError('Both the public key and secret key are required.');
      return;
    }

    setIsSaving(true);
    try {
      await api.savePaymentSettings({
        publicKey: publicKey.trim(),
        secretKey: secretKey.trim(),
        secretHash: secretHash.trim() || undefined
      });
      setPublicKey('');
      setSecretKey('');
      setSecretHash('');
      setSaved(true);
      await loadStatus();
    } catch (err: any) {
      setError(err.message || 'Failed to save payment settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = async () => {
    if (!confirm('Remove the saved Flutterwave keys? Ticket purchases will stop working until new keys are added.')) {
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      await api.clearPaymentSettings();
      await loadStatus();
    } catch (err: any) {
      setError(err.message || 'Failed to clear payment settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl animate-in fade-in-50 duration-300">
      <div>
        <h2 className="text-2xl font-serif font-bold text-[#FAF6F0] flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-[#D4AF37]" />
          Payment Integration
        </h2>
        <p className="text-xs text-[#A89F91]">
          Enter your live Flutterwave keys here once your Flutterwave account is approved. Ticket
          checkout stays disabled until this is configured.
        </p>
      </div>

      {/* Status Banner */}
      <div
        className={`border rounded-sm p-4 flex items-start gap-3 ${
          status?.isConfigured
            ? 'bg-emerald-950/30 border-emerald-500/40'
            : 'bg-amber-950/30 border-amber-500/40'
        }`}
      >
        {status?.isConfigured ? (
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        )}
        <div className="text-xs leading-relaxed">
          {isLoading ? (
            <span className="text-[#C7BCAD]">Checking payment status…</span>
          ) : status?.isConfigured ? (
            <>
              <span className="text-emerald-300 font-semibold block mb-1">
                Payments are live. Public key: {status.publicKeyPreview}
              </span>
              <span className="text-[#A89F91]">
                Last updated {status.updatedAt ? new Date(status.updatedAt).toLocaleString() : ''}
                {status.updatedBy ? ` by ${status.updatedBy}` : ''}.
              </span>
            </>
          ) : (
            <span className="text-amber-300 font-semibold">
              Payments are NOT configured yet. Buyers cannot complete checkout until you add real
              Flutterwave keys below.
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-[#1A040A] border border-[#D4AF37]/35 p-6 sm:p-8 rounded-sm space-y-5">
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
            Flutterwave Public Key
          </label>
          <input
            type="text"
            placeholder="FLWPUBK-xxxxxxxxxxxxxxxxxxxxx-X"
            value={publicKey}
            onChange={(e) => setPublicKey(e.target.value)}
            className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs text-[#FAF6F0] rounded-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
            Flutterwave Secret Key
          </label>
          <div className="relative">
            <input
              type={showSecret ? 'text' : 'password'}
              placeholder="FLWSECK-xxxxxxxxxxxxxxxxxxxxx-X"
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 pr-10 text-xs text-[#FAF6F0] rounded-sm font-mono"
            />
            <button
              type="button"
              onClick={() => setShowSecret(!showSecret)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A89F91] hover:text-[#D4AF37] cursor-pointer"
            >
              {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[10px] text-[#8F8474] mt-1">
            Encrypted before it's stored. Never shown again after saving — only this input, once.
          </p>
        </div>

        <div>
          <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
            Webhook Secret Hash <span className="text-[#8F8474] normal-case">(optional, recommended)</span>
          </label>
          <input
            type="text"
            placeholder="Set this to the same value as your Flutterwave webhook 'secret hash'"
            value={secretHash}
            onChange={(e) => setSecretHash(e.target.value)}
            className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs text-[#FAF6F0] rounded-sm font-mono"
          />
        </div>

        {error && (
          <div className="text-xs text-red-400 bg-red-950/30 border border-red-500/30 rounded-sm p-3">
            {error}
          </div>
        )}

        <div className="pt-4 border-t border-[#D4AF37]/20 flex items-center justify-between gap-3">
          {saved && !error && (
            <span className="text-emerald-400 text-xs font-semibold">
              Payment keys saved. Checkout is now live.
            </span>
          )}

          <div className="ml-auto flex items-center gap-3">
            {status?.isConfigured && (
              <button
                type="button"
                onClick={handleClear}
                disabled={isSaving}
                className="px-4 py-3 border border-red-500/40 text-red-400 hover:bg-red-950/30 text-xs uppercase tracking-widest rounded-sm transition-colors cursor-pointer flex items-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove Keys
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-3 bg-[#D4AF37] hover:bg-[#E5C158] text-[#12090B] font-bold text-xs uppercase tracking-widest rounded-sm transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-60"
            >
              {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isSaving ? 'Saving...' : 'Save & Activate Payments'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
