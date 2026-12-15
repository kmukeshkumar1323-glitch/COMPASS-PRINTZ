import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShoppingBag, 
  Trash2, 
  ChevronRight, 
  MapPin, 
  Phone, 
  Loader2, 
  IndianRupee, 
  FileText, 
  Layers, 
  Settings, 
  Hash,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  BadgePercent,
  Ticket
} from 'lucide-react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { getCart, removeFromCart, validatePromoCode } from '../firebaseService';

const Cart = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState('');
  const [address, setAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchCart(currentUser.uid);
        fetchUserDetails(currentUser.uid);
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchCart = async (uid) => {
    try {
      const result = await getCart(uid);
      setCartItems(result.items);
    } catch (err) {
      console.error("Error fetching cart:", err);
      setError('Failed to load cart items');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserDetails = async (uid) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.address) setAddress(userData.address);
        if (userData.phone) setPhoneNumber(userData.phone);
      }
    } catch (err) {
      console.error("Error fetching user details:", err);
    }
  };

  const handleRemoveItem = async (docId) => {
    if (!user) return;
    try {
      await removeFromCart(user.uid, docId);
      setCartItems(prev => prev.filter(item => item.docId !== docId));
    } catch (err) {
      console.error("Error removing item:", err);
      alert('Failed to remove item');
    }
  };

  const handleCheckout = () => {
    if (!user) return;
    if (cartItems.length === 0) return;
    if (!address.trim() || !phoneNumber.trim()) {
      setError('Please provide delivery address and phone number');
      return;
    }

    setError('');
    const cartSnapshot = cartItems.map(item => ({
      fileName: item.fileName,
      paperSize: item.paperSize,
      colorOrBW: item.colorOrBW,
      sheetType: item.sheetType || 'Plain',
      numberOfCopies: item.numberOfCopies,
      numberOfPages: item.numberOfPages,
      price: item.price
    }));

    // Orders are only created after payment succeeds on the Payment page.
    navigate('/payment', {
      state: {
        isBulkOrder: true,
        amount: payableAmount,
        originalAmount: totalAmount,
        discountAmount,
        promoCode: appliedPromo?.code || null,
        items: cartSnapshot,
        address,
        phone: phoneNumber,
        pendingCart: { address, phone: phoneNumber }
      }
    });
  };

  const totalAmount = cartItems.reduce((sum, item) => sum + (item.price || 0), 0);
  const discountAmount = appliedPromo
    ? Math.round((totalAmount * appliedPromo.discountPercentage) / 100)
    : 0;
  const payableAmount = Math.max(0, totalAmount - discountAmount);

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

  if (loading) {
    return (
      <div className="pt-24 pb-20 bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 text-secondary animate-spin mx-auto" />
          <p className="text-xl font-black text-primary">Loading your cart...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="pt-24 pb-20 bg-gray-50 min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white p-10 rounded-[2.5rem] shadow-xl text-center space-y-6">
          <AlertCircle className="w-16 h-16 text-amber-500 mx-auto" />
          <h2 className="text-3xl font-black text-primary">Login Required</h2>
          <p className="text-gray-500 font-bold">Please log in to view your cart and place orders.</p>
          <Link to="/login" className="btn-primary block py-4 text-lg">Login Now</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <div className="flex items-center space-x-2 text-sm text-gray-400 mb-10">
          <Link to="/" className="hover:text-primary transition-colors font-bold">Home</Link>
          <ChevronRight className="w-4 h-4" />
          <Link to="/print" className="hover:text-primary transition-colors font-bold">Print Service</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-primary font-black uppercase tracking-widest">Your Cart</span>
        </div>

        <div className="flex flex-col lg:flex-row justify-between items-start gap-12">
          {/* Cart Items List */}
          <div className="lg:col-span-2 w-full space-y-8">
            <div className="flex items-center justify-between">
              <h1 className="text-5xl font-black text-primary tracking-tight">
                Shopping <span className="text-secondary underline decoration-4 underline-offset-8">Cart</span>
              </h1>
              <span className="bg-secondary/10 text-secondary px-6 py-2 rounded-2xl font-black text-lg">
                {cartItems.length} {cartItems.length === 1 ? 'Item' : 'Items'}
              </span>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 font-bold flex items-center space-x-3">
                <AlertCircle className="w-5 h-5" />
                <span>{error}</span>
              </div>
            )}

            {cartItems.length === 0 ? (
              <div className="bg-white rounded-[2.5rem] p-20 border border-gray-100 shadow-xl text-center space-y-6">
                <div className="bg-gray-50 w-24 h-24 rounded-3xl flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-12 h-12 text-gray-200" />
                </div>
                <div>
                  <h3 className="text-3xl font-black text-primary mb-2">Your cart is empty</h3>
                  <p className="text-gray-400 font-bold max-w-sm mx-auto">Add some files to your cart and print them all at once!</p>
                </div>
                <Link to="/print" className="btn-primary inline-flex py-4 px-10 text-lg">
                  Browse Print Service
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {cartItems.map((item) => (
                  <div key={item.docId} className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl p-8 group hover:shadow-2xl transition-all duration-500">
                    <div className="flex flex-col md:flex-row justify-between gap-8">
                      <div className="flex-grow space-y-6">
                        <div className="flex items-center justify-between">
                          <h3 className="text-2xl font-black text-primary flex items-center gap-3">
                            <FileText className="w-6 h-6 text-secondary" />
                            {item.fileName}
                          </h3>
                          <button 
                            onClick={() => handleRemoveItem(item.docId)}
                            className="p-3 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                            title="Remove item"
                          >
                            <Trash2 className="w-6 h-6" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
                          <div className="space-y-1">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Paper Size</span>
                            <p className="font-black text-primary flex items-center gap-2">
                              <Layers className="w-4 h-4 text-secondary" /> {item.paperSize}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Type</span>
                            <p className="font-black text-primary flex items-center gap-2">
                              <Settings className="w-4 h-4 text-secondary" /> {item.colorOrBW}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Sheet</span>
                            <p className="font-black text-primary flex items-center gap-2">
                              <Layers className="w-4 h-4 text-secondary" /> {item.sheetType || 'Plain'}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Quantity</span>
                            <p className="font-black text-primary flex items-center gap-2">
                              <Hash className="w-4 h-4 text-secondary" /> {item.numberOfCopies} Copies
                            </p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Pages</span>
                            <p className="font-black text-primary flex items-center gap-2">
                              <FileText className="w-4 h-4 text-secondary" /> {item.numberOfPages} Pages
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col justify-center items-end border-t md:border-t-0 md:border-l border-gray-100 pt-6 md:pt-0 md:pl-8 min-w-[120px]">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Price</span>
                        <div className="text-3xl font-black text-primary flex items-center">
                          <IndianRupee className="w-6 h-6 text-secondary" />
                          {item.price.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Checkout Sidebar */}
          {cartItems.length > 0 && (
            <div className="lg:w-[450px] space-y-8 sticky top-28">
              <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden">
                <div className="bg-primary p-8 text-secondary">
                  <h2 className="text-2xl font-black uppercase tracking-widest flex items-center gap-3">
                    <CheckCircle2 className="w-8 h-8" /> Order Summary
                  </h2>
                </div>
                
                <div className="p-8 space-y-8">
                  {/* Delivery Info */}
                  <div className="space-y-6">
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
                        <span>Delivery Address</span>
                      </label>
                      <textarea
                        rows="3"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Complete delivery address..."
                        className="w-full p-6 rounded-2xl border-2 border-gray-100 font-bold text-lg focus:border-secondary focus:outline-none min-h-[120px]"
                      ></textarea>
                    </div>
                  </div>

                  {/* Promo Code */}
                  <div className="space-y-3">
                    <label className="text-xs font-black text-gray-500 flex items-center space-x-2 uppercase tracking-[0.2em]">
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
                      <p className="text-sm font-bold text-red-500 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        {promoError}
                      </p>
                    )}
                  </div>

                  <div className="border-t-4 border-dashed border-gray-50 pt-8">
                    <div className="space-y-3 mb-6">
                      <div className="flex justify-between items-center text-sm font-bold text-gray-400">
                        <span className="uppercase tracking-widest">Subtotal</span>
                        <span className="flex items-center">
                          <IndianRupee className="w-4 h-4" />
                          {totalAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                      {discountAmount > 0 && (
                        <div className="flex justify-between items-center text-sm font-black text-green-600">
                          <span className="uppercase tracking-widest">Discount ({appliedPromo.discountPercentage}%)</span>
                          <span className="flex items-center gap-1">
                            - <IndianRupee className="w-4 h-4" />
                            {discountAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between items-center mb-6">
                      <span className="text-lg font-black text-gray-400 uppercase tracking-widest">Total Amount</span>
                      <div className="text-4xl font-black text-primary flex items-center">
                        <IndianRupee className="w-8 h-8 text-secondary" />
                        {payableAmount.toLocaleString('en-IN')}
                      </div>
                    </div>

                    <button
                      onClick={handleCheckout}
                      disabled={checkingOut}
                      className="btn-primary w-full py-6 text-2xl shadow-[0_20px_50px_rgba(255,184,0,0.3)] flex items-center justify-center space-x-4 group"
                    >
                      {checkingOut ? (
                        <Loader2 className="w-8 h-8 animate-spin" />
                      ) : (
                        <ArrowRight className="w-8 h-8 transition-transform duration-300 group-hover:translate-x-2" />
                      )}
                      <span>{checkingOut ? 'Processing...' : 'Checkout Now'}</span>
                    </button>
                    
                    <p className="text-center text-sm font-bold text-gray-400 mt-6 uppercase tracking-widest">
                      Single Payment for {cartItems.length} items
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-secondary/5 rounded-3xl p-8 border border-secondary/10">
                <p className="text-primary font-bold text-sm leading-relaxed">
                  Bulk Order Advantage: Upload multiple files with different configurations and checkout in one go. Single delivery for all items!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Cart;
