import React, { useState } from 'react';
import { Sparkles, MessageCircle, ArrowRight, Bug, Users, HelpCircle, BookOpen, X, Globe, Terminal } from 'lucide-react';
import FeedbackModal from './FeedbackModal';

interface LandingPageProps {
    onNavigateToLogin: () => void;
    onNavigateToSignup: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onNavigateToLogin, onNavigateToSignup }) => {
    const [showFeedback, setShowFeedback] = useState(false);
    const [showCredits, setShowCredits] = useState(false);
    const [showComingSoon, setShowComingSoon] = useState(false);

    // Mock team data
    const team = [
        { name: 'Alen J Varghese', role: 'Core Idea & UI Design', image: '/team/alen.jpg', bg: 'blue' },
        { name: 'Ajay Joseph', role: 'Backend & Database', image: '/team/ajay.jpg', bg: 'purple' },
        { name: 'Ramith A P', role: 'Web Design & Debugging', image: '/team/ramith.jpg', bg: 'green' },
    ];

    return (
        <div className="min-h-screen bg-[conic-gradient(at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-purple-900 to-slate-900 flex flex-col relative overflow-hidden font-sans text-gray-100">

            {/* Background Elements */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-purple-500/30 rounded-full blur-[120px] animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-500/30 rounded-full blur-[120px] animate-pulse delay-1000" />
            </div>

            {/* Header */}
            <header className="relative z-20 px-6 py-6 md:px-12 flex justify-between items-center backdrop-blur-sm bg-white/5 border-b border-white/5">
                <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
                        Aarya
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-bold tracking-wider uppercase border border-blue-500/30">
                        Beta
                    </span>
                </div>

                <nav className="flex items-center gap-6">
                    <button
                        onClick={() => setShowComingSoon(true)}
                        className="text-sm font-medium text-gray-300 hover:text-white transition-colors flex items-center gap-2"
                    >
                        Blog
                    </button>
                    <button
                        onClick={() => setShowComingSoon(true)}
                        className="text-sm font-medium text-gray-300 hover:text-white transition-colors flex items-center gap-2"
                    >
                        Help
                    </button>
                    <button
                        onClick={() => setShowCredits(true)}
                        className="text-sm font-medium text-gray-300 hover:text-blue-400 transition-colors flex items-center gap-2"
                    >
                        Community
                    </button>
                </nav>
            </header>

            {/* Main Content */}
            <div className="flex-1 flex flex-col items-center justify-center p-4 relative z-10">
                <div className="relative z-10 p-1 bg-gradient-to-br from-white/10 to-white/5 rounded-3xl backdrop-blur-xl border border-white/10 shadow-2xl max-w-5xl w-full">
                    <div className="bg-gray-950/80 rounded-[22px] p-8 md:p-16 flex flex-col md:flex-row items-center gap-12">

                        {/* Left Side - Text */}
                        <div className="flex-1 text-center md:text-left space-y-8">
                            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-full animate-fade-in-up">
                                <Sparkles size={14} className="text-blue-400" />
                                <span className="text-xs font-semibold text-blue-400 tracking-wide uppercase">Next Gen AI Companion</span>
                            </div>

                            <h1 className="text-4xl md:text-6xl font-bold text-white tracking-tight leading-tight">
                                Meet <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">Aarya</span>
                            </h1>

                            <p className="text-gray-400 text-lg leading-relaxed max-w-lg mx-auto md:mx-0">
                                Your intelligent, empathetic, and interactive 3D virtual companion. Experience conversations that feel truly real with advanced emotional intelligence.
                            </p>

                            <div className="flex flex-col sm:flex-row gap-4 pt-4 justify-center md:justify-start">
                                <button
                                    onClick={onNavigateToLogin}
                                    className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white rounded-xl font-semibold shadow-lg shadow-blue-500/25 transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
                                >
                                    Login
                                    <ArrowRight size={18} />
                                </button>

                                <button
                                    onClick={onNavigateToSignup}
                                    className="px-8 py-4 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl font-semibold backdrop-blur-sm transition-all transform hover:scale-[1.02] active:scale-[0.98]"
                                >
                                    Create Account
                                </button>
                            </div>
                        </div>

                        {/* Right Side - Visual/Hero */}
                        <div className="flex-1 relative w-full flex justify-center">
                            <div className="relative w-full aspect-square max-w-md">
                                {/* Decorative Rings */}
                                <div className="absolute inset-0 border border-blue-500/30 rounded-full animate-[spin_10s_linear_infinite]" />
                                <div className="absolute inset-8 border border-purple-500/30 rounded-full animate-[spin_15s_linear_infinite_reverse]" />

                                {/* Central Glow */}
                                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse" />

                                {/* Abstract 3D Representation */}
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="w-48 h-48 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl rotate-12 shadow-[0_0_80px_rgba(124,58,237,0.4)] flex items-center justify-center transform transition-transform hover:rotate-6 duration-700">
                                        <div className="w-40 h-40 bg-gray-950 rounded-xl flex items-center justify-center border border-white/10">
                                            <span className="text-6xl animate-bounce" style={{ animationDuration: '3s' }}>🤖</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            {/* Footer */}
            <footer className="relative z-20 py-8 text-center text-sm text-gray-500 space-y-4">
                <div className="flex justify-center gap-6">
                    <button
                        onClick={() => setShowFeedback(true)}
                        className="flex items-center gap-2 hover:text-white transition-colors"
                    >
                        <Bug size={14} />
                        Report a Bug
                    </button>
                    <a href="#" className="hover:text-white transition-colors">Terms</a>
                    <a href="#" className="hover:text-white transition-colors">Privacy</a>
                </div>
                <p>© 2026 Aarya AI. All rights reserved.</p>
            </footer>

            {/* Modals */}
            <FeedbackModal isOpen={showFeedback} onClose={() => setShowFeedback(false)} userProfile={null} />

            {/* Credits Modal */}
            {showCredits && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl p-8 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                                <Users className="text-blue-400" />
                                Community & Credits
                            </h2>
                            <button onClick={() => setShowCredits(false)} className="text-gray-500 hover:text-white transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {team.map((member, index) => (
                                <div key={index} className="bg-black/20 border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all flex flex-col items-center text-center group">
                                    <div className={`w-32 h-32 rounded-full overflow-hidden mb-4 border-4 border-${member.bg}-500/20 group-hover:border-${member.bg}-500/50 transition-all`}>
                                        <img
                                            src={member.image}
                                            alt={member.name}
                                            className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-duration-500"
                                            onError={(e) => {
                                                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${member.name.replace(/ /g, '+')}&background=random`;
                                            }}
                                        />
                                    </div>
                                    <h3 className="text-xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">{member.name}</h3>
                                    <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">{member.role}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Coming Soon Modal */}
            {showComingSoon && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-12 text-center max-w-sm relative">
                        <button
                            onClick={() => setShowComingSoon(false)}
                            className="absolute top-4 right-4 text-gray-500 hover:text-white"
                        >
                            <X size={20} />
                        </button>
                        <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Sparkles size={32} className="text-blue-400" />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">Coming Soon</h3>
                        <p className="text-gray-400">
                            We're working hard to bring this feature to life. Stay tuned for updates!
                        </p>
                        <button
                            onClick={() => setShowComingSoon(false)}
                            className="mt-6 px-6 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-sm font-medium transition-colors"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

        </div>
    );
};

export default LandingPage;
