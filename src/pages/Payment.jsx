import { useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  CreditCard,
  Clock,
  IndianRupee,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ShoppingBag,
  FileText,
  Zap,
  Calendar,
  BadgePercent
} from 'lucide-react';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import {
  createOrder,
  checkoutCart,
  updateOrderPayment,
  updateBulkOrderPayment,
  getUserOrders
} from '../firebaseService';

const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || 'YOUR_RAZORPAY_KEY_ID_HERE';

// EmailJS keys are publishable, so they are safe in the frontend bundle.
// The automatic admin email only runs when all three are configured.
const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || '';
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '';
const ADMIN_EMAIL = 'compassprintz@gmail.com';
const EMAIL_NOTIFICATION_CONFIGURED = !!(EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY);

const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [processingRazorpay, setProcessingRazorpay] = useState(false);
  const [error, setError] = useState('');
  const [orderData, setOrderData] = useState(null);

  const orderId = state.orderId || null;
  const docId = state.docId || null;
  const bulkOrderId = state.bulkOrderId || null;
  const isBulkOrder = state.isBulkOrder || !!bulkOrderId;
  const initialAmount = state.amount || 0;
  const items = state.items || [];
  const address = state.address || '';
  const phone = state.phone || '';
  const pendingOrder = state.pendingOrder || null;
  const pendingCart = state.pendingCart || null;

  // Email the admin a summary of the paid order. Returns true when the email
  // was accepted, false when EmailJS is not configured or sending failed.
  const sendAdminOrderEmail = async (paymentData) => {
    if (!EMAIL_NOTIFICATION_CONFIGURED) return false;

    const orderItems = orderData?.items || items || [];
    const total = orderData?.amount || initialAmount;
    const oid = bulkOrderId || orderId || 'N/A';
    const customerPhone = phone || pendingCart?.phone || orderData?.phone || '';
    const deliveryAddress = address || pendingCart?.address || orderData?.address || '';
    const orderDate = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const escapeHtml = (value) =>
      String(value ?? '').replace(
        /[&<>"']/g,
        (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]
      );
    const cellStyle = 'padding:10px 8px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#374151;';
    const itemsHtml = orderItems.length
      ? orderItems
          .map(
            (item, idx) => `<tr>
  <td style="${cellStyle}text-align:center;">${idx + 1}</td>
  <td style="${cellStyle}">${escapeHtml(item.fileName || 'Document')}</td>
  <td style="${cellStyle}">${escapeHtml(item.paperSize || '-')}</td>
  <td style="${cellStyle}">${escapeHtml(item.colorOrBW || '-')}</td>
  <td style="${cellStyle}">${escapeHtml(item.sheetType || '-')}</td>
  <td style="${cellStyle}text-align:center;">${item.numberOfCopies || 1}</td>
  <td style="${cellStyle}text-align:right;">&#8377;${item.price || 0}</td>
</tr>`
          )
          .join('')
      : '<tr><td colspan="7" style="padding:14px;text-align:center;font-size:13px;color:#6b7280;">No items</td></tr>';

    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          to_email: ADMIN_EMAIL,
          order_id: oid,
          customer_name: user?.displayName || user?.email || 'Customer',
          customer_email: user?.email || '',
          customer_phone: customerPhone || 'N/A',
          amount: Number(total || 0).toLocaleString('en-IN'),
          payment_method: paymentData?.paymentMethod || 'Razorpay',
          payment_status: paymentData?.paymentStatus || 'Paid',
          txn_id: paymentData?.paymentTransactionId || 'N/A',
          delivery_address: deliveryAddress || 'N/A',
          items_count: orderItems.length,
          items_html: itemsHtml,
          order_date: orderDate
        },
        { publicKey: EMAILJS_PUBLIC_KEY }
      );
      return true;
    } catch (err) {
      console.error('Admin order email failed:', err);
      return false;
    }
  };

  // The order is placed only after a successful payment, then the admin is
  // notified automatically by email.
  const finalizeOrder = async (uid, paymentData) => {
    if (pendingOrder) {
      await createOrder({ ...pendingOrder, uid, ...paymentData });
    } else if (pendingCart) {
      await checkoutCart(uid, pendingCart.address, pendingCart.phone, paymentData);
    } else if (isBulkOrder && bulkOrderId) {
      await updateBulkOrderPayment(uid, bulkOrderId, paymentData);
    } else if (docId) {
      await updateOrderPayment(uid, docId, paymentData);
    } else {
      throw new Error('No order information found to place this order');
    }
    await sendAdminOrderEmail(paymentData);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        if (!orderData && initialAmount === 0) {
          await fetchOrderDetails(currentUser.uid);
        } else {
          setOrderData({
            orderId,
            docId,
            bulkOrderId,
            isBulkOrder,
            amount: initialAmount,
            items,
            address,
            phone
          });
        }
      } else {
        navigate('/login');
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchOrderDetails = async (uid) => {
    try {
      const result = await getUserOrders(uid);
      if (bulkOrderId) {
        const bulkItems = result.orders.filter(o => o.bulkOrderId === bulkOrderId);
        if (bulkItems.length > 0) {
          const total = bulkItems.reduce((s, i) => s + (i.price || 0), 0);
          setOrderData({
            orderId: bulkOrderId,
            bulkOrderId,
            docId: bulkItems[0].docId,
            isBulkOrder: true,
            amount: total,
            items: bulkItems,
            address: bulkItems[0].address,
            phone: bulkItems[0].phone
          });
        }
      } else if (docId) {
        const singleOrder = result.orders.find(o => o.docId === docId);
        if (singleOrder) {
          setOrderData({
            orderId: singleOrder.orderId,
            docId,
            isBulkOrder: false,
            amount: singleOrder.price || 0,
            items: [singleOrder],
            address: singleOrder.address,
            phone: singleOrder.phone
          });
        }
      }
    } catch (err) {
      console.error('Error fetching order details:', err);
      setError('Could not load order details');
    }
  };

  const handlePayLater = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const paymentData = {
        paymentStatus: 'Pending',
        paymentMethod: 'PayLater'
      };
      if (isBulkOrder && bulkOrderId) {
        await updateBulkOrderPayment(user.uid, bulkOrderId, paymentData);
      } else if (docId) {
        await updateOrderPayment(user.uid, docId, paymentData);
      }
      alert('Order placed! You can pay later from the Orders page.');
      navigate('/orders');
    } catch (err) {
      console.error('Pay Later error:', err);
      setError(err.message || 'Failed to save payment selection');
    } finally {
      setLoading(false);
    }
  };

  const handlePayNow = async () => {
    if (!user) return;
    setError('');

    if (RAZORPAY_KEY_ID === 'YOUR_RAZORPAY_KEY_ID_HERE') {
      setProcessingRazorpay(true);
      try {
        await new Promise(resolve => setTimeout(resolve, 1500));
        const paymentData = {
          paymentStatus: 'Paid',
          paymentMethod: 'Razorpay',
          paymentTransactionId: `TXN-DEMO-${Date.now()}`
        };
        await finalizeOrder(user.uid, paymentData);
        navigate('/orders');
      } catch (err) {
        console.error('Demo payment error:', err);
        setError(err.message || 'Payment failed');
      } finally {
        setProcessingRazorpay(false);
      }
      return;
    }

    setProcessingRazorpay(true);
    try {
      if (!window.Razorpay) {
        throw new Error('Razorpay SDK not loaded. Please refresh and try again.');
      }

      const totalAmount = orderData?.amount || initialAmount;
      const amountInPaisa = Math.round(totalAmount * 100);

      const options = {
        key: RAZORPAY_KEY_ID,
        amount: amountInPaisa,
        currency: 'INR',
        name: 'COMPASS PRINTZ',
        description: isBulkOrder
          ? `Bulk Print Order${bulkOrderId ? ` - ${bulkOrderId}` : ''}`
          : `Print Order${orderId ? ` - ${orderId}` : ''}`,
        order_id: null,
        handler: async (response) => {
          try {
            const paymentData = {
              paymentStatus: 'Paid',
              paymentMethod: 'Razorpay',
              paymentTransactionId: response.razorpay_payment_id,
              razorpayOrderId: response.razorpay_order_id,
              razorpaySignature: response.razorpay_signature
            };
            await finalizeOrder(user.uid, paymentData);
            navigate('/orders');
          } catch (err) {
            console.error('Payment update error:', err);
            setError('Payment successful but order could not be placed. Please contact support.');
          } finally {
            setProcessingRazorpay(false);
          }
        },
        prefill: {
          name: user.displayName || user.email || 'Customer',
          email: user.email || '',
          contact: phone || ''
        },
        theme: {
          color: '#0a192f'
        },
        modal: {
          ondismiss: () => {
            setProcessingRazorpay(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (response) => {
        setProcessingRazorpay(false);
        setError(response.error?.description || 'Payment failed. Please try again.');
      });
      rzp.open();
    } catch (err) {
      console.error('Razorpay error:', err);
      setError(err.message || 'Failed to start payment');
      setProcessingRazorpay(false);
    }
  };

  const displayAmount = orderData?.amount || initialAmount;
  const displayItems = orderData?.items || items;
  const displayOrderId = bulkOrderId || orderId || 'ORDER';
  const promoCode = state.promoCode || null;
  const discountAmount = Number(state.discountAmount) || 0;

  return (
    <div className="pt-24 pb-20 bg-gray-50 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center space-x-2 text-sm text-gray-400 mb-10">
          <Link to="/" className="hover:text-primary transition-colors font-bold">Home</Link>
          <ChevronLeft className="w-4 h-4 rotate-180" />
          <span className="text-primary font-black uppercase tracking-widest">Payment</span>
        </div>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 font-bold text-center flex items-center justify-center gap-3">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-3 space-y-8">
            <div className="bg-primary rounded-[2.5rem] p-10 text-white shadow-2xl overflow-hidden relative">
              <div className="absolute top-0 right-0 w-72 h-72 bg-secondary/10 rounded-full -translate-y-1/3 translate-x-1/3" />
              <div className="absolute bottom-0 left-0 w-56 h-56 bg-secondary/5 rounded-full translate-y-1/3 -translate-x-1/3" />
              
              <div className="relative z-10 space-y-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="bg-secondary/20 p-4 rounded-2xl">
                      {isBulkOrder ? (
                        <ShoppingBag className="w-8 h-8 text-secondary" />
                      ) : (
                        <FileText className="w-8 h-8 text-secondary" />
                      )}
                    </div>
                    <div>
                      <h1 className="text-3xl font-black tracking-tight">
                        {isBulkOrder ? 'Bulk Order Payment' : 'Order Payment'}
                      </h1>
                      <p className="text-sm font-bold text-white/60 mt-1">
                        {isBulkOrder ? `${displayItems.length} items in cart` : 'Single print order'}
                      </p>
                    </div>
                  </div>
                  <div className="bg-secondary/10 px-5 py-2 rounded-xl border border-secondary/20">
                    <span className="text-xs font-black text-secondary uppercase tracking-widest">
                      {displayOrderId}
                    </span>
                  </div>
                </div>

                <div className="border-t border-white/10 pt-8">
                  <p className="text-xs font-black text-white/40 uppercase tracking-[0.2em] mb-4">Amount Payable</p>
                  <div className="flex items-baseline gap-3">
                    <IndianRupee className="w-10 h-10 text-secondary" />
                    <span className="text-7xl font-black tracking-tight">
                      {displayAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-white/50 mt-3">
                    Including all taxes and delivery charges
                  </p>
                  {promoCode && discountAmount > 0 && (
                    <p className="text-sm font-black text-secondary mt-2 inline-flex items-center gap-2">
                      <BadgePercent className="w-4 h-4" />
                      Promo {promoCode} applied · You save ₹{discountAmount.toLocaleString('en-IN')}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-4">
                  <ShieldCheck className="w-5 h-5 text-secondary" />
                  <span className="text-sm font-bold text-white/60">
                    Secured by Razorpay Payment Gateway
                  </span>
                </div>
              </div>
            </div>

            {displayItems.length > 0 && (
              <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl p-8">
                <h2 className="text-2xl font-black text-primary mb-6 flex items-center gap-3">
                  <div className="bg-secondary/10 p-2 rounded-xl">
                    <FileText className="w-6 h-6 text-secondary" />
                  </div>
                  Order Items
                </h2>
                <div className="space-y-4">
                  {displayItems.map((item, idx) => (
                    <div
                      key={item.docId || idx}
                      className="flex items-center justify-between p-5 bg-gray-50 rounded-2xl border border-gray-100"
                    >
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="bg-primary p-3 rounded-xl flex-shrink-0">
                          <FileText className="w-5 h-5 text-secondary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-black text-primary truncate">
                            {item.fileName || `Document ${idx + 1}`}
                          </p>
                          <p className="text-xs font-bold text-gray-400 mt-1">
                            {item.paperSize} · {item.colorOrBW} · {item.sheetType || 'Plain'} · {item.numberOfCopies} Copies · {item.numberOfPages} Pages
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                        <IndianRupee className="w-4 h-4 text-secondary" />
                        <span className="font-black text-primary text-lg">
                          {(item.price || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="sticky top-28 space-y-6">
              <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden">
                <div className="bg-secondary/10 p-6 border-b border-secondary/10">
                  <h2 className="text-xl font-black text-primary flex items-center gap-3">
                    <CreditCard className="w-6 h-6 text-secondary" />
                    Choose Payment Method
                  </h2>
                </div>

                <div className="p-6 space-y-6">
                  <button
                    onClick={handlePayNow}
                    disabled={loading || processingRazorpay}
                    className={`w-full p-6 rounded-3xl border-2 transition-all duration-300 text-left group ${
                      loading || processingRazorpay
                        ? 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-60'
                        : 'border-primary bg-primary hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-1 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-2xl ${
                          loading || processingRazorpay ? 'bg-gray-200' : 'bg-secondary'
                        }`}>
                          {processingRazorpay ? (
                            <Loader2 className="w-6 h-6 text-primary animate-spin" />
                          ) : (
                            <Zap className="w-6 h-6 text-primary" />
                          )}
                        </div>
                        <div>
                          <h3 className={`text-xl font-black ${
                            loading || processingRazorpay ? 'text-gray-400' : 'text-white'
                          }`}>
                            Pay Now
                          </h3>
                          <p className={`text-sm font-bold mt-1 ${
                            loading || processingRazorpay ? 'text-gray-300' : 'text-white/60'
                          }`}>
                            Instant checkout via Razorpay
                          </p>
                        </div>
                      </div>
                      <CheckCircle2 className={`w-6 h-6 ${
                        loading || processingRazorpay ? 'text-gray-300' : 'text-secondary'
                      }`} />
                    </div>
                    <div className="mt-5 pt-5 border-t border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className={`w-4 h-4 ${
                          loading || processingRazorpay ? 'text-gray-300' : 'text-secondary'
                        }`} />
                        <span className={`text-xs font-black uppercase tracking-widest ${
                          loading || processingRazorpay ? 'text-gray-300' : 'text-white/50'
                        }`}>
                          UPI · Card · Wallet
                        </span>
                      </div>
                      <div className={`flex items-center gap-2 ${
                        loading || processingRazorpay ? 'text-gray-300' : 'text-secondary'
                      }`}>
                        <IndianRupee className="w-4 h-4" />
                        <span className="font-black">
                          {displayAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Pay Later option hidden for now — keeping Pay Now only.
                  <div className="flex items-center gap-4 py-2">
                    <div className="flex-1 h-px bg-gray-100" />
                    <span className="text-xs font-black text-gray-300 uppercase tracking-widest">
                      Or
                    </span>
                    <div className="flex-1 h-px bg-gray-100" />
                  </div>

                  <button
                    onClick={handlePayLater}
                    disabled={loading || processingRazorpay}
                    className={`w-full p-6 rounded-3xl border-2 transition-all duration-300 text-left group ${
                      loading || processingRazorpay
                        ? 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-60'
                        : 'border-gray-100 bg-white hover:border-secondary/40 hover:bg-secondary/5 hover:-translate-y-1 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-2xl ${
                          loading || processingRazorpay ? 'bg-gray-200' : 'bg-gray-100 group-hover:bg-secondary/20 transition-colors'
                        }`}>
                          <Clock className={`w-6 h-6 ${
                            loading || processingRazorpay ? 'text-gray-400' : 'text-gray-400 group-hover:text-secondary transition-colors'
                          }`} />
                        </div>
                        <div>
                          <h3 className={`text-xl font-black ${
                            loading || processingRazorpay ? 'text-gray-400' : 'text-primary'
                          }`}>
                            Pay Later
                          </h3>
                          <p className={`text-sm font-bold mt-1 ${
                            loading || processingRazorpay ? 'text-gray-300' : 'text-gray-400'
                          }`}>
                            Complete payment from Orders page
                          </p>
                        </div>
                      </div>
                      <Calendar className={`w-6 h-6 ${
                        loading || processingRazorpay ? 'text-gray-200' : 'text-gray-200 group-hover:text-secondary transition-colors'
                      }`} />
                    </div>
                    <div className="mt-5 pt-5 border-t border-gray-100 flex items-center justify-between">
                      <span className={`text-xs font-black uppercase tracking-widest ${
                        loading || processingRazorpay ? 'text-gray-300' : 'text-gray-400'
                      }`}>
                        Pay within 7 days
                      </span>
                      <div className={`flex items-center gap-2 ${
                        loading || processingRazorpay ? 'text-gray-300' : 'text-primary'
                      }`}>
                        <IndianRupee className="w-4 h-4" />
                        <span className="font-black">
                          {displayAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </button>
                  */}
                </div>
              </div>

              <Link
                to="/orders"
                className="flex items-center justify-center gap-2 text-sm font-bold text-gray-400 hover:text-primary transition-colors py-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Skip and go to Orders
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payment;
