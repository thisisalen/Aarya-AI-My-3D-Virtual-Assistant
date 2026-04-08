import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore, collection, onSnapshot, addDoc, deleteDoc, doc, setDoc, updateDoc, writeBatch, getDocs, getDoc,
  query, orderBy, Firestore
} from 'firebase/firestore';
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signOut, onAuthStateChanged,
  sendPasswordResetEmail, Auth, User as FirebaseAuthUser
} from 'firebase/auth';
import { FirebaseConfig, KnowledgeEntry } from '../types';

// --- Types ---
export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  role?: 'user' | 'admin';
  disabled?: boolean;
}

// --- State ---
let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let useMock = true;

// --- Mock Data Constants ---
const STORAGE_KEY_DB = 'firebot_db_v1';
const STORAGE_KEY_USER = 'firebot_user_v1';
const STORAGE_KEY_USERS_DIRECTORY = 'firebot_users_directory_v1'; // New: Persistent registry of all users

const DEFAULT_KNOWLEDGE: KnowledgeEntry[] = [
  { id: '1', topic: 'Welcome', keywords: ['hello', 'hi', 'hey', 'greetings'], response: 'Hello! I am Aarya AI. How can I help you today?' },
  { id: '2', topic: 'Capabilities', keywords: ['help', 'do', 'features', 'what can you do'], response: 'I can answer questions based on my local database. If I don\'t know the answer, I\'ll check with Gemini!' },
];

// --- Helpers for Mock Mode ---
const getMockDB = (): KnowledgeEntry[] => {
  try {
    const str = localStorage.getItem(STORAGE_KEY_DB);
    if (!str) {
      localStorage.setItem(STORAGE_KEY_DB, JSON.stringify(DEFAULT_KNOWLEDGE));
      return DEFAULT_KNOWLEDGE;
    }
    return JSON.parse(str);
  } catch (e) { return []; }
};

const saveMockDB = (data: KnowledgeEntry[]) => {
  localStorage.setItem(STORAGE_KEY_DB, JSON.stringify(data));
  if (mockDbListener) mockDbListener(data);
};

// Helper to get all registered users in mock mode
const getMockUserDirectory = (): AdminUser[] => {
  try {
    const str = localStorage.getItem(STORAGE_KEY_USERS_DIRECTORY);
    const hardcodedAdmins: AdminUser[] = [
      { uid: 'admin_1', email: 'ramith@admin.com', displayName: 'Ramith', role: 'admin', disabled: false, createdAt: new Date().toISOString(), password: 'admin123' } as any,
      { uid: 'admin_2', email: 'alen@admin.com', displayName: 'Alen', role: 'admin', disabled: false, createdAt: new Date().toISOString(), password: 'admin123' } as any,
      { uid: 'admin_3', email: 'ajay@admin.com', displayName: 'Ajay', role: 'admin', disabled: false, createdAt: new Date().toISOString(), password: 'admin123' } as any
    ];

    let directory: AdminUser[] = str ? JSON.parse(str) : [];

    // Merge hardcoded admins if not present
    hardcodedAdmins.forEach(admin => {
      if (!directory.some(u => u.email === admin.email)) {
        directory.push(admin);
      }
    });

    if (!str) localStorage.setItem(STORAGE_KEY_USERS_DIRECTORY, JSON.stringify(directory));

    return directory;
  } catch (e) { return []; }
};

const addToMockUserDirectory = (user: User) => {
  const directory = getMockUserDirectory();
  // Update if exists, else add
  const index = directory.findIndex(u => u.uid === user.uid || u.email === user.email);
  if (index >= 0) {
    directory[index] = { ...directory[index], ...user }; // Update existing
  } else {
    directory.push({ ...user, role: user.role || 'user', disabled: false, createdAt: new Date().toISOString() }); // Add new
  }
  localStorage.setItem(STORAGE_KEY_USERS_DIRECTORY, JSON.stringify(directory));
};

let mockDbListener: ((data: KnowledgeEntry[]) => void) | null = null;
let mockAuthListener: ((user: User | null) => void) | null = null;

// --- Initialization ---

