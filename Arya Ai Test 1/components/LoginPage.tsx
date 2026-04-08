import React, { useState, useEffect } from 'react';
import { User, Lock, Mail, ArrowRight, LogIn, UserPlus, AlertCircle, ChevronRight, KeyRound, Eye, EyeOff } from 'lucide-react';
import { loginUser, registerUser, resetPassword, User as FirebaseUser } from '../services/firebase';

interface LoginPageProps {
  onLogin: (user: FirebaseUser, isAdmin: boolean) => void;
  onGuest: () => void;
  connectionStatus: 'connected' | 'error' | 'idle';
  initialMode?: 'login' | 'signup';
  // initialRole prop removed as this is now User-only
}

const LoginPage: React.FC<LoginPageProps> = ({
  onLogin,
  onGuest,
  connectionStatus,
  initialMode = 'login',
}) => {
  // Role is always 'user'
  const [isRegistering, setIsRegistering] = useState(initialMode === 'signup');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');

  // Sync state if props change (e.g. routing)
  useEffect(() => {
    setIsRegistering(initialMode === 'signup');
  }, [initialMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      if (isForgotPassword) {
        // Handle password reset
        await resetPassword(email);
        setSuccessMessage('Password reset email sent! Check your inbox.');
        setEmail('');
        // Switch back to login after 3 seconds
        setTimeout(() => {
          setIsForgotPassword(false);
          setSuccessMessage(null);
        }, 3000);
      } else {
        let user: FirebaseUser;

        // User Login/Register Logic
        if (isRegistering) {
          if (!name.trim()) throw new Error("Name is required");
          user = await registerUser(email, password, name);
        } else {
          user = await loginUser(email, password);
        }

        onLogin(user, false); // isAdmin = false for all users here
      }

    } catch (err: any) {
      console.error(err);
      let msg = "Authentication failed.";
      if (err.message) msg = err.message;
      if (err.code === 'auth/invalid-credential') msg = "Invalid email or password.";
      if (err.code === 'auth/email-already-in-use') msg = "Email already registered.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050508] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* V2 Animated Background */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[120px] animate-pulse delay-1000"></div>

      <div className="w-full max-w-5xl bg-gray-900/40 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl flex flex-col md:flex-row overflow-hidden relative z-10 animate-in fade-in zoom-in duration-300 group">

        {/* Glowing Top Border */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"></div>

        {/* --- LEFT SIDE: Brand & Status --- */}
        <div className="md:w-5/12 bg-black/40 p-10 flex flex-col justify-between border-b md:border-b-0 md:border-r border-white/5 relative">
          {/* Decor */}
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-blue-500/5 to-transparent pointer-events-none"></div>

          <div className="relative z-10">
            <div className="mb-8">
              <img
                src="/logo.png"
                alt="Aarya"
                className="h-40 w-auto object-contain mb-6 drop-shadow-[0_0_15px_rgba(59,130,246,0.6)]"
              />
            </div>

            <p className="text-gray-400 text-sm leading-relaxed mb-8 font-medium">
              Your intelligent assistant for seamless conversations. Train your own knowledge base and interact with a smart local AI.
            </p>

            <div className="flex items-center gap-3">
              <div className={`px-3 py-1.5 rounded-full border flex items-center gap-2 bg-black/50 ${connectionStatus === 'connected' ? 'border-green-500/30 text-green-400' : 'border-yellow-500/30 text-yellow-400'}`}>
                <div className={`w-1.5 h-1.5 rounded-full ${connectionStatus === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-yellow-500'}`}></div>
                <span className="text-[10px] font-bold uppercase tracking-wider">{connectionStatus === 'connected' ? 'Firebase Connected' : 'Mock Mode'}</span>
              </div>
            </div>
          </div>

          <div className="mt-12 text-[10px] text-gray-600 font-mono uppercase tracking-widest relative z-10">
            © 2026 Aarya AI Project
          </div>
        </div>

        {/* --- RIGHT SIDE: User Login Form --- */}
        <div className="md:w-7/12 p-10 md:p-14 flex flex-col justify-center relative bg-gradient-to-br from-gray-900/50 to-black/50">

          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
            <div className="text-center md:text-left w-full">
              <h2 className="text-2xl font-bold text-white">
                {isForgotPassword ? 'Reset Password' : (isRegistering ? 'Create Account' : 'Login')}
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                {isForgotPassword ? 'Enter your email to receive a password reset link' : (isRegistering ? 'Join the neural network' : 'Enter your credentials to access your account')}
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5 max-w-sm mx-auto w-full">
            {error && (
              <div className="bg-red-500/10 border-l-2 border-red-500 text-red-400 p-3 rounded-r-lg flex items-center gap-3 text-xs animate-in slide-in-from-top-2">
                <AlertCircle size={14} />
                {error}
              </div>
            )}

            {successMessage && (
              <div className="bg-green-500/10 border-l-2 border-green-500 text-green-400 p-3 rounded-r-lg flex items-center gap-3 text-xs animate-in slide-in-from-top-2">
                <KeyRound size={14} />
                {successMessage}
              </div>
            )}

            {isRegistering && !isForgotPassword && (
              <div className="space-y-1.5 group/input animate-in slide-in-from-top-2 fade-in">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 transition-colors group-focus-within/input:text-purple-400">Display Name</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-gray-600 focus:border-purple-500/50 focus:bg-black/40 focus:ring-1 focus:ring-purple-500/20 outline-none transition-all text-sm"
                    placeholder="Enter your name"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5 group/input">
              <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 transition-colors group-focus-within/input:text-blue-400">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-blue-50 border border-transparent rounded-lg px-4 py-3.5 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-sm font-medium"
                placeholder="name@domain.com"
              />
            </div>

            {!isForgotPassword && (
              <div className="space-y-1.5 group/input">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 transition-colors group-focus-within/input:text-blue-400">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full bg-blue-50 border border-transparent rounded-lg px-4 py-3.5 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-sm font-medium pr-10"
                    placeholder="••••••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-500 transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}

            {!isRegistering && !isForgotPassword && (
              <div className="text-right -mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(true);
                    setError(null);
                    setPassword('');
                  }}
                  className="text-blue-400 hover:text-blue-300 text-xs font-medium transition-colors underline decoration-dotted"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 rounded-lg font-bold text-white shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 mt-6 bg-blue-600 hover:bg-blue-500 shadow-blue-500/20`}
            >
              {loading ? (
                <span className="animate-pulse text-xs">Processing...</span>
              ) : (
                <>
                  {isForgotPassword ? 'Send Reset Email' : (isRegistering ? 'Create Account' : 'Login')}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Footer Actions */}
          <div className="mt-8 text-center space-y-4">
            <div className="text-xs text-gray-500">
              {isForgotPassword ? (
                <>
                  Remember your password?{' '}
                  <button
                    onClick={() => {
                      setIsForgotPassword(false);
                      setError(null);
                      setSuccessMessage(null);
                    }}
                    className="text-purple-400 hover:text-purple-300 ml-2 font-bold hover:underline"
                  >
                    Back to Login
                  </button>
                </>
              ) : (
                <>
                  {isRegistering ? "Existing user?" : "New to the platform?"}
                  <button onClick={() => setIsRegistering(!isRegistering)} className="text-purple-400 hover:text-purple-300 ml-2 font-bold hover:underline">
                    {isRegistering ? "Log In" : "Register Now"}
                  </button>
                </>
              )}
            </div>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-gray-800"></span></div>
              <div className="relative flex justify-center text-[10px] uppercase font-bold"><span className="bg-[#0e0e12] px-2 text-gray-600">Or</span></div>
            </div>

            <button onClick={onGuest} className="text-gray-500 hover:text-white text-xs font-medium flex items-center justify-center gap-1 mx-auto transition-colors">
              Continue as Guest <ArrowRight size={12} />
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default LoginPage;