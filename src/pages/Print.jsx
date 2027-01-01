import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FileUpload from '../components/FileUpload';
import PriceCalculator from '../components/PriceCalculator';
import { IndianRupee, ShoppingBag, ChevronRight, Settings, Layout, Layers, Hash, FileText, Loader2, MapPin, Phone, Sparkles, BadgePercent, Ticket } from 'lucide-react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { validateOrderInput, calculatePrice, addToCart, getPricingConfig, validatePromoCode, DEFAULT_PRICING, SUPPORTED_PAPER_SIZES, SUPPORTED_SHEET_TYPES, getAvailableSheetTypes } from '../firebaseService';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const Print = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [file, setFile] = useState(null);
  const [paperSize, setPaperSize] = useState('A4');
  const [printType, setPrintType] = useState('Black & White');
  const [sheetType, setSheetType] = useState('Plain');
  const [copies, setCopies] = useState(1);
  const [pages, setPages] = useState(1);
  const [address, setAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [error, setError] = useState('');
  const [detectingPages, setDetectingPages] = useState(false);
  const [autoDetectedPages, setAutoDetectedPages] = useState(null);
  const [pricingConfig, setPricingConfig] = useState(DEFAULT_PRICING);
  const [pricingLoading, setPricingLoading] = useState(true);
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [uploadKey, setUploadKey] = useState(0);

  const detectPageCount = useCallback(async (file) => {
    if (!file) {
      setAutoDetectedPages(null);
      return;
    }

    const fileType = file.type;
    const fileName = file.name.toLowerCase();

    if (fileName.endsWith('.pdf') || fileType === 'application/pdf') {
      setDetectingPages(true);
      setAutoDetectedPages(null);
      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({
          data: arrayBuffer,
          useSystemFonts: true,
          disableFontFace: true
        }).promise;
        const detected = pdf.numPages;
        setPages(detected);
        setAutoDetectedPages(detected);
      } catch (err) {
        console.error("Failed to detect PDF pages:", err);
        setAutoDetectedPages(null);
      } finally {
        setDetectingPages(false);
      }
    } else if (
      fileName.endsWith('.png') ||
      fileName.endsWith('.jpg') ||
      fileName.endsWith('.jpeg') ||
      fileType.startsWith('image/')
    ) {
      setPages(1);
      setAutoDetectedPages(1);
    } else {
      setAutoDetectedPages(null);
    }
  }, []);

  const handleFileSelect = useCallback((newFile) => {
    setFile(newFile);
    detectPageCount(newFile);
  }, [detectPageCount]);

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            if (userData.address) setAddress(userData.address);
            if (userData.phone) setPhoneNumber(userData.phone);
          }
        } catch (err) {
          console.error("Error fetching user data for pre-fill:", err);
        }
      }
    });

    (async () => {
      setPricingLoading(true);
      try {
        const result = await getPricingConfig();
        if (!cancelled) setPricingConfig(result.pricing || DEFAULT_PRICING);
      } catch (err) {
        console.error("Error fetching pricing config:", err);
        if (!cancelled) setPricingConfig(DEFAULT_PRICING);
      } finally {
        if (!cancelled) setPricingLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const availableSheetTypes = useMemo(
    () => getAvailableSheetTypes(paperSize, printType),
    [paperSize, printType]
  );

  useEffect(() => {
    if (!availableSheetTypes.includes(sheetType)) {
      setSheetType(availableSheetTypes[0] || 'Plain');
    }
  }, [availableSheetTypes, sheetType]);

  const totalPrice = calculatePrice(paperSize, printType, pages, copies, pricingConfig, sheetType);
  const discountAmount = appliedPromo
    ? Math.round((totalPrice * appliedPromo.discountPercentage) / 100)
    : 0;
  const payableAmount = Math.max(0, totalPrice - discountAmount);

  const handleApplyPromo = async () => {
    const code = promoInput.trim();
    if (!code) {
      setPromoError('Enter a promo code');
      return;
    }
    setApplyingPromo(true);
    setPromoError('');
    try {
      const result = await validatePromoCode(code);
      if (!result.valid) {
        setAppliedPromo(null);
        setPromoError(result.error || 'Invalid promo code');
        return;
      }
      setAppliedPromo({ code: result.code, discountPercentage: result.discountPercentage });
      setPromoInput(result.code);
    } catch (err) {
      console.error('Error applying promo code:', err);
      setPromoError('Could not verify promo code');
    } finally {
      setApplyingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput('');
    setPromoError('');
  };

  const handleAddToCart = async () => {
    setError('');

    if (!user) {
      setError('Please log in to add items to cart');
      return;
    }

    if (!file) {
      setError('Please upload a file first!');
      return;
    }

    const cartItem = {
      uid: user.uid,
      colorOrBW: printType,
      paperSize,
      sheetType,
      numberOfPages: pages,
      numberOfCopies: copies,
      price: totalPrice,
      file: file,
      fileName: file.name
    };

    setAddingToCart(true);
    try {
      await addToCart(cartItem);
      alert('Item added to cart successfully!');
      setFile(null);
      setAutoDetectedPages(null);
      setPages(1);
      setUploadKey((k) => k + 1);
    } catch (err) {
      console.error("Error adding to cart: ", err);
      setError(err.message || 'Failed to add item to cart. Please try again.');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleOrder = (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      setError('Please log in to place an order');
      return;
    }

    if (!file) {
      setError('Please upload a file first!');
      return;
    }

    if (!address.trim()) {
      setError('Please provide a delivery address');
      return;
    }

    if (!phoneNumber.trim()) {
      setError('Please provide a contact phone number');
      return;
    }

    const orderData = {
      uid: user.uid,
      colorOrBW: printType,
      paperSize,
      sheetType,
      numberOfPages: pages,
      numberOfCopies: copies,
      price: payableAmount,
      file: file,
      fileName: file.name,
      address,
      phone: phoneNumber
    };

    const validation = validateOrderInput(orderData);
    if (!validation.isValid) {
      setError(validation.errors.join(', '));
      return;
    }

    // The order is only created after payment succeeds on the Payment page.
    navigate('/payment', {
      state: {
        isBulkOrder: false,
        amount: payableAmount,
        originalAmount: totalPrice,
        discountAmount,
        promoCode: appliedPromo?.code || null,
        items: [
          {
            fileName: file.name,
            paperSize,
            colorOrBW: printType,
            sheetType,
            numberOfCopies: copies,
            numberOfPages: pages,
            price: payableAmount
          }
        ],
        address,
        phone: phoneNumber,
        pendingOrder: orderData
      }
    });
  };

  return (
    <div className="pt-24 pb-20 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <div className="flex items-center space-x-2 text-sm text-gray-400 mb-10">
          <Link to="/" className="hover:text-primary transition-colors font-bold">Home</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-primary font-black uppercase tracking-widest">Print Service</span>
        </div>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 font-bold text-center">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-10">
            <div className="card p-10 bg-white border border-gray-100 shadow-xl">
              <h2 className="text-3xl font-black text-primary mb-10 flex items-center space-x-4">
                <div className="bg-secondary/10 p-3 rounded-2xl"><Layout className="w-8 h-8 text-secondary" /></div>
                <span>Upload your document</span>
              </h2>
              <FileUpload key={uploadKey} onFileSelect={handleFileSelect} />
              {file && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <p className="text-sm font-bold text-green-600 flex items-center gap-2">
                    ✓ File selected: {file.name}
                  </p>
                  {detectingPages && (
                    <span className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 text-blue-600 rounded-full text-xs font-black uppercase tracking-wider">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Detecting pages...
                    </span>
                  )}
                  {!detectingPages && autoDetectedPages !== null && (
                    <span className="inline-flex items-center gap-2 px-3 py-1 bg-secondary/10 text-secondary rounded-full text-xs font-black uppercase tracking-wider border border-secondary/20">
                      <Sparkles className="w-3 h-3" />
                      Auto-detected {autoDetectedPages} page{autoDetectedPages !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="card p-10 bg-white border border-gray-100 shadow-xl">
              <h2 className="text-3xl font-black text-primary mb-10 flex items-center space-x-4">
                <div className="bg-secondary/10 p-3 rounded-2xl"><Settings className="w-8 h-8 text-secondary" /></div>
                <span>Print Configuration</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                {/* Paper Size */}
                <div className="space-y-5">
                  <label className="text-xs font-black text-gray-500 flex items-center space-x-2 uppercase tracking-[0.2em]">
                    <Layers className="w-4 h-4 text-secondary" />
                    <span>Paper Size</span>
                  </label>
                  <div className="grid grid-cols-3 gap-4">
                    {SUPPORTED_PAPER_SIZES.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setPaperSize(size)}
                        className={`py-4 rounded-2xl border-2 font-black text-lg transition-all duration-300 ${
                          paperSize === size
                            ? 'border-secondary bg-secondary/5 text-primary shadow-lg shadow-secondary/10'
                            : 'border-gray-50 bg-gray-50 text-gray-400 hover:border-gray-200'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Print Type */}
                <div className="space-y-5">
                  <label className="text-xs font-black text-gray-500 flex items-center space-x-2 uppercase tracking-[0.2em]">
                    <Settings className="w-4 h-4 text-secondary" />
                    <span>Print Type</span>
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { id: 'Black & White', label: 'B/W' },
                      { id: 'Color', label: 'Color' },
                    ].map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => setPrintType(type.id)}
                        className={`py-4 rounded-2xl border-2 font-black text-lg transition-all duration-300 ${
                          printType === type.id
                            ? 'border-secondary bg-secondary/5 text-primary shadow-lg shadow-secondary/10'
                            : 'border-gray-50 bg-gray-50 text-gray-400 hover:border-gray-200'
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sheet Type */}
                <div className="space-y-5">
                  <label className="text-xs font-black text-gray-500 flex items-center space-x-2 uppercase tracking-[0.2em]">
                    <Sparkles className="w-4 h-4 text-secondary" />
                    <span>Sheet Type</span>
                  </label>
                  <div className="grid grid-cols-3 gap-4">
                    {SUPPORTED_SHEET_TYPES.map((sheet) => {
                      const available = availableSheetTypes.includes(sheet);
                      return (
                        <button
                          key={sheet}
                          type="button"
                          disabled={!available}
                          title={available ? sheet : `${sheet} is not available in ${paperSize}`}
                          onClick={() => setSheetType(sheet)}
                          className={`py-4 rounded-2xl border-2 font-black text-lg transition-all duration-300 ${
                            sheetType === sheet
                              ? 'border-secondary bg-secondary/5 text-primary shadow-lg shadow-secondary/10'
                              : available
                                ? 'border-gray-50 bg-gray-50 text-gray-400 hover:border-gray-200'
                                : 'border-gray-50 bg-gray-50 text-gray-200 cursor-not-allowed'
                          }`}
                        >
                          {sheet}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Copies */}
                <div className="space-y-5">
                  <label className="text-xs font-black text-gray-500 flex items-center space-x-2 uppercase tracking-[0.2em]">
                    <Hash className="w-4 h-4 text-secondary" />
                    <span>Number of Copies</span>
                  </label>
                  <div className="flex items-center space-x-6">
                    <button
                      onClick={() => setCopies(Math.max(1, copies - 1))}
                      className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center font-black text-2xl hover:bg-primary-light shadow-lg shadow-primary/20 transition-all"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={copies}
                      onChange={(e) => setCopies(parseInt(e.target.value) || 1)}
                      className="w-24 h-14 text-center rounded-2xl border-2 border-gray-100 font-black text-2xl focus:border-secondary focus:outline-none"
                    />
                    <button
                      onClick={() => setCopies(copies + 1)}
                      className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center font-black text-2xl hover:bg-primary-light shadow-lg shadow-primary/20 transition-all"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Pages */}
                <div className="space-y-5">
                  <label className="text-xs font-black text-gray-500 flex items-center justify-between uppercase tracking-[0.2em]">
                    <span className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-secondary" />
                      <span>Total Pages</span>
                    </span>
                    {detectingPages && (
                      <span className="flex items-center gap-1 text-blue-600 font-black">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Detecting
                      </span>
                    )}
                    {!detectingPages && autoDetectedPages !== null && (
                      <span className="flex items-center gap-1 text-secondary font-black">
                        <Sparkles className="w-3 h-3" />
                        Auto
                      </span>
                    )}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={pages}
                    onChange={(e) => {
                      setPages(parseInt(e.target.value) || 1);
                      setAutoDetectedPages(null);
                    }}
                    placeholder="Enter total pages"
                    className={`w-full h-14 px-6 rounded-2xl border-2 font-black text-xl focus:outline-none transition-colors ${
                      autoDetectedPages !== null && !detectingPages
                        ? 'border-secondary bg-secondary/5 text-primary focus:border-secondary'
                        : 'border-gray-100 focus:border-secondary'
                    } ${detectingPages ? 'border-blue-400/50 bg-blue-50 animate-pulse' : ''}`}
                  />
                  {!detectingPages && autoDetectedPages !== null && (
                    <p className="text-[11px] font-bold text-secondary/80">
                      Auto-filled from file. You can still manually adjust if needed.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="card p-10 bg-white border border-gray-100 shadow-xl">
              <h2 className="text-3xl font-black text-primary mb-10 flex items-center space-x-4">
                <div className="bg-secondary/10 p-3 rounded-2xl"><MapPin className="w-8 h-8 text-secondary" /></div>
                <span>Delivery Address</span>
              </h2>

              <div className="space-y-8">
                <div className="space-y-3">
                  <label className="text-xs font-black text-gray-500 flex items-center space-x-2 uppercase tracking-[0.2em]">
                    <Phone className="w-4 h-4 text-secondary" />
                    <span>Contact Phone</span>
                  </label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+91 XXXXX XXXXX"
                    className="w-full h-14 px-6 rounded-2xl border-2 border-gray-100 font-black text-xl focus:border-secondary focus:outline-none"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-black text-gray-500 flex items-center space-x-2 uppercase tracking-[0.2em]">
                    <MapPin className="w-4 h-4 text-secondary" />
                    <span>Complete Address</span>
                  </label>
                  <textarea
                    rows="4"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House No, Street Name, Landmark, City, State, PIN"
                    className="w-full p-6 rounded-2xl border-2 border-gray-100 font-bold text-lg focus:border-secondary focus:outline-none min-h-[150px]"
                  ></textarea>
                </div>
              </div>
            </div>
          </div>

          {/* Price Calculator Sidebar */}
          <div className="lg:col-span-1 space-y-8">
            <div className="sticky top-28">
              <PriceCalculator
                paperSize={paperSize}
                printType={printType}
                sheetType={sheetType}
                copies={copies}
                pages={pages}
                pricingConfig={pricingConfig}
              />

              {/* Promo Code */}
              <div className="card p-6 bg-white border border-gray-100 shadow-sm mt-8">
                <label className="text-xs font-black text-gray-500 flex items-center space-x-2 uppercase tracking-[0.2em] mb-3">
                  <BadgePercent className="w-4 h-4 text-secondary" />
                  <span>Promo Code</span>
                </label>

                {appliedPromo ? (
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-green-50 border-2 border-green-100">
                    <div className="flex items-center gap-3">
                      <Ticket className="w-5 h-5 text-green-600" />
                      <div>
                        <p className="font-black text-green-700 tracking-wide">{appliedPromo.code}</p>
                        <p className="text-xs font-bold text-green-600">{appliedPromo.discountPercentage}% off applied</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemovePromo}
                      className="text-green-600 hover:text-red-500 font-black text-xs uppercase tracking-widest transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => { setPromoInput(e.target.value.toUpperCase()); setPromoError(''); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleApplyPromo(); } }}
                      placeholder="Enter promo code"
                      className="flex-1 h-14 px-6 rounded-2xl border-2 border-gray-100 font-black uppercase tracking-wide focus:border-secondary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      disabled={applyingPromo}
                      className="px-6 h-14 rounded-2xl bg-primary text-secondary font-black text-sm hover:-translate-y-0.5 transition-all disabled:opacity-60 flex items-center gap-2"
                    >
                      {applyingPromo ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Apply'}
                    </button>
                  </div>
                )}

                {promoError && (
                  <p className="mt-3 text-sm font-bold text-red-500">{promoError}</p>
                )}

                {discountAmount > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                    <div className="flex justify-between items-center text-sm font-bold text-gray-400">
                      <span className="uppercase tracking-widest">Subtotal</span>
                      <span className="flex items-center">
                        <IndianRupee className="w-4 h-4" />
                        {totalPrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm font-black text-green-600">
                      <span className="uppercase tracking-widest">Discount ({appliedPromo.discountPercentage}%)</span>
                      <span className="flex items-center gap-1">
                        - <IndianRupee className="w-4 h-4" />
                        {discountAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <span className="font-black text-primary uppercase tracking-widest">Total Payable</span>
                      <span className="text-2xl font-black text-primary flex items-center">
                        <IndianRupee className="w-5 h-5 text-secondary" />
                        {payableAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4 mt-8">
                <button
                  onClick={handleAddToCart}
                  disabled={addingToCart || !user || !file}
                  className={`w-full py-5 text-xl font-black bg-white border-2 border-primary text-primary rounded-2xl flex items-center justify-center space-x-4 transition-all hover:bg-primary hover:text-secondary ${addingToCart || !user || !file ? 'opacity-50 cursor-not-allowed' : 'shadow-lg shadow-primary/5 hover:shadow-primary/20'}`}
                >
                  {addingToCart ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <ShoppingBag className="w-6 h-6" />
                  )}
                  <span>{addingToCart ? 'Adding...' : 'Add to Cart'}</span>
                </button>

                <button
                  onClick={handleOrder}
                  disabled={loading || !user || !file}
                  className={`btn-primary w-full py-6 text-2xl shadow-[0_20px_50px_rgba(255,184,0,0.3)] flex items-center justify-center space-x-4 group ${loading || !user || !file ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {loading ? (
                    <Loader2 className="w-8 h-8 animate-spin" />
                  ) : (
                    <ShoppingBag className="w-8 h-8 transition-transform duration-300 group-hover:scale-110" />
                  )}
                  <span>{loading ? 'Processing...' : 'Direct Order'}</span>
                </button>
              </div>

              {!user && (
                <p className="text-center text-sm font-bold text-red-500 mt-4">
                  Please log in to use our service
                </p>
              )}
              {user && !file && (
                <p className="text-center text-sm font-bold text-amber-500 mt-4">
                  Upload a file to enable ordering
                </p>
              )}
              <p className="text-center text-sm font-bold text-gray-400 mt-6 uppercase tracking-widest">
                100% Satisfaction Guarantee
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Print;