export const initFirebase = (config: FirebaseConfig): boolean => {
  // Check if we should run in Real or Mock mode
  // We assume 'real' if we have a project ID and the API key isn't our explicit 'mock' flag
  if (config.apiKey && config.apiKey !== 'mock' && config.projectId) {
    try {
      if (getApps().length === 0) {
        app = initializeApp(config);
      } else {
        app = getApp();
      }
      db = getFirestore(app);
      auth = getAuth(app);
      useMock = false;
      console.log('Firebase Service: Real Connection Initialized');
      return true;
    } catch (error) {
      console.error('Firebase Initialization Error:', error);
      return false;
    }
  } else {
    console.log('Firebase Service: Running in Mock Mode (Local Storage)');
    useMock = true;
    // Ensure default data exists
    getMockDB();
    getMockUserDirectory(); // Initialize directory
    return true;
  }
};

// --- Database Services ---

export const subscribeToKnowledgeBase = (
  onData: (data: KnowledgeEntry[]) => void,
  onError: (error: Error) => void
) => {
  if (useMock) {
    mockDbListener = onData;
    // Initial fetch
    const data = getMockDB().sort((a, b) => a.topic.localeCompare(b.topic));
    onData(data);
    return () => { mockDbListener = null; };
  } else {
    if (!db) {
      onError(new Error("Database not initialized"));
      return () => { };
    }

    const q = query(collection(db, 'knowledgeBase'), orderBy('topic'));

    return onSnapshot(q,
      (snapshot) => {
        const entries: KnowledgeEntry[] = [];
        snapshot.forEach((doc) => {
          entries.push({ id: doc.id, ...doc.data() } as KnowledgeEntry);
        });
        onData(entries);
      },
      (error) => {
        console.error("Firestore Read Error:", error);
        onError(error);
      }
    );
  }
};

// --- Auth Services ---

export const subscribeToAuth = (callback: (user: User | null) => void) => {
  if (useMock) {
    mockAuthListener = callback;
    const stored = localStorage.getItem(STORAGE_KEY_USER);
    if (stored) {
      try {
        const u = JSON.parse(stored);
        callback(u);
        // Ensure they are in directory on load (legacy fix)
        addToMockUserDirectory(u);
      } catch { callback(null); }
    } else {
      callback(null);
    }
    return () => { mockAuthListener = null; };
  } else {
    if (!auth) {
      callback(null);
      return () => { };
    }
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        callback({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName
        });
      } else {
        callback(null);
      }
    });
  }
};

export const loginUser = async (email: string, pass: string): Promise<User> => {
  if (useMock) {
    // Mock Login Logic
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate delay
    const ADMIN_EMAILS = ['ramith@admin.com', 'alen@admin.com', 'ajay@admin.com'];
    if (!email.includes('@')) throw new Error("Invalid email");

    // Check directory first to see if user exists
    const directory = getMockUserDirectory();
    let existingUser = directory.find(u => u.email === email);

    if (existingUser) {
      // VALIDATE PASSWORD for existing users
      // @ts-ignore - access hidden mock password field
      if (existingUser.password && existingUser.password !== pass) {
        throw new Error("Invalid email or password.");
      }
      return existingUser;
    } else {
      // Fallback: If user doesn't exist, we usually shouldn't just create them in a real app.
      // But for this Mock Demo, if it's an admin email, we allow auto-creation.
      // For regular users, we should probably require registration, but to keep the demo easy, 
      // we'll allow new "unknown" users to login (auto-register) BUT we'll verify if they intended to register.
      // Actually, standard auth behavior: if user not found, throw error.
      // User must Register first.

      // EXCEPTION: Pre-defined Admin emails can auto-create if missing (first run)
      if (ADMIN_EMAILS.includes(email.toLowerCase())) {
        const newUser = {
          uid: 'mock_' + Date.now(),
          email,
          displayName: email.split('@')[0],
          role: 'admin' as const,
          disabled: false,
          password: pass // Store it for next time
        };
        addToMockUserDirectory(newUser);
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newUser));
        if (mockAuthListener) mockAuthListener(newUser);
        return newUser;
      }

      throw new Error("User not found. Please register first.");
    }
  } else {
    if (!auth) throw new Error("Auth not initialized");
    const credential = await signInWithEmailAndPassword(auth, email, pass);
    return {
      uid: credential.user.uid,
      email: credential.user.email,
      displayName: credential.user.displayName
    };
  }
};

