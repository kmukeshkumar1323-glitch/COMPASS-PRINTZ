import { Link } from 'react-router-dom';
import { Menu, X, User, LogOut, Settings, ChevronDown, LayoutDashboard, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import logo from '../assets/COMPASS PRINTZ.png';

const Navbar = ({ isAuthenticated, isAdmin, user, logout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const getUserInitial = () => {
    if (user?.displayName) {
      return user.displayName.charAt(0).toUpperCase();
    }
    if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return 'U';
  };

  const getUserDisplayName = () => {
    if (user?.displayName) {
      return user.displayName;
    }
    if (user?.email) {
      return user.email;
    }
    return 'User';
  };

  return (
    <nav className="fixed top-0 left-0 w-full bg-primary/95 backdrop-blur-md shadow-lg z-50 border-b border-primary-light/50">
      <div className="px-4 sm:px-6 lg:px-12">
        <div className="flex justify-between items-center h-20">
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-3 group">
              <img src={logo} alt="COMPASS PRINTZ" className="w-12 h-12 object-contain group-hover:scale-110 transition-transform duration-300" />
              <span className="text-2xl font-black tracking-tight text-white group-hover:text-secondary transition-colors">
                COMPASS PRINTZ
              </span>
            </Link>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className="nav-link text-gray-300 hover:text-secondary transition-colors font-medium">Home</Link>
            {isAuthenticated && (
              <>
                <Link to="/print" className="nav-link text-gray-300 hover:text-secondary transition-colors font-medium">Print</Link>
                <Link to="/orders" className="nav-link text-gray-300 hover:text-secondary transition-colors font-medium">Orders</Link>
                <Link to="/cart" className="nav-link group flex items-center gap-2 text-gray-300 hover:text-secondary transition-colors font-medium">
                  <ShoppingBag className="w-5 h-5 group-hover:text-secondary transition-colors" />
                  <span>Cart</span>
                </Link>
              </>
            )}
            {isAdmin && (
              <Link to="/admin" className="flex items-center space-x-2 text-secondary hover:text-secondary-dark transition-colors font-bold bg-secondary/10 px-4 py-2 rounded-xl border border-secondary/20">
                <LayoutDashboard className="w-4 h-4" />
                <span>Admin</span>
              </Link>
            )}
            <Link to="/contact" className="nav-link text-gray-300 hover:text-secondary transition-colors font-medium">Contact</Link>
            
            <div className="h-6 w-px bg-primary-light mx-2" />
            
            {!isAuthenticated ? (
              <>
                <Link to="/login" className="text-white hover:text-secondary transition-colors font-bold">Login</Link>
                <Link to="/signup" className="btn-primary py-2 px-6 bg-secondary text-primary rounded-lg font-bold hover:bg-secondary-dark transition-all shadow-lg">Sign Up</Link>
              </>
            ) : (
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center space-x-2 bg-primary-light/50 px-4 py-2 rounded-xl border border-primary-light hover:border-secondary transition-all group"
                >
                  <div className="w-8 h-8 rounded-lg bg-secondary text-primary flex items-center justify-center font-black text-xs shadow-lg">
                    {getUserInitial()}
                  </div>
                  <span className="text-sm font-bold text-white group-hover:text-secondary transition-colors">{getUserDisplayName()}</span>
                  <ChevronDown className={`w-4 h-4 text-gray-400 group-hover:text-secondary transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Profile Dropdown */}
                {isProfileOpen && (
                  <div className="absolute right-0 mt-3 w-56 bg-primary border border-primary-light rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-4 border-b border-primary-light">
                      <p className="text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Signed in as</p>
                      <p className="text-sm font-bold text-white truncate">{getUserDisplayName()}</p>
                    </div>
                    <div className="p-2">
                      <Link
                        to="/settings"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center space-x-3 px-4 py-3 rounded-xl text-gray-300 hover:bg-white/5 hover:text-white transition-all group"
                      >
                        <Settings className="w-5 h-5 text-gray-500 group-hover:text-secondary transition-colors" />
                        <span className="text-sm font-bold">Settings</span>
                      </Link>
                      <button
                        onClick={() => {
                          setIsProfileOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 transition-all group"
                      >
                        <LogOut className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        <span className="text-sm font-bold">Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-white hover:text-secondary p-2 transition-colors"
            >
              {isOpen ? <X className="w-8 h-8" /> : <Menu className="w-8 h-8" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden bg-primary border-t border-primary-light">
          <div className="px-4 pt-4 pb-8 space-y-4">
            <Link
              to="/"
              className="block py-2 text-gray-300 hover:text-secondary text-lg font-medium"
              onClick={() => setIsOpen(false)}
            >
              Home
            </Link>
            {isAuthenticated && (
              <>
                <Link
                  to="/print"
                  className="block py-2 text-gray-300 hover:text-secondary text-lg font-medium"
                  onClick={() => setIsOpen(false)}
                >
                  Print
                </Link>
                <Link
                  to="/orders"
                  className="block py-2 text-gray-300 hover:text-secondary text-lg font-medium"
                  onClick={() => setIsOpen(false)}
                >
                  Orders
                </Link>
                <Link
                  to="/cart"
                  className="flex items-center space-x-2 py-2 text-gray-300 hover:text-secondary text-lg font-medium"
                  onClick={() => setIsOpen(false)}
                >
                  <ShoppingBag className="w-5 h-5" />
                  <span>Cart</span>
                </Link>
              </>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="flex items-center space-x-2 py-2 text-secondary text-lg font-black"
                onClick={() => setIsOpen(false)}
              >
                <LayoutDashboard className="w-5 h-5" />
                <span>Admin Dashboard</span>
              </Link>
            )}
            <Link
              to="/contact"
              className="block py-2 text-gray-300 hover:text-secondary text-lg font-medium"
              onClick={() => setIsOpen(false)}
            >
              Contact
            </Link>
            
            <div className="border-t border-primary-light pt-4 space-y-4">
              {!isAuthenticated ? (
                <>
                  <Link
                    to="/login"
                    className="block py-2 text-white font-bold text-lg hover:text-secondary transition-colors"
                    onClick={() => setIsOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className="btn-primary w-full text-center block text-lg py-3"
                    onClick={() => setIsOpen(false)}
                  >
                    Sign Up
                  </Link>
                </>
              ) : (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    logout();
                  }}
                  className="w-full py-3 bg-red-500/10 text-red-500 rounded-xl font-bold text-lg border border-red-500/20"
                >
                  Logout
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
