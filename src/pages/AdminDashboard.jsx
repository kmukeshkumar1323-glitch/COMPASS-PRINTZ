import { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Clock, 
  CheckCircle, 
  TrendingUp, 
  Users, 
  ArrowUpRight, 
  ArrowDownRight,
  FileText,
  Calendar,
  FileDown,
  Loader2
} from 'lucide-react';
import { getAllOrders } from '../firebaseService';

// Wraps a value so it survives CSV escaping (quotes, commas, newlines)
const csvCell = (value) => {
  if (value === null || value === undefined) return '';
  const str = String(value).replace(/"/g, '""');
  return /[",\n\r]/.test(str) ? `"${str}"` : str;
};

const AdminDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const result = await getAllOrders();
      setOrders(result.orders);
    } catch (error) {
      console.error("Error fetching dashboard stats: ", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const exportReport = () => {
    const headers = [
      'Order ID', 'Order Type', 'Bulk Order ID', 'Order Date', 'Customer Name', 'Customer Email',
      'Phone', 'Delivery Address', 'File Name', 'File URL', 'Paper Size', 'Sheet Type', 'Print Type',
      'Pages', 'Copies', 'Total Units', 'Amount (INR)', 'Order Status', 'Progress (%)',
      'Payment Status', 'Payment Method', 'Payment Transaction ID', 'Razorpay Order ID',
      'Delivery Partner', 'Tracking ID', 'User ID'
    ];

    // One row per order — bulk/cart orders list each sub-order separately
    const rows = orders.map((o) => [
      o.orderId || o.id || '',
      o.bulkOrderId ? 'Cart Bundle' : 'Single',
      o.bulkOrderId || '',
      o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '',
      o.userName || 'Unknown',
      o.userEmail || '',
      o.phone || '',
      o.address || '',
      o.fileName || '',
      o.fileURL || '',
      o.paperSize || '',
      o.sheetType || 'Plain',
      o.colorOrBW || '',
      o.numberOfPages ?? '',
      o.numberOfCopies ?? '',
      (parseInt(o.numberOfPages, 10) || 0) * (parseInt(o.numberOfCopies, 10) || 0),
      o.price ?? 0,
      o.status || '',
      o.progress ?? 0,
      o.paymentStatus || 'Pending',
      o.paymentMethod || 'Not paid',
      o.paymentTransactionId || '',
      o.razorpayOrderId || '',
      o.deliveryProvider || '',
      o.deliveryId || '',
      o.userId || ''
    ]);

    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    // BOM keeps ₹ and non-ASCII characters intact when opened in Excel
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `compass-printz-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const stats = [
    { 
      label: 'Total Orders', 
      value: orders.length.toLocaleString(), 
      icon: ShoppingBag, 
      color: 'text-blue-500', 
      bg: 'bg-blue-500/10', 
      trend: 'Real-time', 
      isUp: true 
    },
    { 
      label: 'Pending Orders', 
      value: orders.filter(o => o.status === 'Pending').length.toLocaleString(), 
      icon: Clock, 
      color: 'text-amber-500', 
      bg: 'bg-amber-500/10', 
      trend: 'Real-time', 
      isUp: true 
    },
    { 
      label: 'Completed', 
      value: orders.filter(o => o.status === 'Delivered').length.toLocaleString(), 
      icon: CheckCircle, 
      color: 'text-green-500', 
      bg: 'bg-green-500/10', 
      trend: 'Real-time', 
      isUp: true 
    },
    { 
      label: 'Revenue', 
      value: `₹${orders.reduce((acc, curr) => acc + (curr.price || 0), 0).toLocaleString('en-IN')}`, 
      icon: TrendingUp, 
      color: 'text-secondary', 
      bg: 'bg-secondary/10', 
      trend: 'Live', 
      isUp: true 
    },
  ];

  const recentOrders = orders.slice(0, 5);

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Pending': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'Printing': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'Ready': return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      case 'Delivered': return 'bg-green-500/10 text-green-500 border-green-500/20';
      default: return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Just now';
    if (date instanceof Date) {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    return 'Just now';
  };

  return (
    <div className="space-y-12">
      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-primary tracking-tight">Dashboard Overview</h1>
          <p className="text-lg text-gray-500 font-medium">Real-time statistics and activities at COMPASS PRINTZ.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-white p-2 rounded-2xl border border-gray-100 shadow-sm">
            <button
              onClick={exportReport}
              disabled={loading || orders.length === 0}
              title="Download every order with full details as a CSV"
              className="px-4 py-2 bg-secondary text-primary text-xs font-black rounded-xl hover:brightness-95 transition-all flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileDown className="w-4 h-4" />
              <span>EXPORT REPORT</span>
            </button>
          </div>

          <div className="flex items-center space-x-3 bg-white p-2 rounded-2xl border border-gray-100 shadow-sm">
            <Calendar className="w-5 h-5 text-gray-400 ml-2" />
            <span className="font-black text-primary text-sm uppercase tracking-widest px-2 pr-4 border-r border-gray-100">{new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
            <button 
              onClick={fetchStats}
              className="px-4 py-2 bg-primary text-secondary text-xs font-black rounded-xl hover:bg-primary-light transition-all flex items-center space-x-2"
            >
              <Loader2 className="w-4 h-4" />
              <span>REFRESH</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {loading ? (
          <div className="col-span-4 flex justify-center py-12">
            <Loader2 className="w-8 h-8 text-secondary animate-spin" />
          </div>
        ) : (
          stats.map((stat, i) => (
            <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-xl hover:shadow-2xl transition-all duration-500 group relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-24 h-24 ${stat.bg} rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 opacity-50`} />
              <div className="flex justify-between items-start mb-6 relative z-10">
                <div className={`${stat.bg} ${stat.color} p-4 rounded-2xl group-hover:scale-110 transition-transform duration-500 shadow-lg shadow-black/5`}>
                  <stat.icon className="w-8 h-8" />
                </div>
                <div className={`flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-black ${stat.isUp ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                  <span>{stat.trend}</span>
                  {stat.isUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                </div>
              </div>
              <div className="relative z-10">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] mb-2">{stat.label}</p>
                <p className="text-3xl font-black text-primary">{stat.value}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Tables & Activities Section */}
      <div className="grid grid-cols-1 gap-12">
        {/* Recent Orders Table */}
        <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden flex flex-col">
          <div className="p-8 border-b border-gray-50 flex items-center justify-between bg-white sticky top-0 z-10">
            <h3 className="text-2xl font-black text-primary flex items-center gap-4">
              <div className="bg-secondary/10 p-3 rounded-2xl"><ShoppingBag className="w-6 h-6 text-secondary" /></div>
              Recent Orders
            </h3>
            <button className="text-xs font-black text-secondary hover:underline tracking-widest uppercase">View All</button>
          </div>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 text-secondary animate-spin" />
              </div>
            ) : recentOrders.length === 0 ? (
              <div className="py-12 text-center text-gray-400 font-bold">No orders yet</div>
            ) : (
              <table className="w-full text-left">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">Order ID</th>
                    <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">Customer</th>
                    <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">File</th>
                    <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {recentOrders.map((order) => (
                    <tr key={order.docId} className="hover:bg-gray-50/50 transition-colors group cursor-pointer">
                      <td className="px-8 py-6">
                        <div className="flex flex-col">
                          <span className="text-sm font-black text-primary group-hover:text-secondary transition-colors">{order.orderId}</span>
                          <span className="text-[10px] font-bold text-gray-400">{formatDate(order.createdAt)}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center font-black text-primary text-xs border border-primary/5">{order.userName?.charAt(0).toUpperCase() || 'U'}</div>
                          <span className="text-sm font-bold text-gray-700">{order.userName || 'Unknown'}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center space-x-2 text-gray-500">
                          <FileText className="w-4 h-4" />
                          <span className="text-sm font-medium truncate max-w-[120px]">{order.fileName || 'Document'}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex justify-center">
                          <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border shadow-sm ${getStatusStyle(order.status)}`}>
                            {order.status}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
