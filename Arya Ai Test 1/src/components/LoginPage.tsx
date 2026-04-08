
import React, { useState } from 'react';
import { User, Lock, Mail, ChevronRight, AlertCircle, Loader, KeyRound } from 'lucide-react';
import { loginUser, registerUser, resetPassword, User as FireUser } from '../services/firebase';

interface LoginPageProps {
    onLogin: (user: FireUser, isAdmin: boolean) => void;
    onGuest: () => void;
    connectionStatus: 'idle' | 'connected' | 'error';
    initialMode?: 'login' | 'signup';
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin, onGuest, connectionStatus, initialMode = 'login' }) => {
    const [isLogin, setIsLogin] = useState(initialMode === 'login');
    const [isForgotPassword, setIsForgotPassword] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setSuccessMessage(null);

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
                let user: FireUser;
                if (isLogin) {
                    user = await loginUser(email, password);
                } else {
                    user = await registerUser(email, password, name);
                }

                // Determine if admin (mock logic, or based on specific email)
                const isAdmin = user.email ? user.email.includes('admin') : false;
                onLogin(user, isAdmin);
            }
        } catch (err: any) {
            setError(err.message || "Authentication failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background Ambience */}
            <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-purple-900/20 rounded-full blur-[120px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-900/20 rounded-full blur-[120px]" />

            <div className="w-full max-w-md bg-gray-900/80 backdrop-blur-xl border border-gray-800 rounded-2xl shadow-2xl p-8 z-10 transition-all duration-500">

                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-red-500">
                        HELLO WORLD DEBUG
                    </h1>
                    <p className="text-gray-400 text-sm">Your Virtual AI Companion</p>
                </div>

                {error && (
                    <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2 text-red-400 text-xs">
                        <AlertCircle size={16} />
                        {error}
                    </div>
                )}

                {successMessage && (
                    <div className="mb-6 p-3 bg-green-500/10 border border-green-500/20 rounded-lg flex items-center gap-2 text-green-400 text-xs">
                        <KeyRound size={16} />
                        {successMessage}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {!isLogin && !isForgotPassword && (
                        <div className="relative group">
                            <User className="absolute left-3 top-3 text-gray-500 group-focus-within:text-blue-400 transition-colors" size={18} />
                            <input
                                type="text"
                                placeholder="Display Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-500 focus:border-blue-500 focus:bg-gray-800 outline-none transition-all"
                                required={!isLogin}
                            />
                        </div>
                    )}

                    <div className="relative group">
                        <Mail className="absolute left-3 top-3 text-gray-500 group-focus-within:text-blue-400 transition-colors" size={18} />
                        <input
                            type="email"
                            placeholder="Email Address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full bg-gray-800/50 border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-500 focus:border-blue-500 focus:bg-gray-800 outline-none transition-all"
                            required
                        />
                    </div>

                    {!isForgotPassword && (
                        <div className="relative group">
                            <Lock className="absolute left-3 top-3 text-gray-500 group-focus-within:text-blue-400 transition-colors" size={18} />
                            <input
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-500 focus:border-blue-500 focus:bg-gray-800 outline-none transition-all"
                                required
                            />
                        </div>
                    )}



                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium py-3 rounded-xl shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 transition-all mt-2"
                    >
                        {loading ? <Loader className="animate-spin" size={20} /> :
                            isForgotPassword ? 'Send Reset Email' :
                                (isLogin ? 'Sign In' : 'Create Account')
                        }
                    </button>
                </form>

                {isLogin && !isForgotPassword && (
                    <div className="text-center mt-3">
                        <button
                            type="button"
                            onClick={() => {
                                setIsForgotPassword(true);
                                setError(null);
                                setPassword('');
                            }}
                            className="text-blue-400 hover:text-blue-300 text-sm font-medium transition-colors underline decoration-dotted"
                        >
                            Forgot Password?
                        </button>
                    </div>
                )}

                <div className="my-6 flex items-center gap-3">
                    <div className="h-px flex-1 bg-gray-800" />
                    <span className="text-gray-600 text-xs uppercase">Or continue with</span>
                    <div className="h-px flex-1 bg-gray-800" />
                </div>

                <button
                    onClick={onGuest}
                    className="w-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium py-3 rounded-xl border border-gray-700 flex items-center justify-center gap-2 transition-all"
                >
                    Guest Access <ChevronRight size={16} />
                </button>

                <div className="mt-8 text-center">
                    <p className="text-gray-500 text-sm">
                        {isForgotPassword ? (
                            <>
                                Remember your password?{' '}
                                <button
                                    onClick={() => {
                                        setIsForgotPassword(false);
                                        setError(null);
                                        setSuccessMessage(null);
                                    }}
                                    className="text-blue-400 hover:text-blue-300 font-medium transition-colors"
                                >
                                    Back to Sign in
                                </button>
                            </>
                        ) : (
                            <>
                                {isLogin ? "Don't have an account? " : "Already have an account? "}
                                <button
                                    onClick={() => {
                                        setIsLogin(!isLogin);
                                        setError(null);
                                    }}
                                    className="text-blue-400 hover:text-blue-300 font-medium transition-colors"
                                >
                                    {isLogin ? 'Sign up' : 'Sign in'}
                                </button>
                            </>
                        )}
                    </p>
                </div>

                {connectionStatus === 'error' && (
                    <div className="mt-4 text-center text-[10px] text-red-500/70">
                        Firebase Connection Error - Running in Offline/Mock Mode
                    </div>
                )}

            </div>
        </div>
    );
};

export default LoginPage;
