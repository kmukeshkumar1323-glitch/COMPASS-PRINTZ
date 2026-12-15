import { useState, useEffect, useMemo } from 'react';
import {
  BadgePercent,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Ticket,
  Power,
  Calendar
} from 'lucide-react';
import {
  getPromoCodes,
  updatePromoCodes
} from '../firebaseService';

const cloneCodes = (c) => JSON.parse(JSON.stringify(c));

const AdminPromoCodes = () => {
  const [codes, setCodes] = useState([]);
  const [originalCodes, setOriginalCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);

  const [newCode, setNewCode] = useState('');
  const [newDiscount, setNewDiscount] = useState('');
  const [formError, setFormError] = useState(null);

  const dirty = useMemo(
    () => JSON.stringify(codes) !== JSON.stringify(originalCodes),
    [codes, originalCodes]
  );

  const loadCodes = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await getPromoCodes();
      const list = cloneCodes(result.codes || []);
      setCodes(list);
      setOriginalCodes(list);
      if (!result.success && result.error) setLoadError(result.error);
    } catch (e) {
      console.error('[AdminPromoCodes] load error:', e);
      setLoadError(e.message || 'Failed to load promo codes.');
      setCodes([]);
      setOriginalCodes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCodes();
  }, []);

  const handleAddCode = (e) => {
    e.preventDefault();
    setFormError(null);
    setSaveError(null);
    setSaveSuccess(false);

    const code = newCode.trim().toUpperCase();
    if (!code) {
      setFormError('Enter a promo code');
      return;
    }
    if (codes.some((c) => c.code === code)) {
      setFormError(`Promo code "${code}" already exists`);
      return;
    }
    const discount = Number(newDiscount);
    if (!Number.isFinite(discount) || discount <= 0 || discount > 100) {
      setFormError('Discount percentage must be between 1 and 100');
      return;
    }

    setCodes((prev) => [
      ...prev,
      { code, discountPercentage: Math.round(discount * 100) / 100, active: true, createdAt: Date.now() }
    ]);
    setNewCode('');
    setNewDiscount('');
  };

  const handleRemoveCode = (code) => {
    setSaveError(null);
    setSaveSuccess(false);
    setCodes((prev) => prev.filter((c) => c.code !== code));
  };

  const handleToggleActive = (code) => {
    setSaveError(null);
    setSaveSuccess(false);
    setCodes((prev) => prev.map((c) => (c.code === code ? { ...c, active: !c.active } : c)));
  };

  const resetChanges = () => {
    setCodes(cloneCodes(originalCodes));
    setSaveError(null);
    setSaveSuccess(false);
    setFormError(null);
  };

  const handleSave = async () => {
    setSaveError(null);
    setSaveSuccess(false);
    try {
      setSaving(true);
      const res = await updatePromoCodes(codes);
      setOriginalCodes(cloneCodes(res.codes || codes));
      setSaveSuccess(true);
      setLastSavedAt(new Date());
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (e) {
      console.error('[AdminPromoCodes] save error:', e);
      setSaveError(e.message || 'Failed to save promo codes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="flex items-center space-x-3">
          <div className="p-3.5 rounded-2xl bg-secondary/10 text-secondary shadow-sm">
            <BadgePercent className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-primary tracking-tight">Promo Codes</h1>
            <p className="text-sm font-bold text-gray-400 mt-1">
              Create discount codes customers can apply at checkout. Set a code and its discount percentage.
            </p>
          </div>
        </div>
        <div className="flex items-center flex-wrap gap-3">
          <button
            onClick={loadCodes}
            disabled={loading || saving}
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white border border-gray-200 font-black text-sm text-gray-600 hover:text-primary hover:border-secondary transition-all shadow-sm disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          <button
            onClick={handleSave}
            disabled={!dirty || saving || loading}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-secondary text-primary font-black text-sm shadow-lg shadow-secondary/20 hover:shadow-xl hover:shadow-secondary/30 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-stretch">
        {loadError && (
          <div className="flex-1 inline-flex items-start gap-3 px-5 py-4 rounded-2xl bg-red-500/5 border border-red-500/20 text-red-600">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-black text-sm uppercase tracking-widest mb-0.5">Load error</p>
              <p className="text-sm font-bold">{loadError}</p>
            </div>
          </div>
        )}
        {saveError && (
          <div className="flex-1 inline-flex items-start gap-3 px-5 py-4 rounded-2xl bg-red-500/5 border border-red-500/20 text-red-600">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-black text-sm uppercase tracking-widest mb-0.5">Save error</p>
              <p className="text-sm font-bold">{saveError}</p>
            </div>
          </div>
        )}
        {saveSuccess && !saveError && (
          <div className="flex-1 inline-flex items-start gap-3 px-5 py-4 rounded-2xl bg-green-500/5 border border-green-500/20 text-green-600">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-black text-sm uppercase tracking-widest mb-0.5">Saved successfully</p>
              <p className="text-sm font-bold">
                Promo codes are now live.{lastSavedAt && ` (${lastSavedAt.toLocaleTimeString()})`}
              </p>
            </div>
          </div>
        )}
        {dirty && !saveError && !saveSuccess && (
          <div className="flex-1 inline-flex items-start gap-3 px-5 py-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-amber-700">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-black text-sm uppercase tracking-widest mb-0.5">Unsaved changes</p>
              <p className="text-sm font-bold">
                You have changed the promo codes. Click <span className="underline">Save Changes</span> to apply them.
              </p>
            </div>
          </div>
        )}
        {!dirty && !loadError && !saveError && !saveSuccess && lastSavedAt && (
          <div className="flex-1 inline-flex items-start gap-3 px-5 py-4 rounded-2xl bg-gray-50 border border-gray-200 text-gray-600">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-secondary" />
            <div>
              <p className="font-black text-sm uppercase tracking-widest mb-0.5">All saved</p>
              <p className="text-sm font-bold">Codes last saved at {lastSavedAt.toLocaleTimeString()}.</p>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-primary text-secondary">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-black text-primary tracking-tight text-xl">Add Promo Code</h2>
            <p className="text-xs font-bold text-gray-400 mt-0.5">Enter a code and its discount percentage</p>
          </div>
        </div>

        <form onSubmit={handleAddCode} className="flex flex-col md:flex-row gap-4 items-start">
          <div className="w-full md:flex-1">
            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Promo Code</label>
            <div className="relative">
              <Ticket className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="e.g. SAVE20"
                disabled={saving}
                className="w-full pl-11 pr-4 py-3.5 rounded-xl font-black text-primary uppercase tracking-wide border-2 border-gray-200 bg-white focus:border-primary/40 focus:ring-4 focus:ring-primary/10 focus:outline-none transition-all disabled:opacity-70"
              />
            </div>
          </div>
          <div className="w-full md:w-56">
            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Discount %</label>
            <div className="relative">
              <BadgePercent className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              <input
                type="number"
                min="1"
                max="100"
                step="1"
                inputMode="decimal"
                value={newDiscount}
                onChange={(e) => setNewDiscount(e.target.value)}
                placeholder="20"
                disabled={saving}
                className="w-full pl-11 pr-4 py-3.5 rounded-xl font-black text-primary border-2 border-gray-200 bg-white focus:border-primary/40 focus:ring-4 focus:ring-primary/10 focus:outline-none transition-all disabled:opacity-70"
              />
            </div>
          </div>
          <div className="w-full md:w-auto">
            <label className="hidden md:block text-[10px] font-black uppercase tracking-widest text-transparent mb-2">Add</label>
            <button
              type="submit"
              disabled={saving}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-primary text-secondary font-black text-sm shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-all disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              Add Code
            </button>
          </div>
        </form>
        {formError && (
          <p className="mt-3 text-sm font-bold text-red-500 inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            {formError}
          </p>
        )}
      </div>

      <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary text-secondary">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-primary tracking-tight text-xl">Active Codes</h2>
              <p className="text-xs font-bold text-gray-400 mt-0.5">{codes.length} promo code{codes.length === 1 ? '' : 's'} configured</p>
            </div>
          </div>
          {dirty && (
            <button
              onClick={resetChanges}
              disabled={saving}
              className="text-xs font-black uppercase tracking-widest text-gray-400 hover:text-primary px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-all"
            >
              Revert edits
            </button>
          )}
        </div>

        {loading ? (
          <div className="px-8 py-16 text-center">
            <Loader2 className="w-7 h-7 text-secondary animate-spin mx-auto mb-3" />
            <p className="font-black text-sm text-gray-500 uppercase tracking-widest">Loading promo codes…</p>
          </div>
        ) : codes.length === 0 ? (
          <div className="px-8 py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto mb-4">
              <BadgePercent className="w-8 h-8 text-gray-300" />
            </div>
            <p className="font-black text-primary text-lg">No promo codes yet</p>
            <p className="text-sm font-bold text-gray-400 mt-1">Add your first code above to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-gray-50/80">
                  <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Code</th>
                  <th className="px-6 py-4 text-center text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Discount</th>
                  <th className="px-6 py-4 text-center text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Status</th>
                  <th className="px-6 py-4 text-center text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Added</th>
                  <th className="px-8 py-4 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {codes.map((c) => (
                  <tr key={c.code} className="border-t border-gray-100 hover:bg-gray-50/40 transition-colors">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 text-secondary flex items-center justify-center shadow-sm flex-shrink-0">
                          <Ticket className="w-4 h-4" />
                        </div>
                        <span className="font-black text-base text-primary tracking-wide">{c.code}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-secondary/10 text-secondary font-black text-sm">
                        <BadgePercent className="w-3.5 h-3.5" />
                        {Number(c.discountPercentage)}%
                      </span>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(c.code)}
                        disabled={saving}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all disabled:opacity-60 ${
                          c.active
                            ? 'bg-green-500/10 text-green-600 border-green-500/20 hover:bg-green-500/20'
                            : 'bg-gray-100 text-gray-400 border-gray-200 hover:bg-gray-200'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        {c.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-400">
                        <Calendar className="w-3.5 h-3.5" />
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveCode(c.code)}
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/5 text-red-500 border border-red-500/20 font-black text-xs hover:bg-red-500/10 transition-all disabled:opacity-60"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPromoCodes;