export const registerUser = async (email: string, pass: string, name: string): Promise<User> => {
  if (useMock) {
    await new Promise(resolve => setTimeout(resolve, 500));

    // Check if already exists
    const directory = getMockUserDirectory();
    if (directory.some(u => u.email === email)) {
      throw new Error("Email already registered.");
    }

    // Create new user
    const user: User = {
      uid: 'mock_' + Date.now(),
      email,
      displayName: name,
      role: 'user',
      disabled: false
    };

    // Save to session AND directory (WITH PASSWORD)
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));

    // Store password in the directory entry
    addToMockUserDirectory({ ...user, password: pass } as any);

    if (mockAuthListener) mockAuthListener(user);
    return user;
  } else {
    if (!auth || !db) throw new Error("Auth/DB not initialized");

    // 1. Create Auth User
    const credential = await createUserWithEmailAndPassword(auth, email, pass);

    // 2. Update Profile
    await updateProfile(credential.user, { displayName: name });

    // 3. Save to Firestore 'users' collection
    try {
      await setDoc(doc(db, "users", credential.user.uid), {
        uid: credential.user.uid,
        email: email,
        displayName: name,
        createdAt: new Date().toISOString(),
        role: 'user'
      });
    } catch (e) {
      console.error("Error creating user document:", e);
      // Continue even if DB write fails, as Auth succeeded
    }

    return {
      uid: credential.user.uid,
      email: credential.user.email,
      displayName: name
    };
  }
};

export const resetPassword = async (email: string): Promise<void> => {
  if (useMock) {
    // Mock password reset - simulate delay
    await new Promise(resolve => setTimeout(resolve, 500));
    if (!email.includes('@')) throw new Error("Invalid email address");
    console.log(`Mock: Password reset email sent to ${email}`);
    return;
  } else {
    if (!auth) throw new Error("Auth not initialized");
    await sendPasswordResetEmail(auth, email);
  }
};

export const getUserRole = async (uid: string): Promise<'user' | 'admin'> => {
  if (useMock) {
    const userStr = localStorage.getItem(STORAGE_KEY_USER);
    if (userStr) {
      const u = JSON.parse(userStr);
      if (u.uid === uid) return u.role || 'user';
    }
    // Also check directory just in case
    const dir = getMockUserDirectory();
    const u = dir.find(u => u.uid === uid);
    return u?.role || 'user';
  } else {
    if (!db) return 'user';
    try {
      const docSnap = await getDoc(doc(db, 'users', uid));
      if (docSnap.exists()) {
        return docSnap.data().role || 'user';
      }
    } catch (e) { console.error(e); }
    return 'user';
  }
};

export const logoutAdmin = async () => {
  if (useMock) {
    localStorage.removeItem(STORAGE_KEY_USER);
    if (mockAuthListener) mockAuthListener(null);
  } else {
    if (!auth) return;
    await signOut(auth);
  }
};

// --- Admin Services (User Management) ---

export interface AdminUser extends User {
  role?: 'user' | 'admin';
  disabled?: boolean;
  createdAt?: string;
}

export const getAllUsers = async (): Promise<AdminUser[]> => {
  if (useMock) {
    return getMockUserDirectory();
  } else {
    if (!db) throw new Error("DB not initialized");
    // NOTE: In a real app, listing all users usually requires Cloud Functions (Firebase Admin SDK).
    // For this demo, we'll query the 'users' collection we created on registration.
    const q = query(collection(db, 'users'));
    const snapshot = await getDocs(q); // Need to import getDocs
    return snapshot.docs.map(d => d.data() as AdminUser);
  }
};

export const toggleUserStatus = async (uid: string, disabled: boolean) => {
  if (useMock) {
    // Just log it for mock
    console.log(`Mock: User ${uid} status set to disabled=${disabled}`);
    return true;
  } else {
    if (!db) throw new Error("DB not initialized");
    await updateDoc(doc(db, 'users', uid), { disabled });
    // Note: This disables the DB record. To disable Auth, you'd need Cloud Functions.
  }
};

// --- Admin Services (Chat Management) ---

export interface ChatLog {
  id: string;
  uid: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: number;
}

export const saveMessage = async (uid: string, message: Omit<ChatLog, 'id' | 'uid'>) => {
  if (useMock) {
    const key = `firebot_chats_${uid}`;
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    existing.push({ ...message, id: 'msg_' + Date.now(), uid });
    localStorage.setItem(key, JSON.stringify(existing));
  } else {
    if (!db) return;
    try {
      await addDoc(collection(db, `users/${uid}/chats`), {
        ...message,
        timestamp: Date.now()
      });
    } catch (e) {
      console.error("Failed to save chat log", e);
    }
  }
};

