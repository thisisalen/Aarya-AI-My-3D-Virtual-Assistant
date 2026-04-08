import React, { useState, useEffect } from 'react';
import { Settings, Database, MessageCircle, LayoutGrid, LogOut, Sparkles, Users, MessageCircleHeart, Menu, X, MessageSquare } from 'lucide-react';
import ChatInterface from './components/ChatInterfaceV3';
import TrainingPanel from './components/TrainingPanel';
import SettingsModal from './components/SettingsModal';
import FeedbackModal from './components/FeedbackModal';
import LoginPage from './components/LoginPage';
import Experience from './components/Experience';
import LandingPage from './components/LandingPage';
import { Message, FirebaseConfig, KnowledgeEntry, UserProfile, EmotionState } from './types';
import { initFirebase, subscribeToKnowledgeBase, subscribeToAuth, logoutAdmin, User } from './services/firebase';
import { findBestResponse, getRandomDefaultResponse } from './services/botBrain';
import { getGeminiResponse, detectEmotion } from './services/gemini';

const LOCAL_STORAGE_PROFILE_KEY = 'firebot_profile';
const LOCAL_STORAGE_ROLE_KEY = 'firebot_role';

const App: React.FC = () => {
  // View State
  const [activeTab, setActiveTab] = useState<'chat' | 'train'>('chat');
  const [showSettings, setShowSettings] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isChatDrawerOpen, setIsChatDrawerOpen] = useState(false);

  // HMR Trigger
  useEffect(() => { console.log("System v3.1 Loaded - Camera/Voice Fixed"); }, []);
  const [isGuest, setIsGuest] = useState(false);

  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Chat State
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);

  // Avatar State
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState('neutral');

  // User Profile State
  const [userProfile, setUserProfile] = useState<UserProfile>({
    displayName: 'Guest User',
    themeColor: 'purple',
    language: 'en',
    autoSpeak: true,
    selectedModel: 'merlin'
  });

  const MODELS = {
    merlin: '/models/Merlin.glb',
    aarya: '/models/Aarya.glb',
    diya: '/models/Diya.glb',
    priya: '/models/Diya.glb'
  };

  // Knowledge Base State
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeEntry[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connected' | 'error'>('idle');
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Initialization
  useEffect(() => {
    // 1. Initialize Configuration from Environment Variables
    const env = (import.meta as any).env || {};

    const envFirebaseConfig: FirebaseConfig = {
      apiKey: env.VITE_FIREBASE_API_KEY || 'mock',
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
      projectId: env.VITE_FIREBASE_PROJECT_ID || '',
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
      appId: env.VITE_FIREBASE_APP_ID || ''
    };

    // 2. Initialize Services
    handleFirebaseConnection(envFirebaseConfig);

    // 3. Load Saved User Profile
    const savedProfile = localStorage.getItem(LOCAL_STORAGE_PROFILE_KEY);
    if (savedProfile) {
      try {
        setUserProfile(JSON.parse(savedProfile));
      } catch (e) { }
    }

    // 4. Load Role Persistence
    const savedRole = localStorage.getItem(LOCAL_STORAGE_ROLE_KEY);
    if (savedRole === 'admin') setIsAdmin(true);

    // FORCE CLOSE CHAT ON MOUNT & DEBUG
    setIsChatDrawerOpen(false);
    setActiveTab('chat');
    console.log("FORCE CLOSE: Mobile Chat set to false, Tab set to chat on mount");
  }, []);

  const handleFirebaseConnection = (config: FirebaseConfig) => {
    setConnectionStatus('idle');
    setConnectionError(null);
    const success = initFirebase(config);

    if (success) {
      const unsubscribeDB = subscribeToKnowledgeBase(
        (data) => {
          setKnowledgeBase(data);
          setConnectionStatus('connected');
          setConnectionError(null);
        },
        (err) => {
          console.error("Subscription error:", err);
          setConnectionStatus('error');
          setConnectionError(err.message);
        }
      );

      const unsubscribeAuth = subscribeToAuth((currentUser) => {
        setUser(currentUser);
        if (!currentUser) {
          setIsAdmin(false);
          localStorage.removeItem(LOCAL_STORAGE_ROLE_KEY);
        } else {
          if (currentUser.displayName) {
            setUserProfile(prev => ({ ...prev, displayName: currentUser.displayName! }));
          }
        }
      });

      return () => {
        unsubscribeDB();
        unsubscribeAuth();
      };
    } else {
      if (config.apiKey !== 'mock') {
        setConnectionStatus('error');
        setConnectionError("Failed to initialize Firebase. Check environment variables.");
      }
    }
  };

  const handleLoginSuccess = (authUser: User, adminRole: boolean) => {
    setUser(authUser);
    setIsAdmin(adminRole);
    setIsGuest(false);
    localStorage.setItem(LOCAL_STORAGE_ROLE_KEY, adminRole ? 'admin' : 'user');

    if (adminRole) setActiveTab('train');
    else setActiveTab('chat');
  };

  const handleGuestAccess = () => {
    setIsGuest(true);
    setUser(null);
    setIsAdmin(false);
    setActiveTab('chat');
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setIsGuest(false);
    setIsAdmin(false);
    setUser(null);
    localStorage.removeItem(LOCAL_STORAGE_ROLE_KEY);
  };

  const saveProfile = (profile: UserProfile, avatarFile: File | null) => {
    localStorage.setItem(LOCAL_STORAGE_PROFILE_KEY, JSON.stringify(profile));
    setUserProfile(profile);
  };

  // --- Voice / TTS Logic ---
  const speak = (text: string) => {
    if (!userProfile.autoSpeak) return;

    // Cancel previous speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    // Select Voice
    const voices = window.speechSynthesis.getVoices();
    // Try to find a female voice or specific one
    const preferredVoice = voices.find(v => v.name.includes("Female") || v.name.includes("Google US English") || v.name.includes("Samantha"));
    if (preferredVoice) utterance.voice = preferredVoice;

    utterance.pitch = 1.1; // Slightly higher pitch for female character often sounds better
    utterance.rate = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const processResponseForEmotion = (fullText: string): { cleanText: string, emotion: string } => {
    let cleanText = fullText;
    let emotion = 'neutral';

    // 1. Explicit Tag Detection (Highest Priority)
    if (fullText.includes('[HAPPY]')) { emotion = 'happy'; cleanText = cleanText.replace('[HAPPY]', ''); }
    else if (fullText.includes('[LAUGH]')) { emotion = 'laughing'; cleanText = cleanText.replace('[LAUGH]', ''); }
    else if (fullText.includes('[SAD]')) { emotion = 'sad'; cleanText = cleanText.replace('[SAD]', ''); }
    else if (fullText.includes('[ANGRY]')) { emotion = 'angry'; cleanText = cleanText.replace('[ANGRY]', ''); }
    else if (fullText.includes('[SURPRISED]')) { emotion = 'surprised'; cleanText = cleanText.replace('[SURPRISED]', ''); }
    else if (fullText.includes('[FEAR]')) { emotion = 'fear'; cleanText = cleanText.replace('[FEAR]', ''); }
    else if (fullText.includes('[DANCE]')) { emotion = 'dancing'; cleanText = cleanText.replace('[DANCE]', ''); }
    else if (fullText.includes('[CONCERNED]')) { emotion = 'sad'; cleanText = cleanText.replace('[CONCERNED]', ''); }

    // 2. Fallback: Keyword Detection (Implied Emotion)
    // If no explicit tag was found, try to guess based on keywords in the text
    else {
      const lowerText = fullText.toLowerCase();
      if (lowerText.includes('happy') || lowerText.includes('great') || lowerText.includes('love') || lowerText.includes('wonderful')) {
        emotion = 'happy';
      } else if (lowerText.includes('sad') || lowerText.includes('sorry') || lowerText.includes('crying') || lowerText.includes('miss you')) {
        emotion = 'sad';
      } else if (lowerText.includes('angry') || lowerText.includes('mad') || lowerText.includes('hate') || lowerText.includes('furious')) {
        emotion = 'angry';
      } else if (lowerText.includes('haha') || lowerText.includes('lol') || lowerText.includes('funny')) {
        emotion = 'laughing';
      } else if (lowerText.includes('wow') || lowerText.includes('amazing')) {
        emotion = 'surprised';
      }
    }

    return { cleanText: cleanText.trim(), emotion };
  };

  const handleUserMessage = async (text: string) => {
    const userMsg: Message = { id: Date.now().toString(), text, sender: 'user', timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);
    setCurrentEmotion('neutral');

    const localMatch = findBestResponse(text, knowledgeBase);

    if (localMatch) {
      setTimeout(() => {
        const { cleanText, emotion } = processResponseForEmotion(localMatch);
        const botMsg: Message = { id: (Date.now() + 1).toString(), text: cleanText, sender: 'bot', timestamp: Date.now() };

        setMessages(prev => [...prev, botMsg]);
        setCurrentEmotion(emotion);
        speak(cleanText);
        setIsTyping(false);
      }, 600);
    } else {
      try {
        const rawResponse = await getGeminiResponse(text, messages);
        const { cleanText, emotion } = processResponseForEmotion(rawResponse);

        const botMsg: Message = { id: (Date.now() + 1).toString(), text: cleanText, sender: 'bot', timestamp: Date.now() };
        setMessages(prev => [...prev, botMsg]);
        setCurrentEmotion(emotion);
        speak(cleanText);

      } catch (error) {
        const botMsg: Message = { id: (Date.now() + 1).toString(), text: getRandomDefaultResponse(), sender: 'bot', timestamp: Date.now() };
        setMessages(prev => [...prev, botMsg]);
        speak(botMsg.text);
      } finally {
        setIsTyping(false);
      }
    }
  };

  const handleEmotionAnalysis = async (imageBase64: string) => {
    const userMsg: Message = { id: Date.now().toString(), text: "📷 [Scanning my facial expression...]", sender: 'user', timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const rawResponse = await detectEmotion(imageBase64);
      const { cleanText, emotion } = processResponseForEmotion(rawResponse);

      const botMsg: Message = { id: (Date.now() + 1).toString(), text: cleanText, sender: 'bot', timestamp: Date.now() };
      setMessages(prev => [...prev, botMsg]);
      setCurrentEmotion(emotion);
      speak(cleanText);

    } catch (error) {
      const botMsg: Message = { id: (Date.now() + 1).toString(), text: "I'm sorry, I couldn't process the image correctly.", sender: 'bot', timestamp: Date.now() };
      setMessages(prev => [...prev, botMsg]);
      speak(botMsg.text);
    } finally {
      setIsTyping(false);
    }
  };

  const handleModelToggle = () => {
    const modelKeys = Object.keys(MODELS) as Array<keyof typeof MODELS>;
    const currentIndex = modelKeys.indexOf(userProfile.selectedModel || 'merlin');
    const nextIndex = (currentIndex + 1) % modelKeys.length;
    const nextModel = modelKeys[nextIndex];

    const newProfile = { ...userProfile, selectedModel: nextModel };
    saveProfile(newProfile, null);

    // Announce the change
    speak(`Switched to ${nextModel}`);
  };

  // ... (imports will be handled by auto-import or manual if needed, but here we replace the render block)

  // ... (inside App component)

  // Navigation State
  const [showLanding, setShowLanding] = useState(true);
  const [initialAuthMode, setInitialAuthMode] = useState<'login' | 'signup'>('login');

  console.log("DEBUG: App Render", { showLanding, user, isGuest, isAdmin });


  // ... (other state)

  const handleNavigateToLogin = () => {
    setInitialAuthMode('login');
    setShowLanding(false);
  };

  const handleNavigateToSignup = () => {
    setInitialAuthMode('signup');
    setShowLanding(false);
  };


  // --- RENDER ---
  if (showLanding && !user && !isGuest) {
    return (
      <LandingPage
        onNavigateToLogin={handleNavigateToLogin}
        onNavigateToSignup={handleNavigateToSignup}
      />
    );
  }

  if (!user && !isGuest) {
    return (
      <LoginPage
        onLogin={handleLoginSuccess}
        onGuest={handleGuestAccess}
        connectionStatus={connectionStatus}
        initialMode={initialAuthMode}
      />
    );
  }

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 font-sans overflow-hidden">

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 2xl:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Chat Overlay */}
      {isChatDrawerOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsChatDrawerOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-20 bg-gray-950 border-r border-gray-800 items-center py-6 gap-6 transition-transform duration-300 ease-in-out
        2xl:flex 2xl:flex-col 2xl:relative 2xl:translate-x-0
        ${isMobileMenuOpen ? 'translate-x-0 flex flex-col' : '-translate-x-full hidden'}
      `}>
        <div className="flex flex-col gap-4">
          {/* Mobile Close Button */}
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="2xl:hidden p-2 text-gray-500 hover:text-white"
          >
            <X size={24} />
          </button>

          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-900/30 mb-2">
            <LayoutGrid size={20} className="text-white" />
          </div>
        </div>

        <nav className="flex flex-col gap-4 w-full px-2">
          <button
            onClick={() => {
              setActiveTab('chat');
              setIsChatDrawerOpen(!isChatDrawerOpen);
              // Only close menu if on mobile (width check or just leave it open if it's side-by-side)
              if (window.innerWidth < 1280) setIsMobileMenuOpen(false);
            }}
            className={`p-3 rounded-xl transition-all duration-300 flex flex-col items-center gap-1 group ${activeTab === 'chat' && isChatDrawerOpen ? 'bg-gray-800 text-blue-400' : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
              }`}
          >
            <MessageCircle size={24} />
            <span className="text-[10px] font-medium">Chat</span>
          </button>

          <button
            onClick={handleModelToggle}
            className="p-3 rounded-xl transition-all duration-300 flex flex-col items-center gap-1 group text-gray-500 hover:text-gray-300 hover:bg-gray-800/50"
            title="Switch Avatar Model"
          >
            <Users size={24} />
            <span className="text-[10px] font-medium">Swap</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => { setActiveTab('train'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl transition-all duration-300 flex flex-col items-center gap-1 group ${activeTab === 'train' ? 'bg-gray-800 text-blue-400' : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
                }`}
            >
              <Database size={24} />
              <span className="text-[10px] font-medium">Train</span>
            </button>
          )}
        </nav>

        <div className="mt-auto flex flex-col gap-4 w-full px-2">
          <button
            onClick={() => setShowFeedback(true)}
            className="p-3 rounded-xl transition-all duration-300 text-gray-500 hover:text-blue-400 hover:bg-blue-900/10 flex flex-col items-center gap-1"
            title="Send Feedback"
          >
            <MessageCircleHeart size={20} />
          </button>

          <button
            onClick={handleLogout}
            className="p-3 rounded-xl transition-all duration-300 text-gray-500 hover:text-red-400 hover:bg-red-900/10 flex flex-col items-center gap-1"
            title="Logout"
          >
            <LogOut size={20} />
          </button>

          <button
            onClick={() => setShowSettings(true)}
            className="p-3 rounded-xl transition-all duration-300 text-gray-500 hover:text-gray-100 hover:bg-gray-800/50 flex flex-col items-center gap-1"
            title="Settings"
          >
            <Settings size={24} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative w-full h-full">
        {/* Header */}
        <header className="h-16 bg-gray-900/90 backdrop-blur border-b border-gray-800 flex items-center px-6 justify-between absolute top-0 left-0 right-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="2xl:hidden p-2 text-gray-400 hover:text-white"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              Aarya <span className="text-blue-500">AI</span>
              <Sparkles size={14} className="text-yellow-500 animate-pulse" />
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {/* Mobile Chat Toggle */}
            <button
              onClick={() => setIsChatDrawerOpen(!isChatDrawerOpen)}
              className={`2xl:hidden p-2 rounded-full transition-colors ${isChatDrawerOpen ? 'text-blue-400 bg-blue-900/20' : 'text-gray-400 hover:text-white'}`}
            >
              <MessageSquare size={24} />
            </button>

            {isAdmin ? (
              <div className="flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="text-xs font-medium text-blue-400">Admin Console</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1 bg-purple-500/10 border border-purple-500/20 rounded-full">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span className="text-xs font-medium text-purple-400">
                  {user ? user.displayName || user.email : "Guest Session"}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Dynamic View */}
        <div className="flex-1 relative flex flex-row min-h-0 pt-16">
          {/* Left/Main Column - Avatar & 3D Scene */}
          <div className={`absolute inset-0 2xl:relative 2xl:flex-1 bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 ${activeTab === 'train' ? 'hidden 2xl:block' : 'block'}`}>
            <Experience
              key={userProfile.selectedModel}
              currentEmotion={currentEmotion}
              isSpeaking={isSpeaking}
              modelUrl={MODELS[userProfile.selectedModel || 'merlin']}
            />
          </div>

          {/* Floating Status Indicator for Avatar - Mobile Position Fix */}
          <div className={`
             absolute left-1/2 transform -translate-x-1/2 flex items-center gap-2 px-4 py-2 bg-black/40 backdrop-blur-md rounded-full border border-white/10 z-10 transition-all duration-300
             bottom-[80px] md:bottom-6
             ${isSpeaking ? 'opacity-100' : 'opacity-70'}
             ${isChatDrawerOpen ? 'opacity-0 pointer-events-none' : ''}
           `}>
            {isSpeaking ? (
              <div className="flex gap-1 items-center">
                <span className="w-1 h-3 bg-green-400 animate-pulse rounded-full" />
                <span className="w-1 h-5 bg-green-400 animate-pulse delay-75 rounded-full" />
                <span className="w-1 h-3 bg-green-400 animate-pulse delay-150 rounded-full" />
                <span className="text-xs text-green-300 font-medium ml-2">Speaking...</span>
              </div>
            ) : (
              <div className="flex gap-1 items-center">
                <span className="w-2 h-2 bg-blue-400 rounded-full animate-ping" />
                <span className="text-xs text-blue-300 font-medium ml-2">Listening & Waiting</span>
              </div>
            )}
          </div>

          {/* Right Column - Chat Interface (Drawer) - Fully Toggleable on All Screens */}
          {((isChatDrawerOpen && activeTab === 'chat') || activeTab === 'train') && (
            <div className={`
                  ${activeTab === 'train' ? 'w-full' : 'fixed top-16 right-0 bottom-0 w-[85%] max-w-[400px] md:w-[450px]'}
                  bg-transparent
                  transition-transform duration-300 ease-in-out z-50
                  flex flex-col translate-x-0
              `}>
              <div className="flex-1 w-full h-full pointer-events-auto">
                {activeTab === 'chat' ? (
                  <ChatInterface
                    messages={messages}
                    onSendMessage={handleUserMessage}
                    onAnalyzeEmotion={handleEmotionAnalysis}
                    isTyping={isTyping}
                    userProfile={userProfile}
                  />
                ) : (
                  <div className="h-full overflow-hidden p-4 bg-gray-900/95 backdrop-blur-md">
                    <TrainingPanel
                      entries={knowledgeBase}
                      isConnected={connectionStatus === 'connected'}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        onSaveProfile={saveProfile}
        userProfile={userProfile}
      />

      <FeedbackModal
        isOpen={showFeedback}
        onClose={() => setShowFeedback(false)}
        userProfile={userProfile}
      />

    </div>
  );
};

export default App;