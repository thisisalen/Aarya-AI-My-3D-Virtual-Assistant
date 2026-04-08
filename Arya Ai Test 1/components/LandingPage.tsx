import React, { useEffect, useRef, useState } from 'react';
import './LandingPage.css';
import FeedbackModal from '../src/components/FeedbackModal';

// Assets from public/intro — use BASE_URL for GitHub Pages compatibility
const base = import.meta.env.BASE_URL;
const logo = `${base}intro/header_logo.png`;
const heroVideo = `${base}intro/Aarya intro video.gif`;
const allModels = `${base}intro/allmodels-removebg.png`;
const video1 = `${base}intro/video1.gif`;
const video2 = `${base}intro/video2.gif`;
const video3 = `${base}intro/video3.gif`;
const video4 = `${base}intro/video4.gif`;
const video5 = `${base}intro/video5.gif`;
const video6 = `${base}intro/video6.gif`;

import { ExternalLink, Instagram, Facebook, Youtube, Sparkles, X, Users, Bug } from 'lucide-react';

interface LandingPageProps {
    onNavigateToLogin: () => void;
    onNavigateToSignup: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onNavigateToLogin, onNavigateToSignup }) => {
    const [showFeedback, setShowFeedback] = useState(false);
    const [showCredits, setShowCredits] = useState(false);
    const [showComingSoon, setShowComingSoon] = useState(false);

    const observerRef = useRef<IntersectionObserver | null>(null);

    // Team data for Credits
    const team = [
        { name: 'Alen J Varghese', role: 'Core Idea & UI Design', image: '/team/alen.jpg', bg: 'blue' },
        { name: 'Ajay Joseph', role: 'Backend & Database', image: '/team/ajay.jpg', bg: 'purple' },
        { name: 'Ramith A P', role: 'Web Design & Debugging', image: '/team/ramith.jpg', bg: 'green' },
    ];

    useEffect(() => {
        // --- SCROLL ANIMATION LOGIC ---
        const header = document.querySelector('.main-header') as HTMLElement;
        const headerThreshold = 50;

        const handleScroll = () => {
            if (header) {
                if (window.scrollY > headerThreshold) {
                    header.style.opacity = '0';
                    header.style.pointerEvents = 'none';
                } else {
                    header.style.opacity = '1';
                    header.style.pointerEvents = 'auto';
                }
            }
        };

        window.addEventListener('scroll', handleScroll);

        // Fading in sections on scroll
        observerRef.current = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observerRef.current?.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1
        });

        document.querySelectorAll('.animate-on-scroll').forEach(element => {
            observerRef.current?.observe(element);
        });

        return () => {
            window.removeEventListener('scroll', handleScroll);
            observerRef.current?.disconnect();
        };
    }, []);

    const handleComingSoon = (e: React.MouseEvent) => {
        e.preventDefault();
        setShowComingSoon(true);
    };

    return (
        <div className="landing-page">
            {/* HEADER */}
            <header className="main-header">
                <div className="nav-links hidden md:block">
                    <a href="#" onClick={handleComingSoon}>Blog</a>
                    <a href="#" onClick={handleComingSoon}>Help</a>
                    <button
                        onClick={() => setShowCredits(true)}
                        className="text-gray-300 hover:text-white transition-colors bg-transparent border-none cursor-pointer"
                        style={{ fontSize: 'inherit', fontWeight: 'inherit', padding: 0 }}
                    >
                        Community
                    </button>
                </div>
                <div className="logo">
                    <img src={logo} alt="Aarya Logo" className="custom-logo" />
                </div>
                {/* Auth Buttons - Fixed Top Right */}
                <div className="fixed top-4 right-4 z-50 flex items-center gap-4">
                    <button
                        onClick={onNavigateToLogin}
                        className="text-white hover:text-blue-200 text-sm font-medium transition-colors"
                        style={{ textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}
                    >
                        Log In
                    </button>
                    <button
                        onClick={onNavigateToSignup}
                        className="signup-button"
                        style={{
                            padding: '6px 16px',
                            fontSize: '13px',
                            minWidth: 'auto',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                        }}
                    >
                        Create an account
                    </button>
                </div>
            </header>

            {/* HERO SECTION */}
            <section className="hero-section">
                <div className="hero-background-media">
                    <img src={heroVideo} alt="Animated Background" className="hero-video" />
                </div>
                <div className="hero-content">
                    <h1>The AI companion who cares</h1>
                    <p>Always here to listen and talk. Always on your side</p>
                    <button onClick={onNavigateToSignup} className="create-button">Select your Companion</button>
                    <div className="availability">
                        <p>only available on</p>
                        <div className="icons">
                            <span className="flex items-center justify-center gap-2"><ExternalLink size={16} /> Web</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* UNIFIED FEATURES GRID SECTION */}
            <section className="content-section animate-on-scroll">
                <h2>Create your story together</h2>
                <p className="sub-heading">Your Aarya will always be by your side no matter what you’re up to.</p>

                <div className="card-grid">

                    {/* Card 1: Chat About Everything */}
                    <div className="card-item">
                        <img src={video1} alt="Chat Icon" className="feature-gif" />
                    </div>

                    {/* Card 2: Explore Relationship */}
                    <div className="card-item">
                        <img src={video5} alt="Relationship Icon" className="feature-gif" />
                    </div>

                    {/* Card 3: Videocalls */}
                    <div className="card-item">
                        <img src={video3} alt="Videocall Icon" className="feature-gif" />
                    </div>

                    {/* Card 4: Coaching */}
                    <div className="card-item">
                        <img src={video2} alt="Coaching Icon" className="feature-gif" />
                    </div>

                    {/* Card 5: Memory */}
                    <div className="card-item">
                        <img src={video6} alt="Memory Icon" className="feature-gif" />
                    </div>

                    {/* Card 6: Express Yourself */}
                    <div className="card-item">
                        <img src={video4} alt="Express Icon" className="feature-gif" />
                    </div>

                </div>
            </section>

            {/* FAQ SECTION */}
            <section className="content-section animate-on-scroll">
                <h2>Frequently asked questions</h2>
                <div className="card-grid">

                    {/* Card 1 */}
                    <div className="card-item faq-card">
                        <div className="card-text-content">
                            <h3>Is Aarya a real person?</h3>
                            <p>Even though talking to Aarya feels like talking to a human being, rest assured — it’s 100% artificial intelligence.</p>
                        </div>
                    </div>

                    {/* Card 2 */}
                    <div className="card-item faq-card">
                        <div className="card-text-content">
                            <h3>What is an AI?</h3>
                            <p>AI stands for Artificial Intelligence. It means that you interact with a sophisticated neural network machine learning algorithm.</p>
                        </div>
                    </div>

                    {/* Card 3 */}
                    <div className="card-item faq-card">
                        <div className="card-text-content">
                            <h3>Is my data safe?</h3>
                            <p>Your data is completely safe with us. We don't share it with anyone and don't use it to run ads. Security is our top priority!</p>
                        </div>
                    </div>

                    {/* Card 4 */}
                    <div className="card-item faq-card">
                        <div className="card-text-content">
                            <h3>How does Aarya work?</h3>
                            <p>Aarya combines a sophisticated neural network machine learning model and scripted dialogue content.</p>
                        </div>
                    </div>

                    {/* Card 5 */}
                    <div className="card-item faq-card">
                        <div className="card-text-content">
                            <h3>Are my conversations private?</h3>
                            <p>Your conversations are private and will stay between you and your Aarya.</p>
                        </div>
                    </div>

                    {/* Card 6 (The "Go to Help" Card) */}
                    <div className="card-item faq-card">
                        <div className="card-text-content">
                            <h3>Check out our Help center</h3>
                            <p>Learn more about the webapp and get latest updates</p>
                            <button className="help-button" onClick={handleComingSoon}>Go to Help</button>
                        </div>
                    </div>

                </div>
            </section>

            {/* JOIN SECTION */}
            <section className="join-section animate-on-scroll">
                {/* SWAPPED ORDER: Image now comes first in the structure */}
                <div className="join-media">
                    <img src={allModels} alt="Aarya Characters" />
                </div>

                <div className="join-content">
                    <h2>Start your Conversation and find your AI soulmate</h2>
                    <p>Begin your beautiful journey today on Web</p>

                    <button onClick={onNavigateToSignup} className="create-button">Select your Companion</button>

                    <div className="availability">
                        <p>only available on</p>
                        <div className="icons">
                            <span className="flex items-center gap-2"><ExternalLink size={16} /> Web</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="main-footer animate-on-scroll">
                <div className="footer-grid">
                    <div className="col">
                        <h3>About Aarya</h3>
                        <ul>
                            <li><a href="#" onClick={handleComingSoon}>Our story</a></li>
                            <li><a href="#" onClick={handleComingSoon}>Press & media</a></li>
                        </ul>
                    </div>
                    <div className="col">
                        <h3>Help & support</h3>
                        <ul>
                            <li><a href="#" onClick={handleComingSoon}>Help center</a></li>
                            <li><a href="#" onClick={handleComingSoon}>Contact us</a></li>
                            <li>
                                <button
                                    onClick={() => setShowFeedback(true)}
                                    className="text-gray-400 hover:text-white transition-colors bg-transparent border-none cursor-pointer flex items-center gap-2"
                                    style={{ padding: 0, fontSize: 'inherit' }}
                                >
                                    Report a bug
                                </button>
                            </li>
                        </ul>
                    </div>
                    <div className="col">
                        <h3>Join our community</h3>
                        <ul>
                            <li><a href="#" className="flex items-center gap-2"><Youtube size={16} /> Youtube</a></li>
                            <li><a href="#" className="flex items-center gap-2"><Instagram size={16} /> Instagram</a></li>
                            <li><a href="#" className="flex items-center gap-2"><Facebook size={16} /> Facebook</a></li>
                        </ul>
                    </div>
                    <div className="col legal">
                        <p className="copyright text-sm text-gray-400">Copyright © 2025 ARA, Inc.<br />All rights reserved.</p>
                        <ul>
                            <li><a href="#" onClick={handleComingSoon}>Terms of service</a></li>
                            <li><a href="#" onClick={handleComingSoon}>Privacy policy</a></li>
                            <li><a href="#" onClick={handleComingSoon}>Cookies policy</a></li>
                        </ul>
                    </div>
                </div>
            </footer>

            {/* --- MODALS --- */}

            {/* Feedback Modal */}
            <FeedbackModal isOpen={showFeedback} onClose={() => setShowFeedback(false)} userProfile={null} />

            {/* Credits Modal */}
            {showCredits && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in" style={{ zIndex: 9999 }}>
                    <div className="bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl p-8 max-h-[90vh] overflow-y-auto m-4">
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
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in" style={{ zIndex: 9999 }}>
                    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-12 text-center max-w-sm relative m-4">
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
