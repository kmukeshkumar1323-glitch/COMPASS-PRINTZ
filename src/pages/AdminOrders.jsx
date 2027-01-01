import { useState, useEffect, Fragment, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  ShoppingBag, 
  Search, 
  Filter, 
  Download, 
  ChevronRight, 
  MoreVertical,
  ArrowUpDown,
  FileText,
  Clock,
  Package,
  CheckCircle,
  Truck,
  Loader2,
  ExternalLink,
  Eye,
  MapPin,
  Phone,
  Settings,
  IndianRupee,
  FolderDown,
  Layers,
  Hash,
  GripVertical,
  CreditCard,
  XCircle,
  AlertCircle,
  CalendarDays,
  RotateCcw
} from 'lucide-react';
import { storage } from '../firebase';
import { ref, getBlob } from 'firebase/storage';
import { getAllOrders, updateOrderStatus, SUPPORTED_PAPER_SIZES, SUPPORTED_SHEET_TYPES } from '../firebaseService';
import JSZip from 'jszip';

// Local (not UTC) YYYY-MM-DD key so dates line up with the calendar picker
const toDateKey = (date) => {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedRow, setExpandedRow] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [bulkDownloading, setBulkDownloading] = useState(null);
  const [bulkDownloadProgress, setBulkDownloadProgress] = useState(0);
  const [bulkStatusUpdating, setBulkStatusUpdating] = useState(null);
  
  // Filter States
  const [filterPaperSize, setFilterPaperSize] = useState('All');
  const [filterPrintType, setFilterPrintType] = useState('All');
  const [filterSheetType, setFilterSheetType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterPayment, setFilterPayment] = useState('All');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  const hasActiveFilters =
    filterPaperSize !== 'All' || filterPrintType !== 'All' || filterSheetType !== 'All' ||
    filterStatus !== 'All' || filterPayment !== 'All' || !!filterDateFrom || !!filterDateTo;

  const resetFilters = () => {
    setFilterPaperSize('All');
    setFilterPrintType('All');
    setFilterSheetType('All');
    setFilterStatus('All');
    setFilterPayment('All');
    setFilterDateFrom('');
    setFilterDateTo('');
  };
  
  // Delivery Info State
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [deliveryId, setDeliveryId] = useState('');
  const [deliveryProvider, setDeliveryProvider] = useState('');
  const [targetStatus, setTargetStatus] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getAllOrders();
      setOrders(result.orders);
      setFilteredOrders(result.orders);
    } catch (err) {
      console.error("Error fetching orders: ", err);
      setError('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    let result = [...orders];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(order => 
        order.orderId?.toLowerCase().includes(term) ||
        order.fileName?.toLowerCase().includes(term) ||
        order.userName?.toLowerCase().includes(term) ||
        order.userEmail?.toLowerCase().includes(term) ||
        order.bulkOrderId?.toLowerCase().includes(term)
      );
    }

    if (filterPaperSize !== 'All') {
      result = result.filter(order => order.paperSize === filterPaperSize);
    }

    if (filterPrintType !== 'All') {
      result = result.filter(order => order.colorOrBW === filterPrintType);
    }

    if (filterSheetType !== 'All') {
      result = result.filter(order => (order.sheetType || 'Plain') === filterSheetType);
    }

    if (filterStatus !== 'All') {
      result = result.filter(order => order.status === filterStatus);
    }

    if (filterPayment !== 'All') {
      if (filterPayment === 'Paid') {
        result = result.filter(order => order.paymentStatus === 'Paid');
      } else if (filterPayment === 'Unpaid') {
        result = result.filter(order => order.paymentStatus !== 'Paid' || !order.paymentStatus);
      } else if (filterPayment === 'PayLater') {
        result = result.filter(order => order.paymentMethod === 'PayLater');
      }
    }

    if (filterDateFrom || filterDateTo) {
      result = result.filter(order => {
        const key = toDateKey(order.createdAt);
        if (!key) return false;
        if (filterDateFrom && key < filterDateFrom) return false;
        if (filterDateTo && key > filterDateTo) return false;
        return true;
      });
    }

    setFilteredOrders(result);
  }, [orders, searchTerm, filterPaperSize, filterPrintType, filterSheetType, filterStatus, filterPayment, filterDateFrom, filterDateTo]);

  const displayRows = useMemo(() => {
    const seenBulkIds = new Set();
    const rows = [];

    for (const order of filteredOrders) {
      if (order.bulkOrderId) {
        if (seenBulkIds.has(order.bulkOrderId)) continue;
        seenBulkIds.add(order.bulkOrderId);
        const items = filteredOrders.filter(o => o.bulkOrderId === order.bulkOrderId);
        const first = items[0];
        const totalPrice = items.reduce((sum, it) => sum + (it.price || 0), 0);
        const totalPages = items.reduce((sum, it) => sum + (it.numberOfPages || 0) * (it.numberOfCopies || 0), 0);
        const allSameStatus = items.every(it => it.status === first.status);
        const allSamePaymentStatus = items.every(it => (it.paymentStatus || 'Pending') === (first.paymentStatus || 'Pending'));
        const paidItemsCount = items.filter(it => it.paymentStatus === 'Paid').length;
        rows.push({
          rowId: `bulk-${order.bulkOrderId}`,
          rowType: 'bulk',
          bulkOrderId: order.bulkOrderId,
          items,
          displayOrderId: order.bulkOrderId,
          userName: first.userName,
          userEmail: first.userEmail,
          userId: first.userId,
          phone: first.phone,
          address: first.address,
          status: allSameStatus ? first.status : 'Mixed',
          paymentStatus: allSamePaymentStatus ? (first.paymentStatus || 'Pending') : 'Mixed',
          paymentMethod: allSamePaymentStatus ? (first.paymentMethod || null) : 'Mixed',
          paymentTransactionId: allSamePaymentStatus ? (first.paymentTransactionId || null) : null,
          paidItemsCount,
          totalItemsCount: items.length,
          createdAt: first.createdAt,
          totalPrice,
          totalPages,
          deliveryId: first.deliveryId,
          deliveryProvider: first.deliveryProvider
        });
      } else {
        rows.push({
          rowId: `single-${order.docId}`,
          rowType: 'single',
          order,
          displayOrderId: order.orderId,
          userName: order.userName,
          userEmail: order.userEmail,
          userId: order.userId,
          phone: order.phone,
          address: order.address,
          status: order.status,
          paymentStatus: order.paymentStatus || 'Pending',
          paymentMethod: order.paymentMethod || null,
          paymentTransactionId: order.paymentTransactionId || null,
          createdAt: order.createdAt,
          totalPrice: order.price || 0,
          totalPages: (order.numberOfPages || 0) * (order.numberOfCopies || 0),
          deliveryId: order.deliveryId,
          deliveryProvider: order.deliveryProvider
        });
      }
    }

    rows.sort((a, b) => (b.createdAt?.getTime?.() || 0) - (a.createdAt?.getTime?.() || 0));
    return rows;
  }, [filteredOrders]);

  const statusOptions = ['Pending', 'Printing', 'Ready', 'Delivered'];

  const getItemsFromRow = (row) => {
    if (row.rowType === 'bulk') return row.items;
    return [row.order];
  };

  const handleStatusChange = async (row, newStatus) => {
    if (newStatus === 'Ready' || newStatus === 'Delivered') {
      setSelectedRow(row);
      setTargetStatus(newStatus);
      setDeliveryId(row.deliveryId || '');
      setDeliveryProvider(row.deliveryProvider || '');
      setShowDeliveryModal(true);
      return;
    }
    
    await submitStatusChange(row, newStatus);
  };

  const submitStatusChange = async (row, newStatus, deliveryInfo = {}) => {
    let progress = 0;
    switch (newStatus) {
      case 'Pending': progress = 0; break;
      case 'Printing': progress = 50; break;
      case 'Ready': progress = 90; break;
      case 'Delivered': progress = 100; break;
      default: progress = 0;
    }

    const items = getItemsFromRow(row);
    setBulkStatusUpdating(row.rowId);

    try {
      setOrders(prevOrders => 
        prevOrders.map(o => {
          const matches = row.rowType === 'bulk'
            ? o.bulkOrderId === row.bulkOrderId
            : o.docId === row.order.docId;
          if (!matches) return o;
          return { ...o, status: newStatus, progress, ...deliveryInfo };
        })
      );

      const updatePromises = items.map(item =>
        updateOrderStatus(item.userId, item.docId, newStatus, progress, deliveryInfo)
      );
      await Promise.all(updatePromises);
    } catch (err) {
      console.error("Error updating status: ", err);
      alert('Failed to update status');
      await fetchOrders();
    } finally {
      setBulkStatusUpdating(null);
    }
  };

  const formatWhatsAppNumber = (phone) => {
    if (!phone) return '';
    const digits = String(phone).replace(/\D/g, '');
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
    return digits;
  };

  const notifyDeliveryOnWhatsApp = (row, deliveryInfo) => {
    const number = formatWhatsAppNumber(row.phone);
    if (!number) {
      alert('Order marked as Delivered, but no customer phone number is on file — no WhatsApp message could be prepared.');
      return;
    }

    const lines = [
      `Hello ${row.userName || 'Customer'},`,
      '',
      `Good news! Your order (${row.displayOrderId}) has been delivered.`,
      ''
    ];

    if (deliveryInfo.deliveryProvider) lines.push(`Delivery Partner: ${deliveryInfo.deliveryProvider}`);
    if (deliveryInfo.deliveryId) lines.push(`Tracking: ${deliveryInfo.deliveryId}`);

    lines.push('', 'Thank you for choosing COMPASS PRINTZ!', 'GST Number: 33BLNPB2461H1ZD');

    const url = `https://wa.me/${number}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDeliverySubmit = async (e) => {
    e.preventDefault();
    const deliveryInfo = {
      deliveryId,
      deliveryProvider,
      deliveryUpdatedDate: new Date().toISOString()
    };
    
    await submitStatusChange(selectedRow, targetStatus, deliveryInfo);

    if (targetStatus === 'Delivered') {
      notifyDeliveryOnWhatsApp(selectedRow, deliveryInfo);
    }

    setShowDeliveryModal(false);
    setSelectedRow(null);
    setDeliveryId('');
    setDeliveryProvider('');
  };

  const handleDownload = async (order) => {
    const { fileURL, fileName, filePath } = order;
    
    try {
      const fileRef = ref(storage, filePath || fileURL);
      const blob = await getBlob(fileRef);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName || 'document');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Direct download failed:", error);
      const confirmDownload = window.confirm("Direct download blocked by browser security (CORS). Would you like to open it in a new tab to 'Right-click > Save As'?");
      if (confirmDownload) {
        window.open(fileURL, '_blank');
      }
    }
  };

  const handleBulkDownload = async (row) => {
    const items = getItemsFromRow(row);
    if (items.length === 0) {
      alert('No files found for this order.');
      return;
    }

    const bulkKey = row.bulkOrderId || row.order.docId;
    setBulkDownloading(bulkKey);
    setBulkDownloadProgress(0);

    try {
      const zip = new JSZip();
      const isBulk = row.rowType === 'bulk';
      const folderName = isBulk ? `Cart_Order_${row.bulkOrderId}` : `Order_${row.order.orderId}`;
      const folder = items.length > 1 ? zip.folder(folderName) : zip;

      for (let i = 0; i < items.length; i++) {
        const order = items[i];
        const { fileURL, fileName, filePath } = order;

        try {
          const fileRef = ref(storage, filePath || fileURL);
          const blob = await getBlob(fileRef);

          const safeFileName = fileName || `file_${i + 1}`;
          const ext = safeFileName.includes('.') ? '' : '.pdf';
          const finalFileName = items.length > 1
            ? `${String(i + 1).padStart(2, '0')}_${safeFileName}${ext}`
            : `${safeFileName}${ext}`;
          folder.file(finalFileName, blob);

          setBulkDownloadProgress(Math.round(((i + 1) / items.length) * 80));
        } catch (fileErr) {
          console.error(`Failed to add file ${fileName} to zip:`, fileErr);
          folder.file(`FAILED_${i + 1}_${fileName || 'file'}.txt`, 
            `Failed to download: ${fileName || 'file'}\nError: ${fileErr.message}`);
        }
      }

      setBulkDownloadProgress(90);
      const zipBlob = await zip.generateAsync({ type: 'blob' }, (metadata) => {
        setBulkDownloadProgress(Math.round(80 + (metadata.percent * 0.2)));
      });

      const url = window.URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      const finalName = items.length > 1 ? `${folderName}.zip` : (folderName + '.zip');
      link.setAttribute('download', finalName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setBulkDownloadProgress(100);
    } catch (error) {
      console.error("Bulk download failed:", error);
      alert('Failed to create ZIP file. Please try downloading files individually.');
    } finally {
      setTimeout(() => {
        setBulkDownloading(null);
        setBulkDownloadProgress(0);
      }, 1000);
    }
  };

  const getStatusConfig = (status) => {
    switch (status) {
      case 'Pending': return { color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20', icon: Clock };
      case 'Printing': return { color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20', icon: Package };
      case 'Ready': return { color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/20', icon: CheckCircle };
      case 'Delivered': return { color: 'text-green-500', bg: 'bg-green-500/10', border: 'border-green-500/20', icon: Truck };
      case 'Mixed': return { color: 'text-gray-600', bg: 'bg-gray-500/10', border: 'border-gray-500/20', icon: Layers };
      default: return { color: 'text-gray-500', bg: 'bg-gray-500/10', border: 'border-gray-500/20', icon: Clock };
    }
  };

  const getPaymentConfig = (paymentStatus, paymentMethod) => {
    if (paymentStatus === 'Mixed') {
      return {
        color: 'text-amber-600',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/20',
        icon: AlertCircle,
        label: 'Partially Paid',
        description: 'Some items paid'
      };
    }
    if (paymentStatus === 'Paid') {
      return {
        color: 'text-green-600',
        bg: 'bg-green-500/10',
        border: 'border-green-500/20',
        icon: CheckCircle,
        label: 'PAID',
        description: paymentMethod === 'Razorpay' ? 'Paid via Razorpay' : 'Paid'
      };
    }
    if (paymentMethod === 'PayLater') {
      return {
        color: 'text-orange-600',
        bg: 'bg-orange-500/10',
        border: 'border-orange-500/20',
        icon: Clock,
        label: 'PAY LATER',
        description: 'Customer opted Pay Later'
      };
    }
    return {
      color: 'text-red-600',
      bg: 'bg-red-500/10',
      border: 'border-red-500/20',
      icon: XCircle,
      label: 'UNPAID',
      description: 'Payment pending'
    };
  };

  const formatDate = (date) => {
    if (!date) return 'Just now';
    if (date instanceof Date) {
      return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    }
    return 'Just now';
  };

  return (
    <div className="space-y-12">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black text-primary tracking-tight">Order Management</h1>
          <p className="text-lg text-gray-500 font-medium tracking-tight">Manage all printing requests and track their progress in real-time.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <button 
            onClick={fetchOrders}
            className="flex items-center space-x-3 px-6 py-4 bg-white border border-gray-200 rounded-2xl font-black text-gray-600 hover:border-secondary hover:text-primary transition-all shadow-sm"
          >
            <Loader2 className="w-5 h-5" />
            <span>Refresh</span>
          </button>
          
          <div className="relative">
            <select
              value={filterPaperSize}
              onChange={(e) => setFilterPaperSize(e.target.value)}
              className="appearance-none pl-6 pr-12 py-4 bg-white border border-gray-200 rounded-2xl font-black text-gray-600 hover:border-secondary hover:text-primary transition-all shadow-sm focus:outline-none cursor-pointer"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='currentColor'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='3' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 1.5rem center',
                backgroundSize: '1rem'
              }}
            >
              <option value="All">All Sizes</option>
              {SUPPORTED_PAPER_SIZES.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <select
              value={filterPrintType}
              onChange={(e) => setFilterPrintType(e.target.value)}
              className="appearance-none pl-6 pr-12 py-4 bg-white border border-gray-200 rounded-2xl font-black text-gray-600 hover:border-secondary hover:text-primary transition-all shadow-sm focus:outline-none cursor-pointer"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='currentColor'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='3' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 1.5rem center',
                backgroundSize: '1rem'
              }}
            >
              <option value="All">All Types</option>
              <option value="Black & White">B/W</option>
              <option value="Color">Color</option>
            </select>
          </div>

          <div className="relative">
            <select
              value={filterSheetType}
              onChange={(e) => setFilterSheetType(e.target.value)}
              className="appearance-none pl-6 pr-12 py-4 bg-white border border-gray-200 rounded-2xl font-black text-gray-600 hover:border-secondary hover:text-primary transition-all shadow-sm focus:outline-none cursor-pointer"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='currentColor'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='3' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 1.5rem center',
                backgroundSize: '1rem'
              }}
            >
              <option value="All">All Sheets</option>
              {SUPPORTED_SHEET_TYPES.map((sheet) => (
                <option key={sheet} value={sheet}>{sheet}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="appearance-none pl-6 pr-12 py-4 bg-white border border-gray-200 rounded-2xl font-black text-gray-600 hover:border-secondary hover:text-primary transition-all shadow-sm focus:outline-none cursor-pointer"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='currentColor'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='3' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 1.5rem center',
                backgroundSize: '1rem'
              }}
            >
              <option value="All">All Status</option>
              {statusOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <select
              value={filterPayment}
              onChange={(e) => setFilterPayment(e.target.value)}
              className="appearance-none pl-6 pr-12 py-4 bg-white border border-gray-200 rounded-2xl font-black text-gray-600 hover:border-secondary hover:text-primary transition-all shadow-sm focus:outline-none cursor-pointer"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='currentColor'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='3' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 1.5rem center',
                backgroundSize: '1rem'
              }}
            >
              <option value="All">All Payments</option>
              <option value="Paid">✅ Paid</option>
              <option value="Unpaid">❌ Unpaid</option>
              <option value="PayLater">⏰ Pay Later</option>
            </select>
          </div>

          <div className="flex items-center gap-3 px-5 py-3 bg-white border border-gray-200 rounded-2xl shadow-sm hover:border-secondary transition-all">
            <CalendarDays className="w-5 h-5 text-gray-400 shrink-0" />
            <input
              type="date"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
              title="From date"
              className="bg-transparent font-black text-sm text-gray-600 uppercase focus:outline-none cursor-pointer"
            />
            <span className="text-gray-300 font-black">→</span>
            <input
              type="date"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
              title="To date"
              className="bg-transparent font-black text-sm text-gray-600 uppercase focus:outline-none cursor-pointer"
            />
          </div>

          <button
            onClick={resetFilters}
            disabled={!hasActiveFilters}
            title="Reset all filters"
            className="flex items-center space-x-3 px-6 py-4 bg-white border border-gray-200 rounded-2xl font-black text-gray-500 transition-all shadow-sm enabled:hover:border-red-300 enabled:hover:text-red-500 enabled:hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Delivery Info Modal */}
      {showDeliveryModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-primary/40 backdrop-blur-sm" onClick={() => setShowDeliveryModal(false)} />
          <div className="relative bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md p-10 animate-in zoom-in-95 duration-200">
            <h3 className="text-2xl font-black text-primary mb-2">Delivery Details</h3>
            <p className="text-gray-500 font-bold mb-8 uppercase tracking-widest text-xs">Optional tracking information</p>
            
            <form onSubmit={handleDeliverySubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Delivery Provider</label>
                <input 
                  type="text" 
                  value={deliveryProvider}
                  onChange={(e) => setDeliveryProvider(e.target.value)}
                  placeholder="e.g. BlueDart, Delhivery, In-house"
                  className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl font-bold text-primary focus:outline-none focus:border-secondary transition-all"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Tracking ID / Link</label>
                <input 
                  type="text" 
                  value={deliveryId}
                  onChange={(e) => setDeliveryId(e.target.value)}
                  placeholder="Enter tracking ID or tracking link"
                  className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl font-bold text-primary focus:outline-none focus:border-secondary transition-all"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowDeliveryModal(false)}
                  className="flex-1 py-4 bg-gray-50 text-gray-500 font-black rounded-2xl hover:bg-gray-100 transition-all"
                >
                  Skip
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-4 bg-primary text-secondary font-black rounded-2xl hover:bg-primary-light transition-all shadow-lg shadow-primary/10"
                >
                  Save & Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Orders Table Container */}
      <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden relative group">
        <div className="p-8 border-b border-gray-50 bg-white sticky top-0 z-20 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="relative group max-w-md w-full">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-300 group-focus-within:text-secondary transition-colors" />
            <input 
              type="text" 
              placeholder="Search by order ID, file, or customer..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-16 pr-6 py-5 bg-gray-50 border border-transparent rounded-2xl font-bold text-primary focus:outline-none focus:ring-4 focus:ring-secondary/10 focus:border-secondary transition-all shadow-sm"
            />
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-400 font-bold uppercase tracking-widest">
            <span>Showing {displayRows.length} orders{displayRows.length !== filteredOrders.length ? ` (${filteredOrders.length} items)` : ''}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <Loader2 className="w-12 h-12 text-secondary animate-spin" />
              <p className="text-xl font-black text-primary animate-pulse">Loading orders...</p>
            </div>
          ) : error ? (
            <div className="py-20 text-center">
              <p className="text-2xl font-black text-red-500 mb-4">{error}</p>
              <button 
                onClick={fetchOrders} 
                className="btn-primary inline-flex py-4 px-10 text-lg"
              >
                Try Again
              </button>
            </div>
          ) : displayRows.length === 0 ? (
            <div className="py-20 text-center">
              <p className="text-2xl font-black text-gray-300">No orders found</p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="px-4 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">
                    <div className="flex items-center space-x-2 cursor-pointer hover:text-primary transition-colors group/head">
                      <span>Order ID</span>
                      <ArrowUpDown className="w-3 h-3 group-hover/head:scale-110" />
                    </div>
                  </th>
                  <th className="px-4 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">Customer</th>
                  <th className="px-4 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">File Details</th>
                  <th className="px-4 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Specs</th>
                  <th className="px-4 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Status</th>
                  <th className="px-4 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Payment</th>
                  <th className="px-4 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-right">Amount</th>
                  <th className="px-4 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {displayRows.map((row) => {
                  const config = getStatusConfig(row.status);
                  const paymentConfig = getPaymentConfig(row.paymentStatus, row.paymentMethod);
                  const PaymentIcon = paymentConfig.icon;
                  const isExpanded = expandedRow === row.rowId;
                  const isBulk = row.rowType === 'bulk';
                  const items = getItemsFromRow(row);
                  const firstItem = items[0];
                  const bulkKey = row.bulkOrderId || (row.order ? row.order.docId : null);
                  const isBulkDownl = bulkDownloading === bulkKey;
                  const isStatusUpdating = bulkStatusUpdating === row.rowId;

                  return (
                    <Fragment key={row.rowId}>
                      <tr className={`hover:bg-gray-50/50 transition-colors group ${isExpanded ? 'bg-gray-50/50' : ''} ${isBulk ? 'border-l-4 border-l-secondary' : ''}`}>
                        <td className="px-4 py-6">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="text-sm font-black text-primary">{row.displayOrderId}</span>
                              {isBulk && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-secondary/10 text-secondary rounded-lg border border-secondary/20" title={`Cart bundle with ${items.length} files`}>
                                  <Layers className="w-3 h-3" />
                                  <span className="text-[9px] font-black uppercase tracking-wider">Cart Bundle • {items.length}</span>
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{formatDate(row.createdAt)}</span>
                            {isBulk && (
                              <span className="text-[9px] font-bold text-gray-400 mt-1">
                                Sub-orders: {items.map(i => i.orderId).join(', ')}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-6">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-xl bg-primary text-secondary flex items-center justify-center font-black text-sm shadow-lg shadow-primary/10">
                              {row.userName?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-sm font-bold text-gray-700 truncate max-w-[140px]" title={row.userName || 'Unknown'}>{row.userName || 'Unknown'}</span>
                              <Link 
                                to={`/admin/customers?search=${row.userEmail}`}
                                className="text-[10px] font-black text-secondary hover:text-secondary-dark uppercase tracking-widest flex items-center space-x-1"
                              >
                                <span>View Customer</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </Link>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-6 max-w-[180px]">
                          <div className="flex items-start space-x-3">
                            <div className="bg-gray-50 p-2 rounded-lg border border-gray-100 flex-shrink-0 mt-0.5">
                              {isBulk ? (
                                <Layers className="w-5 h-5 text-secondary" />
                              ) : (
                                <FileText className="w-5 h-5 text-gray-400" />
                              )}
                            </div>
                            <div className="flex flex-col min-w-0 flex-grow">
                              {isBulk ? (
                                <>
                                  <span className="text-sm font-black text-primary mb-1">{items.length} files in cart</span>
                                  <div className="flex flex-col gap-1 mb-2">
                                    {items.slice(0, 2).map((it, idx) => (
                                      <span key={idx} className="text-[11px] font-bold text-gray-500 truncate flex items-center gap-1">
                                        <span className="w-3 h-3 rounded-full bg-gray-100 flex items-center justify-center text-[8px] text-gray-500 flex-shrink-0">{idx + 1}</span>
                                        <span className="truncate">{it.fileName}</span>
                                      </span>
                                    ))}
                                    {items.length > 2 && (
                                      <span className="text-[11px] font-bold text-gray-400 flex items-center gap-1">
                                        <span className="w-3 h-3 rounded-full bg-gray-100 flex items-center justify-center text-[8px] text-gray-500 flex-shrink-0">+</span>
                                        +{items.length - 2} more file{items.length - 2 !== 1 ? 's' : ''} — see details
                                      </span>
                                    )}
                                  </div>
                                </>
                              ) : (
                                <>
                                  <span className="text-sm font-bold text-primary truncate block mb-1" title={firstItem.fileName}>
                                    {firstItem.fileName || 'Document'}
                                  </span>
                                  <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <a 
                                      href={firstItem.fileURL} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-secondary transition-colors flex items-center space-x-1"
                                    >
                                      <Eye className="w-3 h-3" />
                                      <span>View</span>
                                    </a>
                                    <div className="w-1 h-1 rounded-full bg-gray-200" />
                                    <button 
                                      onClick={() => handleDownload(firstItem)}
                                      className="flex items-center space-x-1 text-[10px] font-black text-secondary uppercase tracking-widest hover:text-secondary-dark transition-colors"
                                    >
                                      <Download className="w-3 h-3" />
                                      <span>Download</span>
                                    </button>
                                  </div>
                                </>
                              )}
                              <button
                                onClick={() => handleBulkDownload(row)}
                                disabled={isBulkDownl}
                                className={`flex items-center justify-center gap-1.5 w-full px-2 py-2 rounded-xl font-black text-[10px] uppercase tracking-wide leading-tight text-center transition-all disabled:opacity-70 disabled:cursor-not-allowed ${
                                  isBulk
                                    ? 'bg-secondary/10 text-secondary border border-secondary/20 hover:bg-secondary hover:text-primary'
                                    : 'bg-gray-50 text-gray-500 border border-gray-100 hover:bg-gray-100'
                                }`}
                              >
                                {isBulkDownl ? (
                                  <>
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                    <span>Zipping {bulkDownloadProgress}%</span>
                                  </>
                                ) : (
                                  <>
                                    <FolderDown className="w-3 h-3" />
                                    <span>{isBulk ? `Download All (${items.length}) as ZIP` : 'Download as ZIP'}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-6">
                          <div className="flex flex-col items-center gap-1">
                            {isBulk ? (
                              <>
                                <span className="px-3 py-1 bg-secondary/5 text-[10px] font-black text-secondary uppercase tracking-widest rounded-lg border border-secondary/20">
                                  Bundle • {items.length} files
                                </span>
                                <span className="text-[10px] font-bold text-gray-400 text-center">
                                  {row.totalPages} total print units
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="px-2 py-1 bg-gray-50 text-[10px] font-black text-gray-500 uppercase tracking-wider rounded-lg border border-gray-100 whitespace-nowrap">
                                  {firstItem.paperSize}
                                </span>
                                <span className="px-2 py-1 bg-gray-50 text-[9px] font-black text-gray-500 uppercase tracking-wider rounded-lg border border-gray-100 whitespace-nowrap">
                                  {firstItem.colorOrBW}
                                </span>
                                <span className="px-2 py-1 bg-gray-50 text-[9px] font-black text-gray-500 uppercase tracking-wider rounded-lg border border-gray-100 whitespace-nowrap">
                                  {firstItem.sheetType || 'Plain'}
                                </span>
                                <span className="text-[9px] font-bold text-gray-400 whitespace-nowrap">{firstItem.numberOfCopies} Copies • {firstItem.numberOfPages} Pages</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-6">
                          <div className="flex justify-center">
                            <select 
                              value={row.status === 'Mixed' ? '' : row.status}
                              onChange={(e) => handleStatusChange(row, e.target.value)}
                              disabled={isStatusUpdating}
                              className={`appearance-none px-4 py-2 pr-8 rounded-xl text-[10px] font-black uppercase tracking-widest border shadow-sm cursor-pointer focus:outline-none focus:ring-4 focus:ring-black/5 transition-all disabled:opacity-60 ${config.bg} ${config.color} ${config.border}`}
                              style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='currentColor'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='3' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                                backgroundRepeat: 'no-repeat',
                                backgroundPosition: 'right 0.75rem center',
                                backgroundSize: '0.75rem'
                              }}
                            >
                              {row.status === 'Mixed' && <option value="" disabled className="font-bold bg-white text-gray-500">Mixed — click to set all</option>}
                              {statusOptions.map(opt => (
                                <option key={opt} value={opt} className="font-bold text-primary bg-white">{opt}{isBulk ? ' (all items)' : ''}</option>
                              ))}
                            </select>
                          </div>
                          {isStatusUpdating && (
                            <div className="flex items-center justify-center gap-1 mt-2 text-[10px] font-black text-blue-500 uppercase tracking-wider">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              Updating...
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-6">
                          <div className="flex justify-center">
                            <div className={`inline-flex flex-col items-center gap-1.5 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border shadow-sm ${paymentConfig.bg} ${paymentConfig.color} ${paymentConfig.border}`}>
                              <div className="flex items-center gap-1.5">
                                <PaymentIcon className="w-4 h-4" />
                                <span>{paymentConfig.label}</span>
                              </div>
                              {row.paymentStatus === 'Mixed' && (
                                <div className="flex items-center gap-1 mt-0.5 pt-1 border-t border-current/10 text-[9px] font-bold opacity-80">
                                  <span>{row.paidItemsCount}/{row.totalItemsCount} paid</span>
                                </div>
                              )}
                              {row.paymentStatus === 'Paid' && row.paymentMethod === 'Razorpay' && (
                                <div className="flex items-center gap-1 mt-0.5 pt-1 border-t border-current/10 text-[9px] font-bold opacity-70">
                                  <CreditCard className="w-3 h-3" />
                                  <span>Online</span>
                                </div>
                              )}
                              {row.paymentMethod === 'PayLater' && (
                                <div className="flex items-center gap-1 mt-0.5 pt-1 border-t border-current/10 text-[9px] font-bold opacity-70">
                                  <Clock className="w-3 h-3" />
                                  <span>Outstanding</span>
                                </div>
                              )}
                              {!row.paymentStatus || (row.paymentStatus !== 'Paid' && row.paymentStatus !== 'Mixed' && row.paymentMethod !== 'PayLater') ? (
                                <div className="flex items-center gap-1 mt-0.5 pt-1 border-t border-current/10 text-[9px] font-bold opacity-70">
                                  <AlertCircle className="w-3 h-3" />
                                  <span>Awaiting</span>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-6 text-right">
                          <span className="text-lg font-black text-primary">₹{row.totalPrice?.toLocaleString('en-IN') || 0}</span>
                          {isBulk && (
                            <div className="text-[10px] font-bold text-gray-400 mt-1">
                              {items.length} item{items.length !== 1 ? 's' : ''}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-6 text-right">
                          <button 
                            onClick={() => setExpandedRow(isExpanded ? null : row.rowId)}
                            className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${
                              isExpanded 
                                ? 'bg-primary text-secondary shadow-lg shadow-primary/20' 
                                : 'bg-white border border-gray-100 text-gray-400 hover:text-primary hover:border-primary hover:shadow-md'
                            }`}
                          >
                            <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
                            <ChevronRight className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-90' : ''}`} />
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan="8" className="px-6 py-8 bg-gray-50/50 border-t border-gray-100">
                            <div className="space-y-10 animate-in fade-in slide-in-from-top-4 duration-300">
                              {/* Customer Info + Summary Top Row */}
                              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-10">
                                {/* Customer & Address */}
                                <div className="space-y-4">
                                  <div className="flex items-center space-x-3 text-primary">
                                    <MapPin className="w-5 h-5 text-secondary" />
                                    <h4 className="font-black uppercase tracking-widest text-[10px]">Delivery Information</h4>
                                  </div>
                                  <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm space-y-4">
                                    <div className="space-y-1">
                                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Customer Email</p>
                                      <p className="text-sm font-bold text-primary">{row.userEmail}</p>
                                    </div>
                                    <div className="space-y-1 pt-4 border-t border-gray-50">
                                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Phone Number</p>
                                      <p className="text-sm font-black text-primary">{row.phone || 'Not provided'}</p>
                                    </div>
                                    <div className="space-y-1 pt-4 border-t border-gray-50">
                                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Delivery Address</p>
                                      <p className="text-sm font-bold text-primary leading-relaxed">{row.address || 'Not provided'}</p>
                                    </div>
                                  </div>
                                </div>

                                {/* Bundle / Order Summary */}
                                <div className="space-y-4">
                                  <div className="flex items-center space-x-3 text-primary">
                                    <Settings className="w-5 h-5 text-secondary" />
                                    <h4 className="font-black uppercase tracking-widest text-[10px]">
                                      {isBulk ? 'Cart Bundle Summary' : 'Order Specifications'}
                                    </h4>
                                  </div>
                                  <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm space-y-4">
                                    {isBulk ? (
                                      <>
                                        <div className="grid grid-cols-2 gap-4">
                                          <div className="space-y-1">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Bundle ID</p>
                                            <p className="text-sm font-black text-primary break-all">{row.bulkOrderId}</p>
                                          </div>
                                          <div className="space-y-1">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Files</p>
                                            <p className="text-sm font-black text-primary">{items.length}</p>
                                          </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-50">
                                          <div className="space-y-1">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Units</p>
                                            <p className="text-sm font-black text-primary">{row.totalPages}</p>
                                          </div>
                                          <div className="space-y-1">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Order Status</p>
                                            <p className={`text-sm font-black ${config.color}`}>{row.status}</p>
                                          </div>
                                        </div>
                                        <div className="pt-4 border-t border-gray-50">
                                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Bundle Total</p>
                                          <div className="flex items-center text-xl font-black text-secondary">
                                            <IndianRupee className="w-4 h-4 mr-1" />
                                            <span>{row.totalPrice?.toLocaleString('en-IN')}</span>
                                          </div>
                                        </div>
                                      </>
                                    ) : (
                                      <>
                                        <div className="grid grid-cols-2 gap-4">
                                          <div className="space-y-1">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Paper Size</p>
                                            <p className="text-sm font-black text-primary">{firstItem.paperSize}</p>
                                          </div>
                                          <div className="space-y-1">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Print Type</p>
                                            <p className="text-sm font-black text-primary">{firstItem.colorOrBW}</p>
                                          </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-50">
                                          <div className="space-y-1">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Pages</p>
                                            <p className="text-sm font-black text-primary">{firstItem.numberOfPages}</p>
                                          </div>
                                          <div className="space-y-1">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Copies</p>
                                            <p className="text-sm font-black text-primary">{firstItem.numberOfCopies}</p>
                                          </div>
                                        </div>
                                        <div className="pt-4 border-t border-gray-50">
                                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Amount</p>
                                          <div className="flex items-center text-xl font-black text-secondary">
                                            <IndianRupee className="w-4 h-4 mr-1" />
                                            <span>{row.totalPrice?.toLocaleString('en-IN')}</span>
                                          </div>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </div>

                                {/* Payment Summary */}
                                <div className="space-y-4">
                                  <div className="flex items-center space-x-3 text-primary">
                                    <CreditCard className="w-5 h-5 text-secondary" />
                                    <h4 className="font-black uppercase tracking-widest text-[10px]">Payment Summary</h4>
                                  </div>
                                  <div className={`p-6 rounded-[2rem] border shadow-sm space-y-4 ${
                                    row.paymentStatus === 'Paid'
                                      ? 'bg-green-600/5 border-green-500/20'
                                      : row.paymentMethod === 'PayLater'
                                      ? 'bg-orange-500/5 border-orange-500/20'
                                      : row.paymentStatus === 'Mixed'
                                      ? 'bg-amber-500/5 border-amber-500/20'
                                      : 'bg-red-500/5 border-red-500/20'
                                  }`}>
                                    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border shadow-sm ${paymentConfig.bg} ${paymentConfig.color} ${paymentConfig.border}`}>
                                      <PaymentIcon className="w-3.5 h-3.5" />
                                      <span>{paymentConfig.label}</span>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Payment Method</p>
                                      <p className={`text-sm font-black ${paymentConfig.color}`}>
                                        {row.paymentMethod === 'Razorpay' ? 'Razorpay (Online)' :
                                         row.paymentMethod === 'PayLater' ? 'Pay Later — Outstanding' :
                                         row.paymentMethod === 'Mixed' ? 'Mixed methods' :
                                         'Not selected'}
                                      </p>
                                    </div>
                                    {row.paymentTransactionId && row.paymentStatus === 'Paid' && (
                                      <div className="space-y-1 pt-3 border-t border-gray-100">
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Transaction ID</p>
                                        <p className="text-[11px] font-black text-gray-600 font-mono break-all">{row.paymentTransactionId}</p>
                                      </div>
                                    )}
                                    {row.paymentStatus === 'Mixed' && (
                                      <div className="space-y-1 pt-3 border-t border-gray-100">
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Paid Items</p>
                                        <p className="text-sm font-black text-amber-600">
                                          {row.paidItemsCount} of {row.totalItemsCount} paid
                                        </p>
                                        <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                          <div 
                                            className="h-full bg-amber-500 transition-all"
                                            style={{ width: `${(row.paidItemsCount / row.totalItemsCount) * 100}%` }}
                                          />
                                        </div>
                                      </div>
                                    )}
                                    <div className="pt-3 border-t border-gray-100">
                                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Payable Amount</p>
                                      <div className="flex items-center text-xl font-black text-primary">
                                        <IndianRupee className="w-4 h-4 mr-1 text-secondary" />
                                        <span>{row.totalPrice?.toLocaleString('en-IN')}</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Actions Panel */}
                                <div className="space-y-4">
                                  <div className="flex items-center space-x-3 text-primary">
                                    <Package className="w-5 h-5 text-secondary" />
                                    <h4 className="font-black uppercase tracking-widest text-[10px]">Quick Actions</h4>
                                  </div>
                                  <div className="bg-primary p-6 rounded-[2rem] text-white shadow-lg shadow-primary/20 space-y-4">
                                    <div className="flex justify-between items-center">
                                      <span className="text-[10px] font-black opacity-60 uppercase tracking-widest">Order ID</span>
                                      <span className="text-xs font-bold truncate max-w-[150px]">{row.displayOrderId}</span>
                                    </div>
                                    {isBulk && (
                                      <div className="flex justify-between items-center pt-4 border-t border-white/10">
                                        <span className="text-[10px] font-black opacity-60 uppercase tracking-widest">Files in Cart</span>
                                        <span className="text-xs font-bold text-secondary">{items.length} files</span>
                                      </div>
                                    )}
                                    <div className="flex justify-between items-center pt-4 border-t border-white/10">
                                      <span className="text-[10px] font-black opacity-60 uppercase tracking-widest">Total Units</span>
                                      <span className="text-xs font-bold">{row.totalPages} print units</span>
                                    </div>
                                    <div className="pt-4 border-t border-white/10 space-y-3">
                                      <button
                                        onClick={() => handleBulkDownload(row)}
                                        disabled={isBulkDownl}
                                        className="w-full py-3 bg-secondary text-primary font-black rounded-xl hover:bg-secondary-dark transition-all flex items-center justify-center space-x-2 disabled:opacity-60"
                                      >
                                        {isBulkDownl ? (
                                          <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Zipping {bulkDownloadProgress}%</span>
                                          </>
                                        ) : (
                                          <>
                                            <FolderDown className="w-4 h-4" />
                                            <span>Download {isBulk ? `All (${items.length}) ` : ''}as ZIP</span>
                                          </>
                                        )}
                                      </button>
                                      {!isBulk && (
                                        <button 
                                          onClick={() => handleDownload(firstItem)}
                                          className="w-full py-3 bg-white/10 border border-white/20 text-white font-black rounded-xl hover:bg-white/20 transition-all flex items-center justify-center space-x-2"
                                        >
                                          <Download className="w-4 h-4" />
                                          <span>Download for Print</span>
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Detailed Items List */}
                              <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3 text-primary">
                                    <Layers className="w-5 h-5 text-secondary" />
                                    <h4 className="font-black uppercase tracking-widest text-[10px]">
                                      {isBulk ? `Bundle Files — ${items.length} item${items.length !== 1 ? 's' : ''}` : 'File Details'}
                                    </h4>
                                  </div>
                                </div>

                                <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                      <thead className="bg-gray-50/70">
                                        <tr>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap w-12">#</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">Sub Order ID</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">File Name</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Paper / Type</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Pages × Copies</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Units</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Status</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Payment</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-right">Amount</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-right">Actions</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-gray-50">
                                        {items.map((item, idx) => {
                                          const itemConfig = getStatusConfig(item.status);
                                          const itemPaymentConfig = getPaymentConfig(item.paymentStatus || 'Pending', item.paymentMethod);
                                          const ItemPaymentIcon = itemPaymentConfig.icon;
                                          const units = (item.numberOfPages || 0) * (item.numberOfCopies || 0);
                                          return (
                                            <tr key={item.docId} className="hover:bg-gray-50/40 transition-colors">
                                              <td className="px-6 py-5">
                                                <div className="w-7 h-7 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center text-[11px] font-black text-gray-500">
                                                  {idx + 1}
                                                </div>
                                              </td>
                                              <td className="px-6 py-5">
                                                <span className="text-xs font-black text-primary">{item.orderId}</span>
                                              </td>
                                              <td className="px-6 py-5">
                                                <div className="flex items-center space-x-3 min-w-0">
                                                  <div className="bg-gray-50 p-1.5 rounded-md border border-gray-100 flex-shrink-0">
                                                    <FileText className="w-4 h-4 text-gray-400" />
                                                  </div>
                                                  <div className="min-w-0">
                                                    <p className="text-xs font-bold text-primary truncate max-w-[200px]" title={item.fileName}>
                                                      {item.fileName || 'Document'}
                                                    </p>
                                                  </div>
                                                </div>
                                              </td>
                                              <td className="px-6 py-5 text-center">
                                                <span className="inline-block px-2.5 py-1 bg-gray-50 text-[10px] font-black text-gray-600 uppercase tracking-wider rounded-md border border-gray-100 whitespace-nowrap">
                                                  {item.paperSize} • {item.colorOrBW} • {item.sheetType || 'Plain'}
                                                </span>
                                              </td>
                                              <td className="px-6 py-5 text-center">
                                                <span className="text-xs font-bold text-gray-600">
                                                  <span className="text-primary font-black">{item.numberOfPages}</span>
                                                  <span className="text-gray-300 mx-1">×</span>
                                                  <span className="text-primary font-black">{item.numberOfCopies}</span>
                                                </span>
                                              </td>
                                              <td className="px-6 py-5 text-center">
                                                <Hash className="w-3 h-3 text-gray-300 inline mr-1 -translate-y-0.5" />
                                                <span className="text-xs font-black text-secondary">{units}</span>
                                              </td>
                                              <td className="px-6 py-5 text-center">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider border ${itemConfig.bg} ${itemConfig.color} ${itemConfig.border}`}>
                                                  <itemConfig.icon className="w-3 h-3" />
                                                  {item.status}
                                                </span>
                                              </td>
                                              <td className="px-6 py-5 text-center">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider border shadow-sm ${itemPaymentConfig.bg} ${itemPaymentConfig.color} ${itemPaymentConfig.border}`} title={itemPaymentConfig.description}>
                                                  <ItemPaymentIcon className="w-3 h-3" />
                                                  {itemPaymentConfig.label}
                                                </span>
                                              </td>
                                              <td className="px-6 py-5 text-right">
                                                <div className="flex items-center justify-end text-xs font-black text-primary">
                                                  <IndianRupee className="w-3 h-3 mr-0.5" />
                                                  {item.price?.toLocaleString('en-IN') || 0}
                                                </div>
                                                {item.paymentTransactionId && item.paymentStatus === 'Paid' && (
                                                  <div className="mt-1 text-[9px] font-mono font-bold text-gray-400 truncate max-w-[150px] ml-auto" title={`Txn: ${item.paymentTransactionId}`}>
                                                    Txn: {item.paymentTransactionId.slice(0, 12)}…
                                                  </div>
                                                )}
                                              </td>
                                              <td className="px-6 py-5">
                                                <div className="flex items-center justify-end space-x-2">
                                                  <a
                                                    href={item.fileURL}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="p-2 bg-gray-50 text-gray-400 hover:bg-blue-50 hover:text-blue-500 rounded-lg transition-all"
                                                    title="View file"
                                                  >
                                                    <Eye className="w-3.5 h-3.5" />
                                                  </a>
                                                  <button
                                                    onClick={() => handleDownload(item)}
                                                    className="p-2 bg-gray-50 text-gray-400 hover:bg-secondary/10 hover:text-secondary rounded-lg transition-all"
                                                    title="Download file"
                                                  >
                                                    <Download className="w-3.5 h-3.5" />
                                                  </button>
                                                </div>
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminOrders;
