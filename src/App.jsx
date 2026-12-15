import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Print from './pages/Print';
import Orders from './pages/Orders';
import Cart from './pages/Cart';
import Payment from './pages/Payment';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Signup from './pages/Signup';
import PrivateRoute from './components/PrivateRoute';

// Admin Imports
import AdminLayout from './components/AdminLayout';
import AdminDashboard from './pages/AdminDashboard';
import AdminOrders from './pages/AdminOrders';
import AdminUploads from './pages/AdminUploads';
import AdminCustomers from './pages/AdminCustomers';
import AdminPricing from './pages/AdminPricing';
import AdminPromoCodes from './pages/AdminPromoCodes';

// Firebase Auth
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

const ProtectedAdminRoute = ({ children, isAdmin, loading }) => {
  if (loading) {
    return (
      <div className="min-h-screen bg-primary flex items-center justify-center">
        <div className="text-white text-2xl font-black animate-pulse">Checking Permissions...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  return children;
};

const ScrollToTop = () => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.key]);

  return null;
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      if (user) {
        setIsAuthenticated(true);
        setUser(user);
        
        // Fetch user role from Firestore
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setIsAdmin(userData.role === 'admin');
          } else {
            setIsAdmin(false);
          }
        } catch (error) {
          console.error("Error fetching user role:", error);
          setIsAdmin(false);
        }
      } else {
        setIsAuthenticated(false);
        setIsAdmin(false);
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const logout = () => {
    import('firebase/auth').then(({ signOut }) => {
      signOut(auth).then(() => {
        setIsAuthenticated(false);
        setIsAdmin(false);
        setUser(null);
      }).catch((error) => {
        console.error("Logout error:", error);
      });
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-primary flex items-center justify-center">
        <div className="text-white text-2xl font-black animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <Router basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      <div className="flex flex-col min-h-screen">
        <Routes>
          <Route
            path="/*"
            element={
              <>
                <Navbar isAuthenticated={isAuthenticated} isAdmin={isAdmin} user={user} logout={logout} />
                <main className="flex-grow">
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                    <Route 
                      path="/print" 
                      element={
                        <PrivateRoute isAuthenticated={isAuthenticated}>
                          <Print />
                        </PrivateRoute>
                      } 
                    />
                    <Route 
                      path="/orders" 
                      element={
                        <PrivateRoute isAuthenticated={isAuthenticated}>
                          <Orders />
                        </PrivateRoute>
                      } 
                    />
                    <Route 
                      path="/cart" 
                      element={
                        <PrivateRoute isAuthenticated={isAuthenticated}>
                          <Cart />
                        </PrivateRoute>
                      } 
                    />
                    <Route 
                      path="/payment" 
                      element={
                        <PrivateRoute isAuthenticated={isAuthenticated}>
                          <Payment />
                        </PrivateRoute>
                      } 
                    />
                    <Route path="/contact" element={<Contact />} />
                    <Route 
                      path="/login" 
                      element={
                        isAuthenticated ? <Navigate to="/" replace /> : <Login />
                      } 
                    />
                    <Route 
                      path="/signup" 
                      element={
                        isAuthenticated ? <Navigate to="/" replace /> : <Signup />
                      } 
                    />
                    <Route path="/settings" element={<div className="pt-32 pb-20 text-center font-black text-primary text-4xl uppercase tracking-tighter">Settings Page Coming Soon</div>} />
                  </Routes>
                </main>
                <Footer />
              </>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin/*"
            element={
              <ProtectedAdminRoute isAdmin={isAdmin} loading={loading}>
                <Routes>
                  <Route element={<AdminLayout />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="uploads" element={<AdminUploads />} />
                    <Route path="customers" element={<AdminCustomers />} />
                    <Route path="pricing" element={<AdminPricing />} />
                    <Route path="promo-codes" element={<AdminPromoCodes />} />
                  </Route>
                </Routes>
              </ProtectedAdminRoute>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
