import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, LogIn, ArrowRight, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { auth, db } from '../firebase';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const createUserDocument = async (user) => {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      try {
        await setDoc(userRef, {
          name: user.displayName || 'Anonymous',
          email: user.email,
          role: 'user',
          createdAt: new Date().toISOString()
        });
      } catch (err) {
        console.error("Error creating user document:", err);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate(from, { replace: true });
    } catch (err) {
      console.error("Login error:", err);
      setError(getErrorMessage(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      // Ensure document exists even if they "log in" for the first time
      await createUserDocument(result.user);
      
      navigate(from, { replace: true });
    } catch (err) {
      console.error("Google login error:", err);
      setError(getErrorMessage(err.code));
    } finally {
      setLoading(false);
    }
  };

  const getErrorMessage = (code) => {
    switch (code) {
      case 'auth/user-not-found':
        return 'No account found with this email address.';
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Incorrect email or password. Please try again.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please try again later.';
      case 'auth/popup-closed-by-user':
        return 'Sign-in popup was closed before completing. Please try again.';
      case 'auth/cancelled-popup-request':
        return 'Sign-in was cancelled. Please try again.';
      case 'auth/popup-blocked':
        return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
      case 'auth/unauthorized-domain':
        return `This domain is not authorized for Google sign-in. Add "mukeshk2335.github.io" in Firebase Console → Authentication → Settings → Authorized domains. (${code})`;
      case 'auth/operation-not-allowed':
        return `Google sign-in is not enabled. Turn on the Google provider in Firebase Console → Authentication → Sign-in method. (${code})`;
      case 'auth/network-request-failed':
        return 'Network error. Please check your connection and try again.';
      default:
        return `Failed to log in (${code || 'unknown error'}). Please try again.`;
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-16 bg-primary flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-navy-gradient opacity-50 z-0" />
      <div className="absolute top-0 right-0 w-[30rem] h-[30rem] bg-secondary/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-[30rem] h-[30rem] bg-secondary/5 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/2" />

      <div className="max-w-md w-full relative z-10">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-black text-white mb-2">Welcome Back</h1>
          <p className="text-gray-400 font-medium">Log in to your account to manage your prints.</p>
        </div>

        <div className="card p-10 bg-primary-light/40 backdrop-blur-xl border border-primary-light/60 shadow-2xl relative overflow-hidden group">
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-sm font-bold">
              {error}
            </div>
          )}

          <div className="space-y-6 relative z-10">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-3">
                <label className="text-xs font-black text-white uppercase tracking-widest ml-1">Email Address</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-secondary transition-colors">
                    <Mail className="w-5 h-5" />
                  </div>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-primary-dark/50 border-2 border-primary-light rounded-2xl focus:border-secondary focus:bg-primary-dark/70 focus:outline-none transition-all duration-300 font-bold text-white placeholder:text-gray-500 shadow-inner"
                    placeholder="name@example.com"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black text-white uppercase tracking-widest ml-1">Password</label>
                  <Link to="/forgot-password" className="text-xs font-bold text-secondary hover:text-secondary-dark transition-colors">Forgot Password?</Link>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-secondary transition-colors">
                    <Lock className="w-5 h-5" />
                  </div>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-primary-dark/50 border-2 border-primary-light rounded-2xl focus:border-secondary focus:bg-primary-dark/70 focus:outline-none transition-all duration-300 font-bold text-white placeholder:text-gray-500 shadow-inner"
                    placeholder="••••••••"
                    disabled={loading}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`btn-primary w-full py-4 text-xl shadow-2xl shadow-secondary/20 flex items-center justify-center space-x-3 group ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {loading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <LogIn className="w-6 h-6 transition-transform duration-300 group-hover:translate-x-1" />
                )}
                <span>{loading ? 'Logging in...' : 'Log In Now'}</span>
              </button>
            </form>

            <div className="relative flex items-center justify-center py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10"></div>
              </div>
              <span className="relative px-4 bg-transparent text-[10px] font-black text-gray-500 uppercase tracking-[0.3em]">Or</span>
            </div>

            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className={`w-full py-4 px-6 bg-white hover:bg-gray-50 text-primary font-black rounded-2xl transition-all duration-300 flex items-center justify-center space-x-4 shadow-xl group/google ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              <svg className="w-6 h-6 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>

          <div className="mt-6 pt-6 border-t border-white/10 text-center relative z-10">
            <p className="text-gray-400 font-medium text-sm">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="text-secondary font-black hover:text-secondary-dark transition-colors inline-flex items-center space-x-1">
                <span>Sign Up</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
