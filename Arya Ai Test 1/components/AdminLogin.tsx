import React, { useState } from 'react';
import { Shield, Lock, ChevronRight, Hexagon, User } from 'lucide-react';
import { loginUser, getUserRole, User as FirebaseUser } from '../services/firebase';

interface AdminLoginProps {
    onLogin: (user: FirebaseUser) => void;
}

const AdminLogin: React.FC<AdminLoginProps> = ({ onLogin }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const ALLOWED_ADMINS = ['alen@admin.com', 'ramith@admin.com', 'ajay@admin.com'];

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            // 0. Strict Access Control (Frontend Check)
            if (!ALLOWED_ADMINS.includes(email.toLowerCase())) {
                throw new Error("Access Denied: This email is not authorized for Admin access.");
            }

            // 1. Authenticate with Firebase
            const user = await loginUser(email, password);

            // 2. Check Permissions
            const role = await getUserRole(user.uid);
            if (role === 'admin') {
                onLogin(user);
            } else {
                throw new Error("Access Denied: You do not have administrator privileges.");
            }
        } catch (err: any) {
            console.error(err);
            setError(err.message || "Authentication Failed. Please check your credentials.");
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        if (confirm("This will reset your database connection settings and reload. Continue?")) {
            localStorage.removeItem('firebot_config');
            window.location.reload();
        }
    };

    return (
        <div className="min-h-screen bg-[#050508] flex items-center justify-center p-4 relative overflow-hidden font-sans">
            {/* Animated Background Elements (V2 Style) */}
            <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[120px] animate-pulse delay-1000"></div>

            <div className="relative w-full max-w-md z-10">
                {/* Glassmorphism Card */}
                <div className="bg-gray-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden group">

                    {/* Glowing Top Border */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-700"></div>

                    {/* Branding Section */}
                    <div className="flex flex-col items-center mb-8 relative">
                        <div className="relative mb-4 group-hover:scale-110 transition-transform duration-500">
                            <div className="absolute inset-0 bg-blue-500 blur-3xl opacity-20 rounded-full"></div>
                            <img
                                src="/logo.png"
                                alt="Aarya Admin"
                                className="w-24 h-24 object-contain relative z-10 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]"
                            />
                        </div>
                        <h1 className="text-3xl font-black text-white tracking-tight">Aarya Admin</h1>
                        <div className="h-1 w-8 bg-blue-500 rounded-full mt-3 mb-2 shadow-[0_0_10px_rgba(59,130,246,0.8)]"></div>
                        <p className="text-gray-500 text-xs font-medium uppercase tracking-widest flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span> Secure Gateway
                        </p>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="mb-6 p-4 bg-red-500/10 border-l-2 border-red-500 rounded-r-lg flex items-center gap-3 animate-in slide-in-from-top-2">
                            <Lock size={16} className="text-red-400" />
                            <span className="text-red-400 text-xs font-medium">{error}</span>
                        </div>
                    )}

                    {/* Login Form */}
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-1.5 group/input">
                            <label className="text-[10px] font-bold text-gray-500 uppercase ml-1 transition-colors group-focus-within/input:text-blue-400">Admin Identifier</label>
                            <div className="relative">
                                <User className="absolute left-4 top-3.5 text-gray-600 group-focus-within/input:text-blue-400 transition-colors" size={16} />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-black/20 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white placeholder-gray-600 focus:border-blue-500/50 focus:bg-black/40 focus:ring-1 focus:ring-blue-500/20 outline-none transition-all text-sm"
                                    placeholder="admin@system.com"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5 group/input">
                            <label className="text-[10px] font-bold text-gray-500 uppercase ml-1 transition-colors group-focus-within/input:text-purple-400">Security Key</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-3.5 text-gray-600 group-focus-within/input:text-purple-400 transition-colors" size={16} />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-black/20 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white placeholder-gray-600 focus:border-purple-500/50 focus:bg-black/40 focus:ring-1 focus:ring-purple-500/20 outline-none transition-all text-sm"
                                    placeholder="••••••••••••"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-500/20 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 mt-6"
                        >
                            {loading ? (
                                <span className="animate-pulse text-xs">Verifying Credentials...</span>
                            ) : (
                                <>
                                    Access Dashboard
                                    <ChevronRight size={16} />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-6 text-center">
                        <button
                            onClick={handleReset}
                            className="text-[10px] text-gray-500 hover:text-red-400 transition-colors underline decoration-dotted"
                        >
                            Trouble logging in? Reset Connection
                        </button>
                    </div>

                    <div className="mt-4 text-center border-t border-white/5 pt-4">
                        <p className="text-gray-600 text-[10px] uppercase tracking-wider">
                            Restricted Area • Authorized Personnel Only
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminLogin;
