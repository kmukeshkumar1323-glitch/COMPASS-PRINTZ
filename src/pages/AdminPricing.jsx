import { useState, useEffect, useMemo } from 'react';
import {
  IndianRupee,
  Tag,
  Save,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Calculator,
  Sparkles,
  FileText,
  Copy,
  MonitorPlay,
  Layers
} from 'lucide-react';
import {
  DEFAULT_PRICING,
  SUPPORTED_PAPER_SIZES,
  SUPPORTED_PRINT_TYPES,
  SUPPORTED_SHEET_TYPES,
  getPricingConfig,
  updatePricingConfig,
  calculatePrice,
  getPerPageRate,
  getAvailableSheetTypes,
  isSheetTypeAvailable
} from '../firebaseService';

const clonePricing = (p) => JSON.parse(JSON.stringify(p));
const isSamePricing = (a, b) => JSON.stringify({ ...a, updatedAt: undefined }) === JSON.stringify({ ...b, updatedAt: undefined });

const PRINT_TYPE_ORDER = ['Color', 'Black & White'];
const SHEET_GSM = { Plain: '110 GSM', Matte: '290 GSM', Gloss: '280 GSM' };

const AdminPricing = () => {
  const [pricing, setPricing] = useState(clonePricing(DEFAULT_PRICING));
  const [originalPricing, setOriginalPricing] = useState(clonePricing(DEFAULT_PRICING));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);

  const [demoPages, setDemoPages] = useState(10);
  const [demoCopies, setDemoCopies] = useState(2);
  const [demoSize, setDemoSize] = useState('A4');
  const [demoType, setDemoType] = useState('Black & White');
  const [demoSheet, setDemoSheet] = useState('Plain');

  const dirty = useMemo(() => !isSamePricing(pricing, originalPricing), [pricing, originalPricing]);

  const loadPricing = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await getPricingConfig();
      const p = clonePricing(result.pricing || DEFAULT_PRICING);
      setPricing(p);
      setOriginalPricing(p);
    } catch (e) {
      console.error('[AdminPricing] load error:', e);
      setLoadError(e.message || 'Failed to load pricing. Using defaults.');
      const p = clonePricing(DEFAULT_PRICING);
      setPricing(p);
      setOriginalPricing(p);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPricing();
  }, []);

  const handleChange = (size, type, sheet, value) => {
    setSaveError(null);
    setSaveSuccess(false);
    const raw = (value === '' || value === null || value === undefined) ? '' : String(value).replace(/[^0-9.]/g, '');
    setPricing(prev => ({
      ...prev,
      [size]: {
        ...prev[size],
        [type]: {
          ...prev[size]?.[type],
          [sheet]: (raw === '' ? 0 : Number(raw))
        }
      }
    }));
  };

  const resetChanges = () => {
    setPricing(clonePricing(originalPricing));
    setSaveError(null);
    setSaveSuccess(false);
  };

  const resetToDefaults = async () => {
    if (!window.confirm('Reset all paper size, print type & sheet type prices back to the original defaults?')) return;
    const def = clonePricing(DEFAULT_PRICING);
    setPricing(def);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      setSaving(true);
      const res = await updatePricingConfig(def);
      setOriginalPricing(clonePricing(res.pricing || def));
      setSaveSuccess(true);
      setLastSavedAt(new Date());
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (e) {
      setSaveError(e.message || 'Failed to reset to defaults');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    setSaveError(null);
    setSaveSuccess(false);
    try {
      setSaving(true);
      const res = await updatePricingConfig(pricing);
      setOriginalPricing(clonePricing(res.pricing || pricing));
      setSaveSuccess(true);
      setLastSavedAt(new Date());
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (e) {
      console.error('[AdminPricing] save error:', e);
      setSaveError(e.message || 'Failed to save pricing');
    } finally {
      setSaving(false);
    }
  };

  const sampleRows = useMemo(() => {
    return [
      { size: 'A4', type: 'Black & White', sheet: 'Plain', title: 'A4 Report (B&W)', pages: 20, copies: 1 },
      { size: 'A4', type: 'Color', sheet: 'Plain', title: 'A4 Brochure (Color)', pages: 8, copies: 5 },
      { size: 'A3', type: 'Color', sheet: 'Matte', title: 'A3 Poster (Matte)', pages: 1, copies: 10 },
      { size: 'A1', type: 'Color', sheet: 'Gloss', title: 'A1 Gloss Print (Color)', pages: 1, copies: 2 },
      { size: 'A2', type: 'Black & White', sheet: 'Plain', title: 'A2 Blueprint (B&W)', pages: 1, copies: 5 }
    ].map(r => ({
      ...r,
      perPage: getPerPageRate(r.size, r.type, r.sheet, pricing),
      total: calculatePrice(r.size, r.type, r.pages, r.copies, pricing, r.sheet)
    }));
  }, [pricing]);

  const availableDemoSheets = useMemo(() => getAvailableSheetTypes(demoSize, demoType), [demoSize, demoType]);

  useEffect(() => {
    if (!availableDemoSheets.includes(demoSheet) && availableDemoSheets.length > 0) {
      setDemoSheet(availableDemoSheets[0]);
    }
  }, [availableDemoSheets, demoSheet]);

  const demoTotal = useMemo(
    () => calculatePrice(demoSize, demoType, demoPages, demoCopies, pricing, demoSheet),
    [demoSize, demoType, demoSheet, demoPages, demoCopies, pricing]
  );

  const demoPerPage = useMemo(
    () => getPerPageRate(demoSize, demoType, demoSheet, pricing),
    [demoSize, demoType, demoSheet, pricing]
  );

  const renderPriceCell = (size, type, sheet) => {
    const available = isSheetTypeAvailable(size, type, sheet);
    const value = pricing[size]?.[type]?.[sheet];
    const origValue = originalPricing[size]?.[type]?.[sheet];
    const isChanged = available && Number(value ?? 0) !== Number(origValue ?? 0);

    if (!available) {
      return (
        <span
          className="inline-flex items-center justify-center w-full text-gray-200 font-black text-lg select-none"
          title={`${sheet} is not available in ${size} ${type}`}
        >
          —
        </span>
      );
    }

    return (
      <div className="flex flex-col items-center gap-1.5">
        <div className="relative w-full max-w-[120px]">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
            <IndianRupee className={`w-4 h-4 ${isChanged ? 'text-secondary' : 'text-gray-300'} transition-colors`} />
          </span>
          <input
            type="number"
            min="0"
            step="1"
            inputMode="decimal"
            value={(value === 0 || value === null || value === undefined) ? '' : value}
            placeholder="0"
            onChange={(e) => handleChange(size, type, sheet, e.target.value)}
            disabled={saving}
            className={`w-full pl-10 pr-3 py-3 rounded-xl font-black text-lg text-primary text-left border-2 shadow-sm focus:outline-none focus:ring-4 transition-all disabled:opacity-70
              ${isChanged
                ? 'border-secondary bg-secondary/5 focus:border-secondary focus:ring-secondary/20'
                : 'border-gray-200 bg-white focus:border-primary/40 focus:ring-primary/10'
              }`}
          />
        </div>
        {isChanged && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 text-[9px] font-black uppercase tracking-wider">
            <Sparkles className="w-2.5 h-2.5" />
            was {Number(origValue)}
          </span>
        )}
      </div>
    );
  };

  const renderTypeTable = (type) => (
    <div key={type} className="rounded-2xl border border-gray-100 overflow-hidden">
      <div className={`flex items-center gap-3 px-5 py-3.5 border-b ${type === 'Color' ? 'bg-secondary/10 border-secondary/15' : 'bg-primary/5 border-primary/10'}`}>
        <span className={`text-sm font-black uppercase tracking-[0.2em] ${type === 'Color' ? 'text-secondary' : 'text-primary'}`}>
          {type}
        </span>
        <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">· per page (₹)</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse min-w-[620px]">
          <thead>
            <tr className="bg-gray-50/80">
              <th className="w-40 px-5 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Sheet Type</th>
              {SUPPORTED_PAPER_SIZES.map(size => (
                <th key={size} className="px-4 py-4 text-center text-xs font-black text-primary uppercase tracking-[0.15em]">{size}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SUPPORTED_SHEET_TYPES.map(sheet => (
              <tr key={sheet} className="border-t border-gray-100 hover:bg-gray-50/40 transition-colors">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 text-white flex items-center justify-center shadow-sm flex-shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-black text-sm text-primary tracking-tight">{sheet}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{SHEET_GSM[sheet]}</p>
                    </div>
                  </div>
                </td>
                {SUPPORTED_PAPER_SIZES.map(size => (
                  <td key={size} className="px-3 py-4 text-center align-middle">
                    {renderPriceCell(size, type, sheet)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <div className="flex items-center space-x-3 mb-3">
            <div className="p-3.5 rounded-2xl bg-secondary/10 text-secondary shadow-sm">
              <Tag className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-primary tracking-tight">Pricing Configuration</h1>
              <p className="text-sm font-bold text-gray-400 mt-1">
                Set per-page price for each paper size, print type and sheet type. Changes are reflected immediately when customers place new orders.
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center flex-wrap gap-3">
          <button
            onClick={loadPricing}
            disabled={loading || saving}
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white border border-gray-200 font-black text-sm text-gray-600 hover:text-primary hover:border-secondary transition-all shadow-sm disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          <button
            onClick={resetToDefaults}
            disabled={saving || loading}
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white border border-red-200 font-black text-sm text-red-500 hover:bg-red-50 transition-all shadow-sm disabled:opacity-60"
          >
            <RefreshCw className="w-4 h-4" />
            Reset Defaults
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
                New prices are now live for all new orders.{lastSavedAt && ` (${lastSavedAt.toLocaleTimeString()})`}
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
                You have edited prices. Click <span className="underline">Save Changes</span> to apply them.
              </p>
            </div>
          </div>
        )}
        {!dirty && !loadError && !saveError && !saveSuccess && lastSavedAt && (
          <div className="flex-1 inline-flex items-start gap-3 px-5 py-4 rounded-2xl bg-gray-50 border border-gray-200 text-gray-600">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-secondary" />
            <div>
              <p className="font-black text-sm uppercase tracking-widest mb-0.5">All saved</p>
              <p className="text-sm font-bold">Prices last saved at {lastSavedAt.toLocaleTimeString()}.</p>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary text-secondary">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-primary tracking-tight text-xl">Per-Page Prices (₹)</h2>
              <p className="text-xs font-bold text-gray-400 mt-0.5">Enter price per printed page in Indian Rupees</p>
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
            <p className="font-black text-sm text-gray-500 uppercase tracking-widest">Loading pricing…</p>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            {PRINT_TYPE_ORDER.map(renderTypeTable)}
          </div>
        )}

        <div className="px-8 py-4 bg-gray-50/60 border-t border-gray-100">
          <p className="text-[11px] font-bold text-gray-400">
            Blank cells (<span className="text-gray-300 font-black">—</span>) are combinations not offered. Availability is fixed by the printed price chart.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-primary rounded-[2rem] text-white p-8 shadow-2xl shadow-primary/20 relative overflow-hidden">
          <div className="absolute inset-0 bg-navy-gradient opacity-40 pointer-events-none" />
          <div className="relative">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-2xl bg-secondary text-primary shadow-lg shadow-secondary/20">
                <MonitorPlay className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-xl tracking-tight">Live Preview</h3>
                <p className="text-xs font-bold text-gray-300/80 mt-0.5">Simulate how customers see pricing</p>
              </div>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Paper size</p>
                  <select
                    value={demoSize}
                    onChange={(e) => setDemoSize(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 text-white border border-white/10 font-black focus:outline-none focus:border-secondary transition-all"
                  >
                    {SUPPORTED_PAPER_SIZES.map(s => <option key={s} value={s} className="bg-primary text-white">{s}</option>)}
                  </select>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Print type</p>
                  <select
                    value={demoType}
                    onChange={(e) => setDemoType(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 text-white border border-white/10 font-black focus:outline-none focus:border-secondary transition-all"
                  >
                    {SUPPORTED_PRINT_TYPES.map(t => <option key={t} value={t} className="bg-primary text-white">{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Sheet type</p>
                  <select
                    value={demoSheet}
                    onChange={(e) => setDemoSheet(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 text-white border border-white/10 font-black focus:outline-none focus:border-secondary transition-all"
                  >
                    {availableDemoSheets.map(s => <option key={s} value={s} className="bg-primary text-white">{s}</option>)}
                  </select>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Pages / Copies</p>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      value={demoPages}
                      onChange={(e) => setDemoPages(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-3 rounded-xl bg-white/10 text-white border border-white/10 font-black focus:outline-none focus:border-secondary transition-all"
                    />
                    <input
                      type="number"
                      min="1"
                      value={demoCopies}
                      onChange={(e) => setDemoCopies(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-3 rounded-xl bg-white/10 text-white border border-white/10 font-black focus:outline-none focus:border-secondary transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-white/10">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span className="text-gray-300 uppercase tracking-widest text-[11px]">Per page rate</span>
                  <span className="text-white font-black text-lg inline-flex items-center gap-1">
                    <IndianRupee className="w-3.5 h-3.5 text-secondary" />
                    {Number(demoPerPage).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm font-bold">
                  <span className="text-gray-300 uppercase tracking-widest text-[11px]">Pages × Copies</span>
                  <span className="text-white font-black">
                    {Number(demoPages)} × {Number(demoCopies)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-4 mt-3 border-t border-white/10">
                  <span className="text-lg font-black text-gray-300 uppercase tracking-[0.2em]">Total</span>
                  <div className="inline-flex items-center gap-2 text-secondary text-4xl font-black drop-shadow-[0_0_15px_rgba(255,184,0,0.3)]">
                    <IndianRupee className="w-7 h-7" />
                    <span>{demoTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 rounded-xl bg-secondary/10 text-secondary">
              <Copy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-xl text-primary tracking-tight">Sample Order Quotes</h3>
              <p className="text-xs font-bold text-gray-400 mt-0.5">Calculated using the prices above</p>
            </div>
          </div>
          <ul className="space-y-3">
            {sampleRows.map((r, i) => (
              <li key={i} className="flex items-center justify-between p-4 rounded-2xl bg-gray-50/70 hover:bg-gray-50 transition-colors border border-gray-100">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center text-primary shadow-sm flex-shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-black text-sm text-primary truncate">{r.title}</p>
                    <p className="text-[11px] font-bold text-gray-400 mt-0.5">
                      {r.size} · {r.type} · {r.sheet} · {r.pages}pg × {r.copies}cp · @ ₹{Number(r.perPage).toLocaleString('en-IN')}/pg
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1 text-primary font-black text-lg flex-shrink-0 ml-3">
                  <IndianRupee className="w-4 h-4 text-secondary" />
                  <span>{r.total.toLocaleString('en-IN')}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AdminPricing;