export const getUserMessages = async (uid: string): Promise<ChatLog[]> => {
  if (useMock) {
    return JSON.parse(localStorage.getItem(`firebot_chats_${uid}`) || '[]');
  } else {
    if (!db) throw new Error("DB not initialized");
    const q = query(collection(db, `users/${uid}/chats`), orderBy('timestamp', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ChatLog));
  }
};

export const deleteUserMessages = async (uid: string) => {
  if (useMock) {
    localStorage.removeItem(`firebot_chats_${uid}`);
  } else {
    if (!db) throw new Error("DB not initialized");
    const q = query(collection(db, `users/${uid}/chats`));
    const snapshot = await getDocs(q);
    const batch = writeBatch(db);
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    await batch.commit();
  }
};

// Clear all messages for current user (for user-initiated clear history)
export const clearUserMessages = async (uid: string) => {
  if (useMock) {
    console.log('Mock mode: Chat history cleared');
    localStorage.removeItem(`firebot_chats_${uid}`);
    return;
  }
  return deleteUserMessages(uid);
};

export const updateUserMessage = async (uid: string, messageId: string, newText: string) => {
  if (useMock) {
    const key = `firebot_chats_${uid}`;
    const existing: ChatLog[] = JSON.parse(localStorage.getItem(key) || '[]');
    const updated = existing.map(msg => msg.id === messageId ? { ...msg, text: newText } : msg);
    localStorage.setItem(key, JSON.stringify(updated));
  } else {
    if (!db) throw new Error("DB not initialized");
    await updateDoc(doc(db, `users/${uid}/chats`, messageId), { text: newText });
  }
};

export const updateAdminUser = async (uid: string, data: Partial<AdminUser>) => {
  if (useMock) {
    // Mock update (persistence limited in mock for user list, except for current user)
    const currentStr = localStorage.getItem(STORAGE_KEY_USER);
    if (currentStr) {
      const current = JSON.parse(currentStr);
      if (current.uid === uid) {
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify({ ...current, ...data }));
      }
    }
  } else {
    if (!db) throw new Error("DB not initialized");
    await updateDoc(doc(db, 'users', uid), data);
  }
};

// --- Global Configuration (V2) ---

export interface GlobalConfig {
  siteTitle?: string;
  themeColor?: string;
  bgImage?: string;
  models?: Array<{ id: string; name: string; url: string; thumbnail?: string }>;
}

const CONFIG_DOC_ID = 'global_settings';

export const getGlobalConfig = async (): Promise<GlobalConfig> => {
  if (useMock) {
    return JSON.parse(localStorage.getItem('firebot_global_config') || '{}');
  } else {
    if (!db) throw new Error("DB not initialized");
    const snap = await getDoc(doc(db, 'settings', CONFIG_DOC_ID));
    return snap.exists() ? snap.data() as GlobalConfig : {};
  }
};


export const updateGlobalConfig = async (config: Partial<GlobalConfig>) => {
  if (useMock) {
    const current = JSON.parse(localStorage.getItem('firebot_global_config') || '{}');
    localStorage.setItem('firebot_global_config', JSON.stringify({ ...current, ...config }));
  } else {
    if (!db) throw new Error("DB not initialized");
    // Use setDoc with merge: true to create if not exists or update
    await setDoc(doc(db, 'settings', CONFIG_DOC_ID), config, { merge: true });
  }
};

// --- Knowledge Base Management ---

/**
 * Add a new knowledge base entry
 */
export const addKnowledgeEntry = async (entry: Omit<KnowledgeEntry, 'id'>): Promise<string> => {
  if (useMock) {
    const mockDb = getMockDB();
    const newEntry: KnowledgeEntry = {
      ...entry,
      id: Date.now().toString(),
    };
    mockDb.push(newEntry);
    saveMockDB(mockDb);
    return newEntry.id;
  } else {
    if (!db) throw new Error("DB not initialized");
    const docRef = await addDoc(collection(db, 'knowledgeBase'), entry);
    return docRef.id;
  }
};


/**
 * Update an existing knowledge base entry
 */
