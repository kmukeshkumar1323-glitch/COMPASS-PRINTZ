import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  UploadCloud, 
  Users, 
  LogOut, 
  User as UserIcon,
  Menu,
  X,
  Tag,
  BadgePercent
} from 'lucide-react';
import logo from '../assets/COMPASS PRINTZ.png';

const AdminLayout = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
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

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-colors duration-200 ${
      isActive
        ? 'bg-secondary text-primary shadow-lg shadow-secondary/20'
        : 'text-gray-300 hover:bg-white/5 hover:text-secondary'
    }`;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-40 bg-primary text-white shadow-lg">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 h-20">
            {/* Brand */}
            <Link to="/admin" className="flex items-center gap-3 shrink-0">
              <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                <img src={logo} alt="Logo" className="w-8 h-8 object-contain" />
              </div>
              <div className="min-w-0">
                <p className="text-base font-black tracking-tight whitespace-nowrap">COMPASS PRINTZ</p>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary/80 whitespace-nowrap">Admin Panel</p>
              </div>
            </Link>

            {/* Desktop navigation */}
            <nav className="hidden lg:flex flex-1 items-center justify-center gap-1">
              {menuItems.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.path}
                  end={item.path === '/admin'}
                  className={navLinkClass}
                >
                  <item.icon className="w-5 h-5 shrink-0" />
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </nav>

            {/* Right side */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="hidden md:flex items-center gap-3 border-l border-white/10 pl-3">
                <div className="text-right">
                  <p className="text-sm font-black whitespace-nowrap">Admin User</p>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Super Admin</p>
                </div>
                <div className="w-10 h-10 bg-secondary text-primary rounded-xl flex items-center justify-center shadow-lg">
                  <UserIcon className="w-6 h-6" />
                </div>
              </div>

              <button
                onClick={handleLogout}
                title="Logout"
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold text-gray-300 hover:bg-red-500/10 hover:text-red-400 transition-colors"
              >
                <LogOut className="w-6 h-6" />
                <span className="hidden sm:inline">Logout</span>
              </button>

              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="lg:hidden p-2 text-gray-300 hover:text-secondary transition-colors"
              >
                {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile navigation */}
        {isMenuOpen && (
          <nav className="lg:hidden border-t border-white/10 px-4 py-3 space-y-1">
            {menuItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === '/admin'}
                onClick={() => setIsMenuOpen(false)}
                className={navLinkClass}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="p-4 sm:p-6 lg:p-10">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
