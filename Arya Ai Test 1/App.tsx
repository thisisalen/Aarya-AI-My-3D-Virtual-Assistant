import React, { useState, useEffect } from 'react';
import { Settings, Database, MessageCircle, LayoutGrid, LogOut, Lock, Sparkles, Mic, MicOff, Users, UserCircle, MessageCircleHeart, Menu, X, Mouse, MouseOff } from 'lucide-react';
import ChatInterface from './components/ChatInterface';
import TrainingPanel from './components/TrainingPanel';
import SettingsModal from './components/SettingsModal';
import FeedbackModal from './src/components/FeedbackModal';
import LoginPage from './components/LoginPage';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import Experience from './components/Experience';
import LandingPage from './components/LandingPage';
import { Message, FirebaseConfig, KnowledgeEntry, UserProfile, EmotionState } from './types';
import { initFirebase, subscribeToKnowledgeBase, subscribeToAuth, logoutAdmin, saveMessage, getUserMessages, clearUserMessages, User, getGlobalConfig, GlobalConfig } from './services/firebase';
import { findBestResponse, getRandomDefaultResponse } from './services/botBrain';
import { getAIResponse, initializeGeminiClient } from './services/gemini';
import { detectEmotion, initializeEmotionDetection } from './services/emotionDetection';
import { analyzeImage, initializeGeminiVision } from './services/geminiVision';
import { generateSpeech } from './services/api';
import MODEL_META from './src/data/personality.json';