export const updateKnowledgeEntry = async (id: string, updates: Partial<KnowledgeEntry>): Promise<void> => {
  if (useMock) {
    const db = getMockDB();
    const index = db.findIndex(e => e.id === id);
    if (index >= 0) {
      db[index] = { ...db[index], ...updates };
      saveMockDB(db);
    }
  } else {
    if (!db) throw new Error("DB not initialized");
    await updateDoc(doc(db, 'knowledgeBase', id), updates);
  }
};

/**
 * Delete a knowledge base entry
 */
export const deleteKnowledgeEntry = async (id: string): Promise<void> => {
  if (useMock) {
    const db = getMockDB();
    const filtered = db.filter(e => e.id !== id);
    saveMockDB(filtered);
  } else {
    if (!db) throw new Error("DB not initialized");
    await deleteDoc(doc(db, 'knowledgeBase', id));
  }
};

/**
 * Get all knowledge base entries
 */
export const getAllKnowledgeEntries = async (): Promise<KnowledgeEntry[]> => {
  if (useMock) {
    return getMockDB();
  } else {
    if (!db) throw new Error("DB not initialized");
    const snapshot = await getDocs(collection(db, 'knowledgeBase'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as KnowledgeEntry));
  }
};

// --- Feedback Management ---

export interface FeedbackEntry {
  id: string;
  name: string;
  email: string;
  feedbackType: 'bug' | 'feature' | 'general';
  message: string;
  userProfile: string; // displayName
  selectedModel: string;
  language: string;
  timestamp: number;
  status: 'new' | 'resolved' | 'archived';
  adminNotes?: string;
}

const STORAGE_KEY_FEEDBACK = 'firebot_feedback';

/**
 * Save feedback submission
 */
export const saveFeedback = async (feedback: Omit<FeedbackEntry, 'id' | 'status'>): Promise<string> => {
  if (useMock) {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY_FEEDBACK) || '[]');
    const newFeedback: FeedbackEntry = {
      ...feedback,
      id: 'feedback_' + Date.now(),
      status: 'new'
    };
    existing.push(newFeedback);
    localStorage.setItem(STORAGE_KEY_FEEDBACK, JSON.stringify(existing));
    return newFeedback.id;
  } else {
    if (!db) throw new Error("DB not initialized");
    const docRef = await addDoc(collection(db, 'feedback'), {
      ...feedback,
      status: 'new'
    });
    return docRef.id;
  }
};

/**
 * Get all feedback entries (admin only)
 */
export const getAllFeedback = async (): Promise<FeedbackEntry[]> => {
  if (useMock) {
    const feedback = JSON.parse(localStorage.getItem(STORAGE_KEY_FEEDBACK) || '[]');
    return feedback.sort((a: FeedbackEntry, b: FeedbackEntry) => b.timestamp - a.timestamp);
  } else {
    if (!db) throw new Error("DB not initialized");
    const q = query(collection(db, 'feedback'), orderBy('timestamp', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FeedbackEntry));
  }
};

/**
 * Update feedback status and optionally add admin notes
 */
export const updateFeedbackStatus = async (id: string, status: 'new' | 'resolved' | 'archived', adminNotes?: string): Promise<void> => {
  if (useMock) {
    const feedback = JSON.parse(localStorage.getItem(STORAGE_KEY_FEEDBACK) || '[]');
    const updated = feedback.map((f: FeedbackEntry) =>
      f.id === id ? { ...f, status, adminNotes: adminNotes || f.adminNotes } : f
    );
    localStorage.setItem(STORAGE_KEY_FEEDBACK, JSON.stringify(updated));
  } else {
    if (!db) throw new Error("DB not initialized");
    const updates: any = { status };
    if (adminNotes !== undefined) updates.adminNotes = adminNotes;
    await updateDoc(doc(db, 'feedback', id), updates);
  }
};

/**
 * Delete a feedback entry
 */
export const deleteFeedback = async (id: string): Promise<void> => {
  if (useMock) {
    const feedback = JSON.parse(localStorage.getItem(STORAGE_KEY_FEEDBACK) || '[]');
    const filtered = feedback.filter((f: FeedbackEntry) => f.id !== id);
    localStorage.setItem(STORAGE_KEY_FEEDBACK, JSON.stringify(filtered));
  } else {
    if (!db) throw new Error("DB not initialized");
    await deleteDoc(doc(db, 'feedback', id));
  }
};