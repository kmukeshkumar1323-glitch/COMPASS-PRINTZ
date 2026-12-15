import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  UploadCloud, 
  Users, 
  LogOut, 
  Bell, 
  Search, 
  User as UserIcon,
  Menu,
  X,
  Tag,
  BadgePercent
} from 'lucide-react';
import logo from '../assets/COMPASS PRINTZ.png';

const AdminLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const navigate = useNavigate();

  const handleLogout = () => {
    // Simple mock logout
    navigate('/');
  };

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
    { name: 'Orders', icon: ShoppingBag, path: '/admin/orders' },
    { name: 'Uploads', icon: UploadCloud, path: '/admin/uploads' },
    { name: 'Customers', icon: Users, path: '/admin/customers' },
    { name: 'Pricing', icon: Tag, path: '/admin/pricing' },
    { name: 'Promo Codes', icon: BadgePercent, path: '/admin/promo-codes' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-primary text-white transition-transform duration-300 ease-in-out transform ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:relative lg:translate-x-0`}
      >
        <div className="h-full flex flex-col p-6">
          {/* Logo */}
          <div className="flex items-center space-x-3 mb-12 px-2">
            <img src={logo} alt="Logo" className="w-10 h-10 object-contain" />
            <span className="text-xl font-black tracking-tighter">ADMIN PANEL</span>
          </div>

          {/* Navigation */}
          <nav className="flex-grow space-y-2">
            {menuItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === '/admin'}
                className={({ isActive }) =>
                  `flex items-center space-x-4 px-4 py-4 rounded-2xl font-black transition-all duration-300 ${
                    isActive 
                      ? 'bg-secondary text-primary shadow-lg shadow-secondary/20 scale-[1.02]' 
                      : 'text-gray-400 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <item.icon className="w-6 h-6" />
                <span>{item.name}</span>
              </NavLink>
            ))}
          </nav>

          {/* Logout */}
          <button 
            onClick={handleLogout}
            className="flex items-center space-x-4 px-4 py-4 rounded-2xl font-black text-gray-400 hover:bg-red-500/10 hover:text-red-500 transition-all duration-300 mt-auto"
          >
            <LogOut className="w-6 h-6" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col min-w-0">
        {/* Header */}
        <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-8 sticky top-0 z-40">
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 text-gray-400 hover:text-primary transition-colors"
            >
              {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <div className="relative group hidden md:block">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-focus-within:text-secondary transition-colors" />
              <input 
                type="text" 
                placeholder="Quick search..." 
                className="pl-12 pr-4 py-2 bg-gray-50 border border-transparent rounded-xl focus:border-secondary focus:bg-white focus:outline-none transition-all w-64 text-sm font-bold"
              />
            </div>
          </div>

          <div className="flex items-center space-x-6">
            <button className="relative p-2 text-gray-400 hover:text-primary transition-colors">
              <Bell className="w-6 h-6" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-secondary rounded-full border-2 border-white"></span>
            </button>
            <div className="flex items-center space-x-4 border-l border-gray-100 pl-6">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-black text-primary">Admin User</p>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Super Admin</p>
              </div>
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-secondary font-black shadow-lg">
                <UserIcon className="w-6 h-6" />
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="p-8 lg:p-12 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