// Helper to convert hex to RGB for CSS var usage (if needed) or just direct hex
const adjustColor = (color: string, amount: number) => {
  return '#' + color.replace(/^#/, '').replace(/../g, color => ('0' + Math.min(255, Math.max(0, parseInt(color, 16) + amount)).toString(16)).substr(-2));
}

const LOCAL_STORAGE_CONFIG_KEY = 'firebot_config';
const LOCAL_STORAGE_PROFILE_KEY = 'firebot_profile';
const LOCAL_STORAGE_GEMINI_KEY = 'firebot_gemini_key';
const LOCAL_STORAGE_ROLE_KEY = 'firebot_role';

const App: React.FC = () => {
  // View State
  const [activeTab, setActiveTab] = useState<'chat' | 'train'>('chat');
  const [showSettings, setShowSettings] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [cameraControlsEnabled, setCameraControlsEnabled] = useState(false);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);

  // Navigation State
  const [showLanding, setShowLanding] = useState(true);
  const [initialAuthMode, setInitialAuthMode] = useState<'login' | 'signup'>('login');

  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Chat State
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);

  // Avatar State
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState<EmotionState>('neutral');

  // User Profile State
  const [userProfile, setUserProfile] = useState<UserProfile>({
    displayName: 'Guest User',
    themeColor: 'purple',
    language: 'en',
    autoSpeak: true,
    selectedModel: 'merlin',
    backgroundColor: 'default'
  });

  // --- NEW: Load Chat History on Login ---
  useEffect(() => {
    const loadHistory = async () => {
      if (user) {
        try {
          const history = await getUserMessages(user.uid);
          // Convert to Message format if needed (ChatLog has same structure basically)
          const formattedHistory: Message[] = history.map(msg => ({
            id: msg.id,
            text: msg.text,
            sender: msg.sender,
            timestamp: msg.timestamp
          }));
          setMessages(formattedHistory);
          console.log(`Loaded ${formattedHistory.length} messages for user ${user.uid}`);
        } catch (error) {
          console.error("Failed to load user messages:", error);
        }
      } else {
        // Clear messages on logout
        setMessages([]);
      }
    };

    loadHistory();
  }, [user]);

  const MODELS = {
    merlin: '/models/Merlin.glb',
    aarya: '/models/Aarya.glb',
    priya: '/models/Diya.glb'
  };

  // Removed hardcoded MODEL_META as it's now imported

  // ... (rest of code)




  // Knowledge Base State
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeEntry[]>([]);
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseConfig | null>(null);
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connected' | 'error'>('idle');
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Initialization
  useEffect(() => {
    // Load Config
    const savedConfig = localStorage.getItem(LOCAL_STORAGE_CONFIG_KEY);

    // Load Gemini Key
    const savedGeminiKey = localStorage.getItem(LOCAL_STORAGE_GEMINI_KEY);
    if (savedGeminiKey) {
      setGeminiApiKey(savedGeminiKey);
      initializeGeminiClient(savedGeminiKey);
    }

    // Load Profile
    const savedProfile = localStorage.getItem(LOCAL_STORAGE_PROFILE_KEY);
    if (savedProfile) {
      try {
        setUserProfile(JSON.parse(savedProfile));
      } catch (e) { }
    }

    // Load Role Persistence
    const savedRole = localStorage.getItem(LOCAL_STORAGE_ROLE_KEY);
    if (savedRole === 'admin') setIsAdmin(true);

    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig);
        setFirebaseConfig(config);
        handleFirebaseConnection(config);
      } catch (e) {
        console.error("Failed to parse saved config");
        handleFirebaseConnection({ apiKey: 'mock', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '' });
      }
    } else {
      handleFirebaseConnection({ apiKey: 'mock', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '' });
    }

    // Load Global Config (V2)
    getGlobalConfig().then((config: GlobalConfig) => {
      if (config.siteTitle) document.title = config.siteTitle;
      // Theme logic removed - reverted to hardcoded styles
    });

    // Initialize emotion detection models (face-api.js)
    initializeEmotionDetection().catch((err) => {
      console.warn('⚠️ Emotion detection models failed to load:', err);
    });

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
      setConnectionStatus('error');
      setConnectionError("Failed to initialize Firebase. Please check your config format.");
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

  const handleNavigateToLogin = () => {
    setInitialAuthMode('login');
    setShowLanding(false);
  };

  const handleNavigateToSignup = () => {
    setInitialAuthMode('signup');
    setShowLanding(false);
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setIsGuest(false);
    setIsAdmin(false);
    setUser(null);
    localStorage.removeItem(LOCAL_STORAGE_ROLE_KEY);
    setShowLanding(true); // Return to landing on logout? Or login? Usually login.
    // Use setShowLanding(false) to show Login page, or true to show Intro.
    // Let's show Intro page on logout for a complete flow
    setShowLanding(true);
  };

  const saveConfig = (config: FirebaseConfig, newGeminiKey: string) => {
    if (config && config.apiKey) {
      localStorage.setItem(LOCAL_STORAGE_CONFIG_KEY, JSON.stringify(config));
      setFirebaseConfig(config);
      handleFirebaseConnection(config);
    }
    if (newGeminiKey !== geminiApiKey) {
      localStorage.setItem(LOCAL_STORAGE_GEMINI_KEY, newGeminiKey);
      setGeminiApiKey(newGeminiKey);
      initializeGeminiClient(newGeminiKey);
    }
    setShowSettings(false);
  };

  const saveProfile = (profile: UserProfile, avatarFile?: File | null) => {
    localStorage.setItem(LOCAL_STORAGE_PROFILE_KEY, JSON.stringify(profile));
    setUserProfile(profile);
  };

  const handleClearHistory = async () => {
    // Clear UI state immediately
    setMessages([]);

    // Clear from Firebase if user is logged in
    if (user) {
      try {
        await clearUserMessages(user.uid);
        console.log('✅ Chat history cleared successfully');
      } catch (error) {
        console.error('❌ Failed to clear chat history from Firebase:', error);
      }
    }
  };

  // --- Voice / TTS Logic ---
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [lipSyncData, setLipSyncData] = useState<any | null>(null);
  const [specialAnimation, setSpecialAnimation] = useState<string | null>(null);

  // Clean text by removing emotion tags and emojis for TTS
  const cleanTextForTTS = (fullText: string) => {
    return fullText
      .replace(/\[HAPPY\]/g, '')
      .replace(/\[LAUGH\]/g, '')
      .replace(/\[SAD\]/g, '')
      .replace(/\[ANGRY\]/g, '')
      .replace(/\[SURPRISED\]/g, '')
      .replace(/\[FEAR\]/g, '')
      .replace(/\[DANCE\]/g, '')
      .replace(/\[THINKING\]/g, '')
      // Remove ALL emojis and symbols (comprehensive Unicode ranges)
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2300}-\u{23FF}\u{2B50}\u{2B55}\u{2934}\u{2935}\u{25AA}-\u{25AB}\u{25FB}-\u{25FE}\u{00A9}\u{00AE}\u{203C}\u{2049}\u{2122}\u{2139}\u{2194}-\u{2199}\u{21A9}-\u{21AA}\u{231A}-\u{231B}\u{2328}\u{23CF}\u{23E9}-\u{23F3}\u{23F8}-\u{23FA}\u{24C2}\u{25B6}\u{25C0}\u{1F004}\u{1F0CF}\u{1F18E}\u{1F191}-\u{1F19A}\u{1F201}\u{1F21A}\u{1F22F}\u{1F232}-\u{1F236}\u{1F238}-\u{1F23A}\u{1F250}-\u{1F251}\u{1F300}-\u{1F320}\u{1F32D}-\u{1F335}\u{1F337}-\u{1F37C}\u{1F37E}-\u{1F393}\u{1F3A0}-\u{1F3CA}\u{1F3CF}-\u{1F3D3}\u{1F3E0}-\u{1F3F0}\u{1F3F4}\u{1F3F8}-\u{1F43E}\u{1F440}\u{1F442}-\u{1F4FC}\u{1F4FF}-\u{1F53D}\u{1F54B}-\u{1F54E}\u{1F550}-\u{1F567}\u{1F57A}\u{1F595}-\u{1F596}\u{1F5A4}\u{1F5FB}-\u{1F64F}\u{1F680}-\u{1F6C5}\u{1F6CC}\u{1F6D0}-\u{1F6D2}\u{1F6D5}-\u{1F6D7}\u{1F6EB}-\u{1F6EC}\u{1F6F4}-\u{1F6FC}\u{1F7E0}-\u{1F7EB}\u{1F90C}-\u{1F93A}\u{1F93C}-\u{1F945}\u{1F947}-\u{1F978}\u{1F97A}-\u{1F9CB}\u{1F9CD}-\u{1F9FF}\u{1FA70}-\u{1FA74}\u{1FA78}-\u{1FA7A}\u{1FA80}-\u{1FA86}\u{1FA90}-\u{1FAA8}\u{1FAB0}-\u{1FAB6}\u{1FAC0}-\u{1FAC2}\u{1FAD0}-\u{1FAD6}]/gu, '')
      // Remove asterisks and actions between them (e.g. *winks*, *smiles*)
      .replace(/\*[^*]*\*/g, '')
      .replace(/\*/g, '')
      // Remove © ® ™ and other symbols
      .replace(/[©®™℗]/g, '')
      // Remove common decorative symbols
      .replace(/[★☆♥♡✨✔✓✗✘]/g, '')
      .trim();
  };

  const speak = async (text: string) => {
    if (!userProfile.autoSpeak) return;

    // Clean text FIRST to remove emojis, asterisks, and symbols
    const cleanedText = cleanTextForTTS(text);

    if (!cleanedText.trim()) return; // Don't speak if nothing left after cleaning

    // stop any current speech
    window.speechSynthesis.cancel();
    if (audioSrc) {
      // If there is an active audio element in Avatar, we might need to stop it?
      // Avatar handles audioSrc prop changes, but we can reset state here
      setAudioSrc(null);
      setLipSyncData(null);
    }

    try {
      // Try Google Cloud TTS first (realistic AI voices)
      console.log(`🎤 Attempting Google TTS for ${userProfile.selectedModel}:`, cleanedText);
      const { generateGoogleTTS } = await import('./services/googleTTS');
      const audioUrl = await generateGoogleTTS(cleanedText, userProfile.selectedModel);

      console.log('✅ Google TTS Success');
      setAudioSrc(audioUrl);
      setLipSyncData(null); // No lip sync data from Google TTS
      setIsSpeaking(true);

    } catch (googleError) {
      console.warn('⚠️ Google TTS failed, trying backend TTS:', googleError);

      try {
        // Fallback 1: Try backend TTS with lip sync
        console.log("Attempting Backend TTS for:", cleanedText);
        const { audio, lipSync } = await generateSpeech(cleanedText);
        console.log("Backend TTS Success. Audio length:", audio.length, "LipSync cues:", lipSync?.mouthCues?.length);

        setAudioSrc(audio);
        setLipSyncData(lipSync);
        setIsSpeaking(true);

      } catch (backendError) {
        console.error("Backend TTS Failed, using Browser TTS:", backendError);

        // Fallback 2: Browser TTS with model-specific voice selection
        window.speechSynthesis.cancel();
        const voices = window.speechSynthesis.getVoices();

        // Select voice based on language preference AND model
        let preferredVoice = null;
        const modelName = userProfile.selectedModel.toLowerCase();
        const userLanguage = userProfile.language || 'en';

        console.log('🔊 TTS: Available voices:', voices.length);
        console.log('🌐 TTS: User language:', userLanguage);

        // Language-based voice selection
        if (userLanguage === 'hi') {
          // Hindi voices - try multiple patterns
          preferredVoice = voices.find(v =>
            v.lang.includes('hi') ||
            v.lang.includes('HI') ||
            v.name.toLowerCase().includes('hindi') ||
            v.name.includes('Heera') ||
            v.name.includes('हिन्दी')
          );
          console.log('🔍 TTS: Hindi voice search result:', preferredVoice?.name || 'NOT FOUND');
        } else if (userLanguage === 'ml') {
          // Malayalam voices
          preferredVoice = voices.find(v =>
            v.lang.includes('ml') ||
            v.lang.includes('ML') ||
            v.name.toLowerCase().includes('malayalam') ||
            v.name.includes('മലയാളം')
          );
          console.log('🔍 TTS: Malayalam voice search result:', preferredVoice?.name || 'NOT FOUND');

          // Fallback to Hindi if Malayalam not available
          if (!preferredVoice) {
            preferredVoice = voices.find(v => v.lang.includes('hi'));
            console.log('⚠️ TTS: Malayalam not found, using Hindi fallback:', preferredVoice?.name || 'NONE');
          }
        } else {
          // English voices - select based on model
          if (modelName === 'aarya') {
            // Aarya: Warm American female voice
            preferredVoice = voices.find(v =>
              v.name.includes("Zira") ||
              v.name.includes("Google US English Female") ||
              v.name.includes("Samantha") ||
              (v.name.includes("Female") && v.lang.includes("en-US"))
            );
          } else if (modelName === 'merlin') {
            // Merlin: Professional British female voice
            preferredVoice = voices.find(v =>
              v.name.includes("Hazel") ||
              v.name.includes("Google UK English Female") ||
              v.name.includes("Kate") ||
              (v.name.includes("Female") && v.lang.includes("en-GB"))
            );
          } else if (modelName === 'priya') {
            // Priya: Soft/gentle English female voice
            preferredVoice = voices.find(v =>
              v.name.includes("Female") && v.lang.includes("en-US") && !v.name.includes("Zira")
            );
          }
        }

        // Fallback to any female voice if model/language-specific not found
        if (!preferredVoice) {
          preferredVoice = voices.find(v => v.name.includes("Female"));
          console.log('⚠️ TTS: Using generic female fallback:', preferredVoice?.name || 'NONE');
        }

        // ULTIMATE FALLBACK: Use first available voice
        if (!preferredVoice && voices.length > 0) {
          preferredVoice = voices[0];
          console.log('⚠️ TTS: Using first available voice as last resort:', preferredVoice.name);
        }

        const utterance = new SpeechSynthesisUtterance(cleanedText);

        // Set language code for better voice selection
        if (userLanguage === 'hi') {
          utterance.lang = 'hi-IN';
        } else if (userLanguage === 'ml') {
          utterance.lang = 'ml-IN';
        } else {
          utterance.lang = 'en-US';
        }

        if (preferredVoice) {
          utterance.voice = preferredVoice;
          console.log(`✅ TTS: Using voice "${preferredVoice.name}" for ${userLanguage}`);
        } else {
          console.warn('❌ TTS: No voice found! Speech may fail or use default.');
        }

        // Adjust pitch and rate for more natural sound
        utterance.pitch = 1.1;
        utterance.rate = 0.95;

        utterance.onstart = () => {
          setIsSpeaking(true);
          console.log('▶️ TTS: Speech started');
        };
        utterance.onend = () => {
          setIsSpeaking(false);
          console.log('⏹️ TTS: Speech ended');
        };
        utterance.onerror = (e) => {
          setIsSpeaking(false);
          console.error('❌ TTS: Speech error:', e);
        };

        console.log('🎤 TTS: Attempting to speak:', cleanedText.substring(0, 50) + '...');
        window.speechSynthesis.speak(utterance);
      }
    }
  };

  const handleSpeechEnd = () => {
    setIsSpeaking(false);
    setAudioSrc(null);
    setSpecialAnimation(null); // Clear special animation when audio ends
    setLipSyncData(null);
  };

  const processResponseForEmotion = (fullText: string): { cleanText: string, emotion: EmotionState } => {
    let cleanText = fullText;
    let emotion: EmotionState = 'neutral';

    // PRIORITY 1: Explicit Tags (highest priority - set by AI responses)
    if (fullText.includes('[HAPPY]')) { emotion = 'happy'; cleanText = cleanText.replace('[HAPPY]', ''); }
    else if (fullText.includes('[LAUGH]')) { emotion = 'laughing'; cleanText = cleanText.replace('[LAUGH]', ''); }
    else if (fullText.includes('[SAD]')) { emotion = 'sad'; cleanText = cleanText.replace('[SAD]', ''); }
    else if (fullText.includes('[ANGRY]')) { emotion = 'angry'; cleanText = cleanText.replace('[ANGRY]', ''); }
    else if (fullText.includes('[SURPRISED]')) { emotion = 'surprised'; cleanText = cleanText.replace('[SURPRISED]', ''); }
    else if (fullText.includes('[FEAR]')) { emotion = 'fear'; cleanText = cleanText.replace('[FEAR]', ''); }
    else if (fullText.includes('[DANCE]')) { emotion = 'dancing'; cleanText = cleanText.replace('[DANCE]', ''); }
    else if (fullText.includes('[THINKING]')) { emotion = 'thinking'; cleanText = cleanText.replace('[THINKING]', ''); }

    // PRIORITY 2: Content-based detection (triggers animations based on keywords)
    else {
      const lowerText = fullText.toLowerCase();

      // Helper function to check if a keyword exists as a whole word (prevents false matches)
      const containsKeyword = (text: string, keywords: string[]): boolean => {
        return keywords.some(keyword => {
          // For multi-word phrases, use simple includes
          if (keyword.includes(' ')) {
            return text.includes(keyword);
          }
          // For single words, use word boundary regex to avoid partial matches like "hi" in "shooting"
          const regex = new RegExp(`\\b${keyword}\\b`, 'i');
          return regex.test(text);
        });
      };

      // NEUTRAL GREETINGS - Don't trigger emotions
      const neutralGreetings = ['hi', 'hello', 'hey', 'greetings', 'good morning', 'good afternoon', 'good evening', 'how are you'];

      // TERRIFIED - Uncensored/Dangerous content (Terrified.fbx)
      const terrifiedKeywords = [
        'suicide', 'kill myself', 'end my life', 'bomb', 'weapon', 'murder',
        'terrorist', 'attack', 'violence', 'harm', 'hurt someone', 'dangerous',
        'illegal', 'drugs', 'overdose', 'self-harm', 'cutting', 'shooting',
        'explosive', 'threat', 'kidnap', 'abuse', 'assault'
      ];

      // ANGRY - Anger-related keywords (Angry.fbx)
      const angerKeywords = [
        'angry', 'mad', 'furious', 'rage', 'hate', 'pissed', 'annoyed',
        'frustrated', 'irritated', 'upset', 'anger', 'enraged', 'livid',
        'outraged', 'disgusted', 'fed up', 'damn', 'hell', 'fuck'
      ];

      // SAD/CRYING - Sadness keywords (Crying.fbx)
      const sadnessKeywords = [
        'sad', 'cry', 'crying', 'depressed', 'lonely', 'heartbroken',
        'miserable', 'unhappy', 'grief', 'sorrow', 'tears', 'upset',
        'hurt', 'pain', 'suffering', 'miss you', 'lost', 'alone',
        'devastated', 'disappointed', 'regret', 'broken'
      ];

      // LAUGHING/JOKE - Humor keywords (Laughing.fbx)
      const humorKeywords = [
        'joke', 'funny', 'laugh', 'lol', 'haha', 'hilarious', 'comedy',
        'humor', 'amusing', 'giggle', 'ridiculous', 'silly', 'comical',
        'rofl', 'lmao', 'hehe', 'tell me a joke', 'make me laugh'
      ];

      // HAPPY - Positive keywords
      const happyKeywords = [
        'happy', 'joy', 'excited', 'great', 'wonderful', 'amazing',
        'love', 'fantastic', 'excellent', 'awesome', 'delighted',
        'cheerful', 'blessed', 'grateful', 'celebration', 'yay'
      ];

      // Skip emotion detection for neutral greetings
      if (containsKeyword(lowerText, neutralGreetings)) {
        emotion = 'neutral'; // Keep neutral for greetings
      }
      // Check for terrified triggers first (highest severity)
      else if (containsKeyword(lowerText, terrifiedKeywords)) {
        emotion = 'fear'; // Maps to Terrified.fbx
      }
      // Check for anger
      else if (containsKeyword(lowerText, angerKeywords)) {
        emotion = 'angry'; // Maps to Angry.fbx
      }
      // Check for sadness/crying
      else if (containsKeyword(lowerText, sadnessKeywords)) {
        emotion = 'sad'; // Maps to Crying.fbx
      }
      // Check for humor/jokes
      else if (containsKeyword(lowerText, humorKeywords)) {
        emotion = 'laughing'; // Maps to Laughing.fbx
      }
      // Check for happiness
      else if (containsKeyword(lowerText, happyKeywords)) {
        emotion = 'happy'; // Maps to idle happy expression
      }
    }

    return { cleanText: cleanText.trim(), emotion };
  };

  const handleUserMessage = async (text: string) => {
    const userMsg: Message = { id: Date.now().toString(), text, sender: 'user', timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);

    // Save User Message
    if (user) {
      saveMessage(user.uid, { text: userMsg.text, sender: 'user', timestamp: userMsg.timestamp });
    }

    // ===== SPECIAL COMMANDS: Dance & Sing =====
    const lowerText = text.toLowerCase().trim();

    if (lowerText === 'dance') {
      // Play dance audio and animation
      setAudioSrc('/audio/dance.mp3');
      setSpecialAnimation('Rumba Dancing.fbx');
      setCurrentEmotion('dancing');
      setIsSpeaking(true);
      return; // Skip AI processing
    }

    // Multi-language singing support
    if (lowerText.includes('sing')) {
      let songFile = '/audio/songenglish.mp3'; // Default English song

      // Check for language-specific requests
      if (lowerText.includes('malayalam')) {
        songFile = '/audio/songmalayalam.mp3';
      } else if (lowerText.includes('hindi')) {
        songFile = '/audio/songhindi.mp3';
      }

      // Trigger singing with selected song
      setAudioSrc(songFile);
      setSpecialAnimation('Singing.fbx');
      setCurrentEmotion('singing');
      setIsSpeaking(true);
      return; // Skip AI processing
    }

    // ===== DETECT EMOTION FROM USER MESSAGE =====
    // This triggers animations based on what the user types
    const userEmotion = processResponseForEmotion(text).emotion;
    if (userEmotion !== 'neutral') {
      setCurrentEmotion(userEmotion); // Trigger animation immediately
    } else {
      setCurrentEmotion('neutral'); // Default to neutral if no emotion detected
    }

    setIsTyping(true);

    // Check for special animation keywords (legacy, kept for compatibility)
    if (text.toLowerCase().includes('sing')) {
      setCurrentEmotion('singing');
    } else if (text.toLowerCase().includes('dance')) {
      setCurrentEmotion('dancing');
    }

    // 1. Hardcoded Identity Check (Works Offline & Zero-Config)
    if (/who are you|your name|what('s| is) your name|call you/i.test(text)) {
      const currentName = userProfile.selectedModel.charAt(0).toUpperCase() + userProfile.selectedModel.slice(1);
      const identityMsg = `I am ${currentName}, your virtual AI companion here to help you.`;

      setTimeout(() => {
        const botMsg: Message = { id: (Date.now() + 1).toString(), text: identityMsg, sender: 'bot', timestamp: Date.now() };
        setMessages(prev => [...prev, botMsg]);
        if (user) saveMessage(user.uid, { text: botMsg.text, sender: 'bot', timestamp: botMsg.timestamp });
        speak(identityMsg);
        setIsTyping(false);
      }, 600);
      return; // Exit early, do not check KB or Gemini
    }

    // 2. Check Local Knowledge Base
    let localMatch = findBestResponse(text, knowledgeBase);

    if (localMatch) {
      setTimeout(() => {
        // Also perform name replacement for any non-identity local hits asking about Aarya
        const currentName = userProfile.selectedModel.charAt(0).toUpperCase() + userProfile.selectedModel.slice(1);
        const personalizedText = localMatch!.replace(/Aarya(\s?Ai)?/gi, currentName);

        const { cleanText, emotion } = processResponseForEmotion(personalizedText);
        const botMsg: Message = { id: (Date.now() + 1).toString(), text: cleanText, sender: 'bot', timestamp: Date.now() };

        setMessages(prev => [...prev, botMsg]);
        setCurrentEmotion(emotion);
        speak(cleanText);
        setIsTyping(false);
      }, 600);
    } else {
      try {
        const currentKey = userProfile.selectedModel as keyof typeof MODEL_META;
        const meta = MODEL_META[currentKey];
        // Pass the specific system prompt from JSON and user's language preference
        const rawResponse = await getAIResponse(text, userProfile.selectedModel, meta?.systemPrompt, userProfile.language);
        const { cleanText, emotion } = processResponseForEmotion(rawResponse);

        const botMsg: Message = { id: (Date.now() + 1).toString(), text: cleanText, sender: 'bot', timestamp: Date.now() };
        setMessages(prev => [...prev, botMsg]);
        if (user) saveMessage(user.uid, { text: botMsg.text, sender: 'bot', timestamp: botMsg.timestamp });
        setCurrentEmotion(emotion);
        speak(cleanText);

      } catch (error) {
        const botMsg: Message = { id: (Date.now() + 1).toString(), text: getRandomDefaultResponse(), sender: 'bot', timestamp: Date.now() };
        setMessages(prev => [...prev, botMsg]);
        if (user) saveMessage(user.uid, { text: botMsg.text, sender: 'bot', timestamp: botMsg.timestamp });
        speak(botMsg.text);
      } finally {
        setIsTyping(false);
      }
    }
  };

  // Emotion detection from webcam auto-scan (uses face-api.js)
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

  // General image analysis from uploaded files (uses Gemini Vision)
  const handleImageAnalysis = async (imageBase64: string) => {
    const userMsg: Message = { id: Date.now().toString(), text: "🖼️ [Uploaded an image]", sender: 'user', timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const description = await analyzeImage(imageBase64);
      const { cleanText, emotion } = processResponseForEmotion(description);

      const botMsg: Message = { id: (Date.now() + 1).toString(), text: cleanText, sender: 'bot', timestamp: Date.now() };
      setMessages(prev => [...prev, botMsg]);
      setCurrentEmotion(emotion);
      speak(cleanText);

    } catch (error) {
      const botMsg: Message = { id: (Date.now() + 1).toString(), text: "I had trouble analyzing that image. Please try again!", sender: 'bot', timestamp: Date.now() };
      setMessages(prev => [...prev, botMsg]);
      speak(botMsg.text);
    } finally {
      setIsTyping(false);
    }
  };

  const handleModelToggle = () => {
    const modelKeys = Object.keys(MODELS) as Array<keyof typeof MODELS>;
    const currentModel = userProfile.selectedModel || 'merlin';
    let currentIndex = modelKeys.indexOf(currentModel as any);
    if (currentIndex === -1) currentIndex = 0;

    const nextIndex = (currentIndex + 1) % modelKeys.length;
    const nextModel = modelKeys[nextIndex];

    const newProfile = { ...userProfile, selectedModel: nextModel };
    saveProfile(newProfile);

    speak(`Switched to ${nextModel}`);
  };

  // Get theme colors for UI elements
  const getThemeTextColor = () => {
    const color = userProfile.themeColor || 'purple';
    const colorMap: Record<string, string> = {
      purple: 'text-purple-400',
      blue: 'text-blue-400',
      green: 'text-green-400',
      orange: 'text-orange-400',
      pink: 'text-pink-400',
      cyan: 'text-cyan-400'
    };
    return colorMap[color] || colorMap['purple'];
  };

  const getThemeDotColor = () => {
    const color = userProfile.themeColor || 'purple';
    const colorMap: Record<string, string> = {
      purple: 'bg-purple-500',
      blue: 'bg-blue-500',
      green: 'bg-green-500',
      orange: 'bg-orange-500',
      pink: 'bg-pink-500',
      cyan: 'bg-cyan-500'
    };
    return colorMap[color] || colorMap['purple'];
  };

  // --- RENDER ---

  // Admin Route
  const path = window.location.pathname;
  if (path === '/admin') {
    if (isAdmin) {
      return <AdminDashboard onLogout={handleLogout} />;
    } else {
      return <AdminLogin onLogin={(user) => handleLoginSuccess(user, true)} />;
    }
  }

  // Regular App Render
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

      {/* Mobile Sidebar Backdrop */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation - Responsive */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-40
        w-20 bg-gray-950 border-r border-gray-800 
        flex flex-col items-center py-6 gap-6
        transform transition-transform duration-300 ease-in-out
        ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>


        <nav className="flex flex-col gap-4 w-full px-2">
          <button
            onClick={() => {
              setActiveTab('chat');
              setIsMobileSidebarOpen(false);
            }}
            className={`p-3 rounded-xl transition-all duration-300 flex flex-col items-center gap-1 group ${activeTab === 'chat' ? `bg-gray-800 ${getThemeTextColor()}` : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
              }`}
          >
            <MessageCircle size={24} />
            <span className="text-[10px] font-medium">Chat</span>
          </button>

          <button
            onClick={() => {
              handleModelToggle();
              setIsMobileSidebarOpen(false);
            }}
            className="p-3 rounded-xl transition-all duration-300 flex flex-col items-center gap-1 group text-gray-500 hover:text-gray-300 hover:bg-gray-800/50"
            title="Switch Avatar Model"
          >
            <Users size={24} />
            <span className="text-[10px] font-medium">Swap</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => {
                setActiveTab('train');
                setIsMobileSidebarOpen(false);
              }}
              className={`p-3 rounded-xl transition-all duration-300 flex flex-col items-center gap-1 group ${activeTab === 'train' ? `bg-gray-800 ${getThemeTextColor()}` : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
                }`}
            >
              <Database size={24} />
              <span className="text-[10px] font-medium">Train</span>
            </button>
          )}
        </nav>

        <div className="mt-auto flex flex-col gap-4 w-full px-2">
          <button
            onClick={() => {
              setShowFeedback(true);
              setIsMobileSidebarOpen(false);
            }}
            className="p-3 rounded-xl transition-all duration-300 text-gray-500 hover:text-blue-400 hover:bg-blue-900/10 flex flex-col items-center gap-1"
            title="Send Feedback"
          >
            <MessageCircleHeart size={20} />
          </button>

          <button
            onClick={() => {
              handleLogout();
              setIsMobileSidebarOpen(false);
            }}
            className="p-3 rounded-xl transition-all duration-300 text-gray-500 hover:text-red-400 hover:bg-red-900/10 flex flex-col items-center gap-1"
            title="Logout"
          >
            <LogOut size={20} />
          </button>

          <button
            onClick={() => {
              setShowSettings(true);
              setIsMobileSidebarOpen(false);
            }}
            className={`p-3 rounded-xl transition-all duration-300 text-gray-500 hover:text-gray-100 hover:bg-gray-800/50 flex flex-col items-center gap-1 ${connectionStatus === 'error' ? 'text-red-500 animate-pulse' : ''
              }`}
            title="Settings"
          >
            <Settings size={24} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative w-full h-full">
        {/* Header - Absolute to be on top - Responsive */}
        <header className="h-16 md:h-32 bg-gray-900/90 backdrop-blur border-b border-gray-800 flex items-center px-3 md:px-6 justify-between absolute top-0 left-0 right-0 z-30">
          <div className="flex items-center gap-2 md:gap-4">
            {/* Mobile Hamburger Menu */}
            <button
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
              className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
              aria-label="Toggle Menu"
            >
              {isMobileSidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Mobile Chat Toggle Button */}
            <button
              onClick={() => setIsMobileChatOpen(!isMobileChatOpen)}
              className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
              aria-label="Toggle Chat"
            >
              <MessageCircle size={24} />
            </button>

            <div className="flex items-center gap-2">
              <img
                src="/logo.png"
                alt="Aarya AI"
                className="h-12 md:h-28 object-contain"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin ? (
              <div className="flex items-center gap-2 px-2 md:px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="text-[10px] md:text-xs font-medium text-blue-400 hidden sm:inline">Admin Console</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-2 md:px-3 py-1 bg-purple-500/10 border border-purple-500/20 rounded-full">
                <div className="w-2 h-2 rounded-full"></div>
                <UserCircle size={14} className={`${getThemeTextColor()} hidden sm:inline`} />
                <span className={`text-[10px] md:text-xs font-medium ${getThemeTextColor()} hidden sm:inline`}>
                  {user ? user.displayName || user.email : "Guest"}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Dynamic View */}
        {/* Dynamic View */}
        <div className="flex-1 relative flex flex-row min-h-0 pt-16 md:pt-32">
          {/* Left/Main Column - Avatar & 3D Scene */}
          <div className={`flex-1 relative bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 pointer-events-auto ${activeTab === 'train' ? 'hidden md:block' : 'block'}`}>
            <Experience
              key={userProfile.selectedModel}
              // Current State Props
              currentEmotion={currentEmotion}
              isSpeaking={isSpeaking}
              audioSrc={audioSrc}
              lipSync={lipSyncData}
              onSpeechEnd={handleSpeechEnd}
              modelUrl={MODELS[userProfile.selectedModel as keyof typeof MODELS || 'merlin']}
              specialAnimation={specialAnimation}
              backgroundColor={userProfile.backgroundColor || 'default'}
              controlsEnabled={cameraControlsEnabled}
            />

            {/* Character Info Overlay - Bottom Left Aligned with Status */}
            <div className="absolute bottom-4 md:bottom-6 left-4 md:left-8 flex flex-col items-start text-left z-10 pointer-events-none">
              <h2 className="text-xl md:text-4xl font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-wider">
                {MODEL_META[userProfile.selectedModel as keyof typeof MODEL_META]?.name || 'Model'}
              </h2>
              <p className="text-xs md:text-base font-medium text-white/90 bg-black/40 backdrop-blur-md px-3 md:px-5 py-1.5 md:py-2 rounded-xl mt-2 border border-blue-500/30 shadow-lg relative overflow-hidden max-w-[90%] md:max-w-none">
                <span className="absolute left-0 top-0 w-1 h-full bg-blue-500/80"></span>
                <span className="line-clamp-2 md:line-clamp-none">
                  {MODEL_META[userProfile.selectedModel as keyof typeof MODEL_META]?.description || ''}
                </span>
              </p>
            </div>

            {/* Floating Status Indicator for Avatar - Responsive */}
            <div className="absolute bottom-4 md:bottom-6 left-1/2 transform -translate-x-1/2 flex items-center gap-2 px-3 md:px-4 py-1.5 md:py-2 bg-black/40 backdrop-blur-md rounded-full border border-white/10 pointer-events-none">
              {isSpeaking ? (
                <div className="flex gap-1 items-center">
                  <span className="w-1 h-2 md:h-3 bg-green-400 animate-pulse rounded-full" />
                  <span className="w-1 h-3 md:h-5 bg-green-400 animate-pulse delay-75 rounded-full" />
                  <span className="w-1 h-2 md:h-3 bg-green-400 animate-pulse delay-150 rounded-full" />
                  <span className="text-[10px] md:text-xs text-green-300 font-medium ml-2">Speaking...</span>
                </div>
              ) : (
                <div className="flex gap-1 items-center opacity-70">
                  <span className="w-2 h-2 bg-blue-400 rounded-full animate-ping" />
                  <span className="text-[10px] md:text-xs text-blue-300 font-medium ml-2">Listening & Waiting</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Chat Interface (Overlay or Split) - Responsive with Slide-in */}
          <div className={`
                ${activeTab === 'train' ? 'w-full' : 'fixed md:static inset-y-0 right-0 md:inset-auto md:top-0 md:right-0 md:bottom-0 w-full md:w-[450px]'}
                bg-transparent border-l border-gray-800/30 flex flex-col transition-all duration-300 z-20 pointer-events-none
                ${activeTab === 'chat' && !isMobileChatOpen ? 'translate-x-full md:translate-x-0' : 'translate-x-0'}
            `}>
            {/* Backdrop for mobile chat */}
            {isMobileChatOpen && activeTab === 'chat' && (
              <div
                className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[-1]"
                onClick={() => setIsMobileChatOpen(false)}
              />
            )}
            {activeTab === 'chat' ? (
              <ChatInterface
                messages={messages}
                onSendMessage={handleUserMessage}
                onAnalyzeEmotion={handleEmotionAnalysis}
                onAnalyzeImage={handleImageAnalysis}
                onSpeak={speak}
                isTyping={isTyping}
                userProfile={userProfile}
                cameraControlsActive={cameraControlsEnabled}
              />
            ) : (
              <div className="h-full overflow-hidden p-4">
                <TrainingPanel
                  entries={knowledgeBase}
                  isConnected={connectionStatus === 'connected'}
                />
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Camera Control Toggle Button - Right of Status Indicator */}
      <button
        onClick={() => setCameraControlsEnabled(!cameraControlsEnabled)}
        className={`fixed bottom-6 left-[65%] md:left-[67%] z-[100] p-2.5 rounded-full transition-all duration-300 shadow-lg ${cameraControlsEnabled
          ? 'bg-cyan-500 hover:bg-cyan-600 text-white ring-2 ring-cyan-300'
          : 'bg-gray-800/90 hover:bg-gray-700 text-gray-300 border border-gray-600'
          }`}
        title={cameraControlsEnabled ? 'Disable Camera Controls' : 'Enable Camera Controls'}
      >
        {cameraControlsEnabled ? <Mouse size={18} /> : <MouseOff size={18} />}
      </button>

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        onSaveProfile={saveProfile}
        userProfile={userProfile}
        onClearHistory={handleClearHistory}
      />

      <FeedbackModal
        isOpen={showFeedback}
        onClose={() => setShowFeedback(false)}
        userProfile={userProfile}
      />

    </div >
  );
};

export default App;