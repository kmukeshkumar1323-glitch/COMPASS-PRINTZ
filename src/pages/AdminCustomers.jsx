import { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Mail, 
  Phone, 
  Calendar, 
  Shield, 
  User as UserIcon,
  Loader2,
  Trash2,
  ExternalLink,
  ShoppingBag,
  IndianRupee,
  ChevronRight,
  X,
  TrendingUp,
  Clock,
  CheckCircle,
  Package,
  ArrowLeft
} from 'lucide-react';
import { getAllUsers, deleteUserAccount, getUserOrders } from '../firebaseService';

const AdminCustomers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal & Selection State
  const [selectedUser, setSelectedUser] = useState(null);
  const [userOrders, setUserOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null); // stores UID

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getAllUsers();
      setUsers(result.users);
    } catch (err) {
      console.error("Error fetching users: ", err);
      setError('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleViewDetails = async (user) => {
    setSelectedUser(user);
    setLoadingOrders(true);
    try {
      const result = await getUserOrders(user.uid);
      setUserOrders(result.orders);
    } catch (err) {
      console.error("Error fetching user orders:", err);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleDeleteUser = async (uid) => {
    try {
      await deleteUserAccount(uid);
      setUsers(users.filter(u => u.uid !== uid));
      setShowDeleteConfirm(null);
      if (selectedUser?.uid === uid) setSelectedUser(null);
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to delete user profile from database.");
    }
  };

  const filteredUsers = users.filter(user => 
    user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.phone?.includes(searchTerm)
  );

  const formatDate = (date) => {
    if (!date) return 'N/A';
    const d = new Date(date);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'text-amber-500 bg-amber-50';
      case 'Printing': return 'text-blue-500 bg-blue-50';
      case 'Ready': return 'text-purple-500 bg-purple-50';
      case 'Delivered': return 'text-green-500 bg-green-50';
      default: return 'text-gray-500 bg-gray-50';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-12 h-12 text-secondary animate-spin" />
          <p className="text-gray-400 font-black uppercase tracking-widest text-xs">Loading Customers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black text-primary tracking-tight">Customers</h1>
          <p className="text-lg text-gray-500 font-medium tracking-tight">Manage and view all registered users in your platform.</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="bg-white px-6 py-4 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-4">
            <Users className="w-6 h-6 text-secondary" />
            <div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Customers</p>
              <p className="text-xl font-black text-primary">{users.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main List View */}
      {!selectedUser ? (
        <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden relative group">
          <div className="p-8 border-b border-gray-50 bg-white sticky top-0 z-20 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="relative group max-w-md w-full">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-300 group-focus-within:text-secondary transition-colors" />
              <input 
                type="text" 
                placeholder="Search by name, email or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-16 pr-8 py-5 bg-gray-50 border-transparent rounded-2xl font-bold text-primary focus:bg-white focus:border-secondary focus:ring-4 focus:ring-secondary/10 outline-none transition-all placeholder:text-gray-300"
              />
            </div>
            <button 
              onClick={fetchUsers}
              className="flex items-center space-x-3 px-6 py-4 bg-white border border-gray-200 rounded-2xl font-black text-gray-600 hover:border-secondary hover:text-primary transition-all shadow-sm"
            >
              <Loader2 className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh List</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            {filteredUsers.length === 0 ? (
              <div className="p-20 text-center">
                <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Users className="w-10 h-10 text-gray-200" />
                </div>
                <h3 className="text-xl font-black text-primary mb-2">No customers found</h3>
                <p className="text-gray-400 font-medium">Try adjusting your search or refresh the list.</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/50">
                    <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">Customer Info</th>
                    <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">Stats</th>
                    <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Role</th>
                    <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Joined Date</th>
                    <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredUsers.map((user) => (
                    <tr key={user.uid} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-8 py-8">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 rounded-2xl bg-primary text-secondary flex items-center justify-center font-black text-lg shadow-lg shadow-primary/10">
                            {user.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="text-base font-black text-primary mb-0.5">{user.name || 'Anonymous User'}</p>
                            <p className="text-[10px] font-bold text-gray-400 truncate max-w-[150px]">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-8">
                        <div className="flex items-center space-x-6">
                          <div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Orders</p>
                            <p className="text-sm font-black text-primary">{user.totalOrders || 0}</p>
                          </div>
                          <div className="h-8 w-px bg-gray-100" />
                          <div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Spent</p>
                            <p className="text-sm font-black text-secondary">₹{(user.totalSpent || 0).toLocaleString('en-IN')}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-8">
                        <div className="flex justify-center">
                          <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border ${
                            user.role === 'admin' 
                              ? 'bg-secondary/10 text-secondary border-secondary/20' 
                              : 'bg-blue-50 text-blue-500 border-blue-100'
                          }`}>
                            <div className="flex items-center space-x-2">
                              <Shield className="w-3 h-3" />
                              <span>{user.role || 'user'}</span>
                            </div>
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-8">
                        <div className="flex flex-col items-center">
                          <div className="flex items-center space-x-2 text-sm font-bold text-primary">
                            <Calendar className="w-4 h-4 text-gray-300" />
                            <span>{formatDate(user.createdAt)}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-8 text-right">
                        <div className="flex items-center justify-end space-x-3">
                          <button 
                            onClick={() => handleViewDetails(user)}
                            className="p-3 bg-white border border-gray-100 rounded-xl text-gray-400 hover:text-secondary hover:border-secondary transition-all shadow-sm group/btn"
                            title="View Details"
                          >
                            <ExternalLink className="w-5 h-5 group-hover/btn:scale-110 transition-transform" />
                          </button>
                          <button 
                            onClick={() => setShowDeleteConfirm(user.uid)}
                            className="p-3 bg-white border border-gray-100 rounded-xl text-gray-400 hover:text-red-500 hover:border-red-500 transition-all shadow-sm group/btn"
                            title="Delete User"
                          >
                            <Trash2 className="w-5 h-5 group-hover/btn:scale-110 transition-transform" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        /* Detailed User View */
        <div className="space-y-8 animate-in slide-in-from-right-10 duration-500">
          <button 
            onClick={() => setSelectedUser(null)}
            className="flex items-center space-x-3 text-gray-400 hover:text-primary font-black uppercase tracking-widest text-xs transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Customer List</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: User Profile Card */}
            <div className="lg:col-span-1 space-y-8">
              <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden">
                <div className="h-32 bg-primary relative">
                  <div className="absolute -bottom-12 left-10">
                    <div className="w-24 h-24 rounded-3xl bg-white p-1 shadow-xl">
                      <div className="w-full h-full rounded-2xl bg-secondary flex items-center justify-center font-black text-4xl text-primary">
                        {selectedUser.name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="pt-16 p-10 space-y-8">
                  <div>
                    <h2 className="text-3xl font-black text-primary">{selectedUser.name || 'Anonymous User'}</h2>
                    <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px] mt-1">UID: {selectedUser.uid}</p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center space-x-4 text-gray-600">
                      <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-secondary">
                        <Mail className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Email Address</p>
                        <p className="text-sm font-bold">{selectedUser.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 text-gray-600">
                      <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-secondary">
                        <Phone className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Phone Number</p>
                        <p className="text-sm font-bold">{selectedUser.phone || 'Not provided'}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 text-gray-600">
                      <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-secondary">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Customer Since</p>
                        <p className="text-sm font-bold">{formatDate(selectedUser.createdAt)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-8 border-t border-gray-50 grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-6 rounded-3xl">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Orders</p>
                      <p className="text-2xl font-black text-primary">{selectedUser.totalOrders || 0}</p>
                    </div>
                    <div className="bg-secondary/10 p-6 rounded-3xl">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Spent</p>
                      <p className="text-2xl font-black text-secondary">₹{(selectedUser.totalSpent || 0).toLocaleString('en-IN')}</p>
                    </div>
                  </div>

                  <button 
                    onClick={() => setShowDeleteConfirm(selectedUser.uid)}
                    className="w-full py-5 bg-red-50 text-red-500 font-black rounded-2xl hover:bg-red-500 hover:text-white transition-all flex items-center justify-center space-x-3"
                  >
                    <Trash2 className="w-5 h-5" />
                    <span>Delete User Account</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Order History */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden">
                <div className="p-8 border-b border-gray-50 flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="bg-secondary/10 p-3 rounded-2xl">
                      <ShoppingBag className="w-6 h-6 text-secondary" />
                    </div>
                    <h3 className="text-2xl font-black text-primary">Order History</h3>
                  </div>
                </div>

                <div className="p-8">
                  {loadingOrders ? (
                    <div className="flex flex-col items-center justify-center py-20 space-y-4">
                      <Loader2 className="w-10 h-10 text-secondary animate-spin" />
                      <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Fetching Orders...</p>
                    </div>
                  ) : userOrders.length === 0 ? (
                    <div className="text-center py-20 bg-gray-50 rounded-[2rem]">
                      <ShoppingBag className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                      <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">No orders placed by this user yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {userOrders.map((order) => (
                        <div key={order.docId} className="flex items-center justify-between p-6 rounded-3xl border border-gray-50 hover:border-secondary transition-all group">
                          <div className="flex items-center space-x-6">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${getStatusColor(order.status)}`}>
                              <Package className="w-6 h-6" />
                            </div>
                            <div>
                              <div className="flex items-center space-x-3">
                                <span className="text-sm font-black text-primary uppercase tracking-widest">{order.orderId}</span>
                                <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-widest ${getStatusColor(order.status)}`}>
                                  {order.status}
                                </span>
                              </div>
                              <p className="text-xs font-bold text-gray-400 mt-1">{order.fileName || 'Document'}</p>
                            </div>
                          </div>
                          <div className="text-right flex items-center space-x-8">
                            <div>
                              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Date</p>
                              <p className="text-sm font-black text-primary">{formatDate(order.createdAt)}</p>
                            </div>
                            <div className="min-w-[80px]">
                              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Amount</p>
                              <p className="text-lg font-black text-primary">₹{order.price?.toLocaleString('en-IN')}</p>
                            </div>
                            <div className="p-2 bg-gray-50 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity">
                              <ChevronRight className="w-5 h-5 text-gray-400" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-primary/40 backdrop-blur-sm" onClick={() => setShowDeleteConfirm(null)} />
          <div className="relative bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md p-10 text-center animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mx-auto mb-8">
              <Trash2 className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black text-primary mb-2">Delete User Profile?</h3>
            <p className="text-gray-500 font-medium mb-10">
              This will remove the user's information from your database. This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button 
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 py-4 bg-gray-50 text-gray-500 font-black rounded-2xl hover:bg-gray-100 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleDeleteUser(showDeleteConfirm)}
                className="flex-1 py-4 bg-red-500 text-white font-black rounded-2xl hover:bg-red-600 transition-all shadow-lg shadow-red-200"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCustomers;
