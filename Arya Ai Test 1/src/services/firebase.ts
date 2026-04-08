
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
    getFirestore, collection, onSnapshot, addDoc, deleteDoc, doc, setDoc, updateDoc, writeBatch, getDocs,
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
}

// --- State ---
let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let useMock = true;

// --- Mock Data Constants ---
const STORAGE_KEY_DB = 'firebot_db_v1';
const STORAGE_KEY_USER = 'firebot_user_v1';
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

        const q = query(collection(db, 'knowledge'), orderBy('topic'));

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

export const addKnowledgeEntry = async (entry: Omit<KnowledgeEntry, 'id'>) => {
    if (useMock) {
        const entries = getMockDB();
        const newEntry = { ...entry, id: 'mock_' + Date.now() };
        entries.push(newEntry);
        entries.sort((a, b) => a.topic.localeCompare(b.topic));
        saveMockDB(entries);
    } else {
        if (!db) throw new Error("Database not initialized");
        await addDoc(collection(db, 'knowledge'), entry);
    }
};

export const deleteKnowledgeEntry = async (id: string) => {
    if (useMock) {
        let entries = getMockDB();
        entries = entries.filter(e => e.id !== id);
        saveMockDB(entries);
    } else {
        if (!db) throw new Error("Database not initialized");
        await deleteDoc(doc(db, 'knowledge', id));
    }
};

// --- Auth Services ---

export const subscribeToAuth = (callback: (user: User | null) => void) => {
    if (useMock) {
        mockAuthListener = callback;
        const stored = localStorage.getItem(STORAGE_KEY_USER);
        if (stored) {
            try { callback(JSON.parse(stored)); } catch { callback(null); }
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
        if (!email.includes('@')) throw new Error("Invalid email");

        const user: User = {
            uid: 'mock_' + Date.now(),
            email,
            displayName: email.split('@')[0]
        };
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
        if (mockAuthListener) mockAuthListener(user);
        return user;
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
        const user: User = { uid: 'mock_' + Date.now(), email, displayName: name };
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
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
    disabled?: boolean;
    createdAt?: string;
}

export const getAllUsers = async (): Promise<AdminUser[]> => {
    if (useMock) {
        // In mock mode, we just return the current user if exists, plus some fake ones
        const current = localStorage.getItem(STORAGE_KEY_USER);
        const users: AdminUser[] = [];
        if (current) users.push(JSON.parse(current));

        // Add some mock users for demonstration
        users.push(
            { uid: 'mock_1', email: 'alice@example.com', displayName: 'Alice', disabled: false, createdAt: new Date().toISOString() },
            { uid: 'mock_2', email: 'bob@example.com', displayName: 'Bob', disabled: true, createdAt: new Date().toISOString() }
        );

        return users;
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
        const batch = writeBatch(db); // Need to import writeBatch
        snapshot.docs.forEach((doc) => {
            batch.delete(doc.ref);
        });
        await batch.commit();
    }
};
