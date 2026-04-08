import React, { useState, useEffect, Suspense } from 'react';
import {
    Users, MessageSquare, Settings, LogOut, CheckCircle, Search, Key,
    Video, Edit3, Trash2, Save, Layout, Smartphone, Monitor, Shield, Activity, Zap, Database, Mail, Bug, Lightbulb, MessageCircle
} from 'lucide-react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import {
    getAllUsers, toggleUserStatus, getUserMessages, deleteUserMessages, updateUserMessage,
    AdminUser, ChatLog, logoutAdmin, GlobalConfig, getGlobalConfig, updateGlobalConfig, updateAdminUser,
    addKnowledgeEntry, updateKnowledgeEntry, deleteKnowledgeEntry, getAllKnowledgeEntries,
    getAllFeedback, updateFeedbackStatus, deleteFeedback, FeedbackEntry
} from '../services/firebase';
import { getApiUsageStats, ApiUsageStats } from '../services/groq';
import { KnowledgeEntry } from '../types';

// Simple Error Boundary for Model Preview
class ModelErrorBoundary extends React.Component<{ fallback: React.ReactNode, children: React.ReactNode }, { hasError: boolean }> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: any) {
        return { hasError: true };
    }

    componentDidCatch(error: any, errorInfo: any) {
        console.error("Model Preview Error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return this.props.fallback;
        }

        return this.props.children;
    }
}

// Model Preview Component - Properly uses useGLTF hook at top level
interface ModelPreviewProps {
    modelPath: string;
}

const ModelPreview: React.FC<ModelPreviewProps> = ({ modelPath }) => {
    const { scene } = useGLTF(modelPath);
    return (
        <group position={[0, -1.0, 0]} scale={1.3}>
            <primitive object={scene.clone()} />
        </group>
    );
};

interface AdminDashboardProps {
    onLogout: () => void;
}


type AdminView = 'users' | 'chats' | 'ui' | 'models' | 'settings' | 'api-usage' | 'training' | 'feedback';

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onLogout }) => {
    const [activeView, setActiveView] = useState<AdminView>('users');
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
    const [userChats, setUserChats] = useState<ChatLog[]>([]);

    // Global Config State
    const [globalConfig, setGlobalConfig] = useState<GlobalConfig>({});

    // UI State for Loaders/Notifications
    const [loading, setLoading] = useState(false);
    const [chatLoading, setChatLoading] = useState(false);
    const [notification, setNotification] = useState<string | null>(null);

    // Editing State (Message or User)
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [editMessageText, setEditMessageText] = useState('');

    // API Usage State
    const [apiUsage, setApiUsage] = useState<ApiUsageStats | null>(null);

    // AI Training State
    const [knowledgeEntries, setKnowledgeEntries] = useState<KnowledgeEntry[]>([]);
    const [newQuestion, setNewQuestion] = useState('');
    const [newResponse, setNewResponse] = useState('');
    const [newTopic, setNewTopic] = useState('');
    const [editingEntry, setEditingEntry] = useState<KnowledgeEntry | null>(null);

    // Feedback State
    const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);
    const [selectedFeedback, setSelectedFeedback] = useState<FeedbackEntry | null>(null);
    const [feedbackLoading, setFeedbackLoading] = useState(false);
    const [feedbackFilter, setFeedbackFilter] = useState<'all' | 'new' | 'resolved' | 'archived'>('all');

    useEffect(() => {
        loadUsers();
        fetchGlobalConfig();
        loadApiUsage();
    }, []);

    useEffect(() => {
        if (activeView === 'api-usage') {
            loadApiUsage();
        } else if (activeView === 'training') {
            loadKnowledgeEntries();
        } else if (activeView === 'feedback') {
            loadFeedback();
        }
    }, [activeView]);

    const showNotification = (msg: string) => {
        setNotification(msg);
        setTimeout(() => setNotification(null), 3000);
    };

    const loadUsers = async () => {
        setLoading(true);
        try {
            const data = await getAllUsers();
            setUsers(data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const fetchGlobalConfig = async () => {
        try {
            const cfg = await getGlobalConfig();
            setGlobalConfig(cfg);
        } catch (e) { console.error(e); }
    };

    const loadApiUsage = () => {
        const stats = getApiUsageStats();
        setApiUsage(stats);
    };

    // --- AI Training Management ---

    const loadKnowledgeEntries = async () => {
        try {
            const entries = await getAllKnowledgeEntries();
            setKnowledgeEntries(entries);
        } catch (e) {
            console.error('Failed to load knowledge entries:', e);
        }
    };

    const handleAddEntry = async () => {
        if (!newQuestion.trim() || !newResponse.trim()) {
            showNotification('Question and Response are required');
            return;
        }

        try {
            const keywords = newQuestion.toLowerCase().split(' ').filter(w => w.length > 2);
            await addKnowledgeEntry({
                topic: newTopic || 'General',
                keywords,
                response: newResponse
            });
            setNewQuestion('');
            setNewResponse('');
            setNewTopic('');
            await loadKnowledgeEntries();
            showNotification('Training entry added successfully!');
        } catch (e) {
            console.error('Failed to add entry:', e);
            showNotification('Failed to add entry');
        }
    };

    const handleUpdateEntry = async () => {
        if (!editingEntry) return;

        try {
            const keywords = newQuestion.toLowerCase().split(' ').filter(w => w.length > 2);
            await updateKnowledgeEntry(editingEntry.id, {
                topic: newTopic,
                keywords,
                response: newResponse
            });
            setEditingEntry(null);
            setNewQuestion('');
            setNewResponse('');
            setNewTopic('');
            await loadKnowledgeEntries();
            showNotification('Entry updated successfully!');
        } catch (e) {
            console.error('Failed to update entry:', e);
            showNotification('Failed to update entry');
        }
    };

    const handleDeleteEntry = async (id: string) => {
        if (!confirm('Are you sure you want to delete this training entry?')) return;

        try {
            await deleteKnowledgeEntry(id);
            await loadKnowledgeEntries();
            showNotification('Entry deleted successfully!');
        } catch (e) {
            console.error('Failed to delete entry:', e);
            showNotification('Failed to delete entry');
        }
    };

    const startEditEntry = (entry: KnowledgeEntry) => {
        setEditingEntry(entry);
        setNewQuestion(entry.keywords.join(' '));
        setNewResponse(entry.response);
        setNewTopic(entry.topic);
    };

    const cancelEdit = () => {
        setEditingEntry(null);
        setNewQuestion('');
        setNewResponse('');
        setNewTopic('');
    };

    // --- Feedback Management ---

    const loadFeedback = async () => {
        setFeedbackLoading(true);
        try {
            const data = await getAllFeedback();
            setFeedback(data);
        } catch (e) {
            console.error('Error loading feedback:', e);
        } finally {
            setFeedbackLoading(false);
        }
    };

    const handleUpdateFeedbackStatus = async (id: string, status: 'new' | 'resolved' | 'archived') => {
        await updateFeedbackStatus(id, status);
        await loadFeedback();
        if (selectedFeedback?.id === id) {
            setSelectedFeedback({ ...selectedFeedback, status });
        }
        showNotification(`Feedback marked as ${status}`);
    };

    const handleDeleteFeedback = async (id: string) => {
        if (!confirm("Are you sure you want to delete this feedback?")) return;
        await deleteFeedback(id);
        await loadFeedback();
        setSelectedFeedback(null);
        showNotification('Feedback deleted successfully');
    };

    const filteredFeedback = feedbackFilter === 'all'
        ? feedback
        : feedback.filter(f => f.status === feedbackFilter);

    const getFeedbackTypeIcon = (type: string) => {
        switch (type) {
            case 'bug': return <Bug size={16} className="text-red-400" />;
            case 'feature': return <Lightbulb size={16} className="text-yellow-400" />;
            default: return <MessageCircle size={16} className="text-blue-400" />;
        }
    };

    // --- User Management ---

    const handleUserSelect = async (user: AdminUser) => {
        setSelectedUser(user);
        if (activeView === 'chats') {
            loadChats(user.uid);
        }
    };

    const handleToggleStatus = async (user: AdminUser) => {
        const newStatus = !user.disabled;
        await toggleUserStatus(user.uid, newStatus);
        setUsers(users.map(u => u.uid === user.uid ? { ...u, disabled: newStatus } : u));
        if (selectedUser?.uid === user.uid) setSelectedUser({ ...selectedUser, disabled: newStatus });
        showNotification(`User ${newStatus ? 'Disabled' : 'Enabled'}`);
    };

    const handleToggleRole = async (user: AdminUser) => {
        const newRole = user.role === 'admin' ? 'user' : 'admin';
        await updateAdminUser(user.uid, { role: newRole });
        setUsers(users.map(u => u.uid === user.uid ? { ...u, role: newRole } : u));
        if (selectedUser?.uid === user.uid) setSelectedUser({ ...selectedUser, role: newRole });
        showNotification(`User ${newRole === 'admin' ? 'Promoted' : 'Demoted'}`);
    };

    // --- Chat Management ---

    const loadChats = async (uid: string) => {
        setChatLoading(true);
        try {
            const chats = await getUserMessages(uid);
            setUserChats(chats);
        } catch (e) { console.error(e); }
        finally { setChatLoading(false); }
    };

    const handleEditMessage = (chat: ChatLog) => {
        setEditingMessageId(chat.id);
        setEditMessageText(chat.text);
    };

    const handleSaveMessageEdit = async (uid: string) => {
        if (!editingMessageId) return;
        await updateUserMessage(uid, editingMessageId, editMessageText);
        setUserChats(prev => prev.map(c => c.id === editingMessageId ? { ...c, text: editMessageText } : c));
        setEditingMessageId(null);
        showNotification("Message Updated");
    };

    // --- Global Config Management ---

    const handleSaveGlobalConfig = async () => {
        await updateGlobalConfig(globalConfig);
        showNotification("Global Configuration Saved");
    };

    return (
        <div className="flex h-screen bg-[#0a0a0f] text-gray-100 font-sans overflow-hidden">
            {/* V2 Sidebar */}
            <aside className="w-64 bg-black/40 backdrop-blur-xl border-r border-white/5 flex flex-col z-20">
                <div className="p-6 border-b border-white/5">
                    <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
                        Admin V2
                    </h1>
                    <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">Control Center</p>
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    {[
                        { id: 'users', label: 'Users', icon: Users },
                        { id: 'chats', label: 'Chat Editor', icon: MessageSquare },
                        { id: 'feedback', label: 'Feedback', icon: Mail, badge: feedback.filter(f => f.status === 'new').length },
                        { id: 'models', label: 'Models', icon: Video },
                        { id: 'training', label: 'AI Training', icon: Edit3 },
                        { id: 'api-usage', label: 'API Usage', icon: Activity },
                        { id: 'settings', label: 'System', icon: Settings },
                    ].map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveView(item.id as AdminView)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${activeView === item.id
                                ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
                                : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'}`}
                        >
                            <item.icon size={18} className={`transition-colors ${activeView === item.id ? 'text-blue-400' : 'text-gray-500 group-hover:text-white'}`} />
                            <span className="text-sm font-medium">{item.label}</span>
                            {'badge' in item && item.badge > 0 && (
                                <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                                    {item.badge}
                                </span>
                            )}
                            {activeView === item.id && !('badge' in item && item.badge > 0) && <div className="ml-auto w-1.5 h-1.5 bg-blue-400 rounded-full shadow-[0_0_8px_rgba(96,165,250,0.8)]" />}
                        </button>
                    ))}
                </nav>

                <div className="p-4 border-t border-white/5">
                    <button
                        onClick={onLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 transition-colors border border-transparent hover:border-red-500/20"
                    >
                        <LogOut size={18} />
                        <span className="text-sm font-medium">Terminate Session</span>
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col bg-gradient-to-br from-[#0a0a0f] to-[#13131f] relative overflow-hidden">

                {/* Notification Toast */}
                {notification && (
                    <div className="absolute top-6 right-6 bg-green-500/20 text-green-400 border border-green-500/30 px-6 py-3 rounded-xl backdrop-blur-md shadow-lg animate-in slide-in-from-top-4 flex items-center gap-3 z-50">
                        <CheckCircle size={18} />
                        <span className="text-sm font-medium">{notification}</span>
                    </div>
                )}

                {/* --- USERS VIEW --- */}
                {activeView === 'users' && (
                    <div className="flex-1 p-8 overflow-y-auto">
                        <div className="flex justify-between items-center mb-8">
                            <h2 className="text-2xl font-bold text-white">User Directory</h2>
                            <div className="relative">
                                <Search className="absolute left-4 top-3 text-gray-500" size={16} />
                                <input
                                    type="text"
                                    placeholder="Search database..."
                                    className="bg-black/20 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-blue-500/50 outline-none w-64"
                                />
                            </div>
                        </div>

                        {/* Administrators Section */}
                        <div className="mb-10">
                            <h3 className="text-lg font-bold text-blue-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Shield size={16} /> Administrators
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {users.filter(u => u.role === 'admin').map(user => (
                                    <div key={user.uid} className="bg-blue-900/10 border border-blue-500/20 rounded-2xl p-6 hover:border-blue-500/50 transition-all group relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center text-xl font-bold text-blue-400">
                                                {user.displayName?.[0]?.toUpperCase() || 'A'}
                                            </div>
                                            <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${user.disabled ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
                                                {user.disabled ? 'Inactive' : 'Active'}
                                            </div>
                                        </div>
                                        <h3 className="font-semibold text-white truncate flex items-center gap-2">
                                            {user.displayName || 'Unnamed User'}
                                            <Shield size={12} className="text-blue-400" />
                                        </h3>
                                        <p className="text-xs text-gray-400 truncate mb-6">{user.email}</p>

                                        <div className="flex flex-col gap-2">
                                            <button
                                                onClick={() => handleToggleRole(user)}
                                                className="w-full py-2 rounded-lg text-xs font-bold uppercase tracking-wider border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors"
                                            >
                                                Revoke Access
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Regular Users Section */}
                        <div>
                            <h3 className="text-lg font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Users size={16} /> Registered Users
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {users.filter(u => u.role !== 'admin').map(user => (
                                    <div key={user.uid} className="bg-black/20 border border-white/5 rounded-2xl p-6 hover:border-gray-500/30 transition-all group">
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center text-xl font-bold text-gray-400 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                                                {user.displayName?.[0]?.toUpperCase() || 'U'}
                                            </div>
                                            <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${user.disabled ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
                                                {user.disabled ? 'Inactive' : 'Active'}
                                            </div>
                                        </div>
                                        <h3 className="font-semibold text-white truncate text-lg">
                                            {user.displayName || 'Unnamed User'}
                                        </h3>
                                        <p className="text-xs text-gray-500 truncate mb-6">{user.email}</p>

                                        <div className="flex flex-col gap-2">
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleToggleStatus(user)}
                                                    className="flex-1 py-2 rounded-lg bg-gray-800 text-xs font-medium text-gray-300 hover:bg-gray-700 transition-colors"
                                                >
                                                    {user.disabled ? 'Enable' : 'Disable'}
                                                </button>
                                                <button
                                                    onClick={() => { setSelectedUser(user); setActiveView('chats'); loadChats(user.uid); }}
                                                    className="flex-1 py-2 rounded-lg border border-purple-500/30 text-purple-400 text-xs font-medium hover:bg-purple-500/10 transition-colors"
                                                >
                                                    View Chats
                                                </button>
                                            </div>
                                            <button
                                                onClick={() => handleToggleRole(user)}
                                                className="w-full py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-green-500/30 text-green-400 hover:bg-green-500/10 transition-colors"
                                            >
                                                Make Admin
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* --- CHATS VIEW (EDITOR) --- */}
                {activeView === 'chats' && (
                    <div className="flex flex-1 h-full">
                        {/* User Selector Sidebar */}
                        <div className="w-80 border-r border-white/5 bg-black/10 overflow-y-auto">
                            <div className="p-4 border-b border-white/5"><h3 className="text-xs font-bold text-gray-500 uppercase">Select Target</h3></div>
                            {users.map(u => (
                                <div
                                    key={u.uid}
                                    onClick={() => handleUserSelect(u)}
                                    className={`p-4 cursor-pointer hover:bg-white/5 border-l-2 transition-all ${selectedUser?.uid === u.uid ? 'border-blue-500 bg-blue-500/5' : 'border-transparent'}`}
                                >
                                    <div className="text-sm font-medium text-white">{u.displayName}</div>
                                    <div className="text-xs text-gray-500 truncate">{u.email}</div>
                                </div>
                            ))}
                        </div>

                        {/* Chat Editor */}
                        <div className="flex-1 flex flex-col h-full bg-[#0d0d14]">
                            {selectedUser ? (
                                <>
                                    <div className="p-6 border-b border-white/5 flex justify-between items-center">
                                        <div>
                                            <h2 className="text-lg font-bold text-white flex items-center gap-2">
                                                Editing: <span className="text-blue-400">{selectedUser.displayName}</span>
                                            </h2>
                                            <p className="text-xs text-gray-500">Modify history or delete messages</p>
                                        </div>
                                    </div>
                                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                                        {chatLoading ? (
                                            <div className="text-center text-gray-500">Decrypting logs...</div>
                                        ) : userChats.length === 0 ? (
                                            <div className="text-center text-gray-600 mt-20">No history found.</div>
                                        ) : (
                                            userChats.map(chat => (
                                                <div key={chat.id} className={`flex ${chat.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                    <div className={`max-w-[70%] group relative ${chat.sender === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>

                                                        {editingMessageId === chat.id ? (
                                                            <div className="bg-gray-800 p-3 rounded-2xl w-full min-w-[300px] border border-blue-500/50">
                                                                <textarea
                                                                    value={editMessageText}
                                                                    onChange={(e) => setEditMessageText(e.target.value)}
                                                                    className="w-full bg-black/30 text-sm text-white p-2 rounded focus:outline-none"
                                                                    rows={3}
                                                                />
                                                                <div className="flex justify-end gap-2 mt-2">
                                                                    <button onClick={() => setEditingMessageId(null)} className="text-xs text-gray-400 hover:text-white">Cancel</button>
                                                                    <button onClick={() => handleSaveMessageEdit(selectedUser.uid)} className="text-xs bg-blue-600 px-3 py-1 rounded text-white flex items-center gap-1">
                                                                        <Save size={12} /> Save
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <div className={`rounded-2xl px-5 py-3 text-sm ${chat.sender === 'user' ? 'bg-blue-600/20 text-blue-100' : 'bg-gray-800 text-gray-300'}`}>
                                                                    {chat.text}
                                                                </div>
                                                                <div className="absolute top-0 -right-8 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1">
                                                                    <button onClick={() => handleEditMessage(chat)} className="p-1.5 bg-gray-800 rounded-lg text-gray-400 hover:text-blue-400"><Edit3 size={14} /></button>
                                                                    <button className="p-1.5 bg-gray-800 rounded-lg text-gray-400 hover:text-red-400"><Trash2 size={14} /></button>
                                                                </div>
                                                                <div className="text-[10px] text-gray-600 mt-1 px-1">
                                                                    {new Date(chat.timestamp).toLocaleTimeString()}
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex items-center justify-center text-gray-600">Select a user to edit logs</div>
                            )}
                        </div>
                    </div>
                )}

                {/* --- UI EDITOR VIEW REMOVED --- */}

                {/* --- MODELS VIEW --- */}
                {activeView === 'models' && (
                    <div className="flex-1 p-8 overflow-y-auto">
                        <h2 className="text-2xl font-bold text-white mb-6">Avatar Models</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {/* Merlin Model */}
                            <div className="bg-black/20 border border-white/5 rounded-2xl p-6 hover:border-blue-500/30 transition-all group">
                                <div className="aspect-square bg-gradient-to-b from-gray-800 to-gray-900 rounded-xl mb-4 overflow-hidden relative">
                                    <Canvas camera={{ position: [0, 0, 3], fov: 35 }}>
                                        <ambientLight intensity={0.5} />
                                        <spotLight position={[5, 5, 5]} angle={0.3} penumbra={1} intensity={1} />
                                        <pointLight position={[-5, 3, -5]} intensity={0.3} color="#4080ff" />
                                        <ModelErrorBoundary fallback={<mesh><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="red" /></mesh>}>
                                            <Suspense fallback={null}>
                                                <ModelPreview modelPath="/models/Merlin.glb" />
                                            </Suspense>
                                        </ModelErrorBoundary>
                                        <OrbitControls enableZoom={true} enablePan={true} maxPolarAngle={Math.PI / 2} minPolarAngle={Math.PI / 4} />
                                    </Canvas>
                                    <div className="absolute top-2 right-2 px-2 py-1 bg-blue-500/80 text-white text-xs font-bold rounded">
                                        DEFAULT
                                    </div>
                                </div>
                                <h3 className="text-lg font-bold text-white mb-2">Merlin</h3>
                                <p className="text-sm text-gray-400 mb-3">Professional British assistant with expertise in complex queries</p>
                                <div className="flex gap-2 text-xs">
                                    <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded">Primary</span>
                                    <span className="px-2 py-1 bg-gray-700 text-gray-300 rounded">GLB</span>
                                </div>
                            </div>

                            {/* Aarya Model */}
                            <div className="bg-black/20 border border-white/5 rounded-2xl p-6 hover:border-purple-500/30 transition-all group">
                                <div className="aspect-square bg-gradient-to-b from-purple-900/20 to-gray-900 rounded-xl mb-4 overflow-hidden relative">
                                    <Canvas camera={{ position: [0, 0, 3], fov: 35 }}>
                                        <ambientLight intensity={0.5} />
                                        <spotLight position={[5, 5, 5]} angle={0.3} penumbra={1} intensity={1} />
                                        <pointLight position={[-5, 3, -5]} intensity={0.3} color="#b080ff" />
                                        <ModelErrorBoundary fallback={<mesh><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="red" /></mesh>}>
                                            <Suspense fallback={null}>
                                                <ModelPreview modelPath="/models/Aarya.glb" />
                                            </Suspense>
                                        </ModelErrorBoundary>
                                        <OrbitControls enableZoom={true} enablePan={true} maxPolarAngle={Math.PI / 2} minPolarAngle={Math.PI / 4} />
                                    </Canvas>
                                </div>
                                <h3 className="text-lg font-bold text-white mb-2">Aarya</h3>
                                <p className="text-sm text-gray-400 mb-3">Warm American companion with friendly conversational style</p>
                                <div className="flex gap-2 text-xs">
                                    <span className="px-2 py-1 bg-purple-500/20 text-purple-300 rounded">Alternative</span>
                                    <span className="px-2 py-1 bg-gray-700 text-gray-300 rounded">GLB</span>
                                </div>
                            </div>

                            {/* Priya Model */}
                            <div className="bg-black/20 border border-white/5 rounded-2xl p-6 hover:border-pink-500/30 transition-all group">
                                <div className="aspect-square bg-gradient-to-b from-pink-900/20 to-gray-900 rounded-xl mb-4 overflow-hidden relative">
                                    <Canvas camera={{ position: [0, 0, 3], fov: 35 }}>
                                        <ambientLight intensity={0.5} />
                                        <spotLight position={[5, 5, 5]} angle={0.3} penumbra={1} intensity={1} />
                                        <pointLight position={[-5, 3, -5]} intensity={0.3} color="#ff80b0" />
                                        <ModelErrorBoundary fallback={<mesh><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="red" /></mesh>}>
                                            <Suspense fallback={null}>
                                                <ModelPreview modelPath="/models/Diya.glb" />
                                            </Suspense>
                                        </ModelErrorBoundary>
                                        <OrbitControls enableZoom={true} enablePan={true} maxPolarAngle={Math.PI / 2} minPolarAngle={Math.PI / 4} />
                                    </Canvas>
                                </div>
                                <h3 className="text-lg font-bold text-white mb-2">Priya</h3>
                                <p className="text-sm text-gray-400 mb-3">Gentle voice assistant with soft and caring personality</p>
                                <div className="flex gap-2 text-xs">
                                    <span className="px-2 py-1 bg-pink-500/20 text-pink-300 rounded">Alternative</span>
                                    <span className="px-2 py-1 bg-gray-700 text-gray-300 rounded">GLB</span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                            <p className="text-sm text-blue-300">
                                <strong>Tip:</strong> Click and drag on any model to rotate and preview from different angles. These are the same 3D models used in the main chat interface.
                            </p>
                        </div>
                    </div>
                )}


                {/* --- API USAGE VIEW --- */}
                {activeView === 'api-usage' && (
                    <div className="flex-1 p-8 overflow-y-auto">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-3">
                                <Activity className="text-blue-400" size={28} />
                                API Usage Monitoring
                            </h2>
                            <p className="text-gray-400 text-sm">Track Groq API usage and remaining quotas in real-time</p>
                        </div>

                        {apiUsage ? (
                            <div className="space-y-6">
                                {/* API Stats Cards */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Daily Requests Card */}
                                    <div className="bg-black/20 border border-blue-500/20 rounded-2xl p-6">
                                        <div className="flex items-center justify-between mb-4">
                                            <div>
                                                <h3 className="text-white font-medium mb-1">Daily Requests</h3>
                                                <p className="text-gray-400 text-xs">24-hour limit</p>
                                            </div>
                                            <Zap className="text-blue-400" size={24} />
                                        </div>

                                        <div className="mb-3">
                                            <div className="flex items-baseline gap-2 mb-2">
                                                <span className="text-3xl font-bold text-white">
                                                    {apiUsage.requestsRemaining.toLocaleString()}
                                                </span>
                                                <span className="text-gray-400 text-sm">/ {apiUsage.requestsLimit.toLocaleString()}</span>
                                            </div>

                                            {/* Progress Bar */}
                                            <div className="w-full bg-gray-800 rounded-full h-2.5 overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all ${(apiUsage.requestsRemaining / apiUsage.requestsLimit) > 0.5
                                                        ? 'bg-green-500'
                                                        : (apiUsage.requestsRemaining / apiUsage.requestsLimit) > 0.2
                                                            ? 'bg-yellow-500'
                                                            : 'bg-red-500'
                                                        }`}
                                                    style={{ width: `${(apiUsage.requestsRemaining / apiUsage.requestsLimit) * 100}%` }}
                                                />
                                            </div>
                                        </div>

                                        <p className="text-xs text-gray-500">
                                            {((apiUsage.requestsRemaining / apiUsage.requestsLimit) * 100).toFixed(1)}% remaining
                                        </p>
                                    </div>

                                    {/* Per-Minute Tokens Card */}
                                    <div className="bg-black/20 border border-purple-500/20 rounded-2xl p-6">
                                        <div className="flex items-center justify-between mb-4">
                                            <div>
                                                <h3 className="text-white font-medium mb-1">Token Limit</h3>
                                                <p className="text-gray-400 text-xs">Per minute</p>
                                            </div>
                                            <Zap className="text-purple-400" size={24} />
                                        </div>

                                        <div className="mb-3">
                                            <div className="flex items-baseline gap-2 mb-2">
                                                <span className="text-3xl font-bold text-white">
                                                    {apiUsage.tokensRemaining.toLocaleString()}
                                                </span>
                                                <span className="text-gray-400 text-sm">/ {apiUsage.tokensLimit.toLocaleString()}</span>
                                            </div>

                                            {/* Progress Bar */}
                                            <div className="w-full bg-gray-800 rounded-full h-2.5 overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all ${(apiUsage.tokensRemaining / apiUsage.tokensLimit) > 0.5
                                                        ? 'bg-green-500'
                                                        : (apiUsage.tokensRemaining / apiUsage.tokensLimit) > 0.2
                                                            ? 'bg-yellow-500'
                                                            : 'bg-red-500'
                                                        }`}
                                                    style={{ width: `${(apiUsage.tokensRemaining / apiUsage.tokensLimit) * 100}%` }}
                                                />
                                            </div>
                                        </div>

                                        <p className="text-xs text-gray-500">
                                            {((apiUsage.tokensRemaining / apiUsage.tokensLimit) * 100).toFixed(1)}% remaining
                                        </p>
                                    </div>
                                </div>

                                {/* Model Info */}
                                <div className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 border border-blue-500/20 rounded-2xl p-6">
                                    <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                                        <Zap className="text-blue-400" size={20} />
                                        Current AI Model
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <p className="text-gray-400 text-xs mb-1">Model</p>
                                            <p className="text-white font-mono text-sm">Llama 3.3 70B</p>
                                        </div>
                                        <div>
                                            <p className="text-gray-400 text-xs mb-1">Provider</p>
                                            <p className="text-white font-mono text-sm">Groq API</p>
                                        </div>
                                        <div>
                                            <p className="text-gray-400 text-xs mb-1">Last Updated</p>
                                            <p className="text-white font-mono text-sm">
                                                {new Date(apiUsage.lastUpdated).toLocaleTimeString()}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Limits Info */}
                                <div className="bg-black/20 border border-white/5 rounded-2xl p-6">
                                    <h3 className="text-white font-medium mb-4">Rate Limits (Free Tier)</h3>
                                    <div className="space-y-3 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-400">Daily Requests</span>
                                            <span className="text-white font-mono">14,400</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-400">Requests Per Minute</span>
                                            <span className="text-white font-mono">30</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-400">Tokens Per Minute</span>
                                            <span className="text-white font-mono">6,000</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Refresh Button */}
                                <button
                                    onClick={loadApiUsage}
                                    className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                                >
                                    <Activity size={18} />
                                    Refresh Usage Stats
                                </button>
                            </div>
                        ) : (
                            <div className="bg-black/20 border border-yellow-500/20 rounded-2xl p-8 text-center">
                                <Activity className="mx-auto mb-4 text-yellow-400" size={48} />
                                <h3 className="text-white font-medium mb-2">No Usage Data Available</h3>
                                <p className="text-gray-400 text-sm mb-4">
                                    API usage statistics will appear here after your first request.
                                </p>
                                <p className="text-xs text-gray-500">
                                    Try sending a message to the chatbot to generate API usage data.
                                </p>
                            </div>
                        )}

                        {/* Help Section */}
                        <div className="mt-6 bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                            <p className="text-sm text-blue-300">
                                <strong>Note:</strong> These stats are estimated based on client-side tracking.
                                For accurate real-time usage, visit{' '}
                                <a
                                    href="https://console.groq.com"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="underline hover:text-blue-200"
                                >
                                    Groq Console
                                </a>
                                .
                            </p>
                        </div>
                    </div>
                )}

                {/* --- AI TRAINING VIEW --- */}
                {activeView === 'training' && (
                    <div className="flex-1 p-8 overflow-y-auto">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-3">
                                <Edit3 className="text-green-400" size={28} />
                                AI Training & Knowledge Base
                            </h2>
                            <p className="text-gray-400 text-sm">Add custom questions and responses to enhance Aarya AI's knowledge</p>
                        </div>

                        {/* Add/Edit Form */}
                        <div className="bg-gradient-to-br from-green-900/20 to-blue-900/20 border border-green-500/20 rounded-2xl p-6 mb-6">
                            <h3 className="text-white font-medium mb-4">
                                {editingEntry ? 'Edit Training Entry' : 'Add New Training Entry'}
                            </h3>

                            <div className="space-y-4">
                                {/* Topic */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Topic / Category</label>
                                    <input
                                        type="text"
                                        value={newTopic}
                                        onChange={(e) => setNewTopic(e.target.value)}
                                        placeholder="e.g., General, Features, Capabilities"
                                        className="w-full px-4 py-2 bg-black/30 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-500/50"
                                    />
                                </div>

                                {/* Question/Keywords */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Question / Keywords
                                        <span className="text-xs text-gray-500 ml-2">(Space-separated keywords will be extracted)</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={newQuestion}
                                        onChange={(e) => setNewQuestion(e.target.value)}
                                        placeholder="e.g., what can you do? features capabilities"
                                        className="w-full px-4 py-2 bg-black/30 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-500/50"
                                    />
                                </div>

                                {/* Response */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">AI Response</label>
                                    <textarea
                                        value={newResponse}
                                        onChange={(e) => setNewResponse(e.target.value)}
                                        placeholder="Enter the response Aarya AI should give..."
                                        rows={4}
                                        className="w-full px-4 py-2 bg-black/30 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-500/50 resize-none"
                                    />
                                </div>

                                {/* Buttons */}
                                <div className="flex gap-3">
                                    {editingEntry ? (
                                        <>
                                            <button
                                                onClick={handleUpdateEntry}
                                                className="flex-1 py-2.5 px-4 bg-green-600 hover:bg-green-500 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                                            >
                                                <Save size={18} />
                                                Update Entry
                                            </button>
                                            <button
                                                onClick={cancelEdit}
                                                className="px-6 py-2.5 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors"
                                            >
                                                Cancel
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            onClick={handleAddEntry}
                                            className="flex-1 py-2.5 px-4 bg-green-600 hover:bg-green-500 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                                        >
                                            <Edit3 size={18} />
                                            Add Training Entry
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Knowledge Base Entries List */}
                        <div>
                            <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                                <Database size={20} className="text-blue-400" />
                                Current Knowledge Base ({knowledgeEntries.length} entries)
                            </h3>

                            {knowledgeEntries.length === 0 ? (
                                <div className="bg-black/20 border border-yellow-500/20 rounded-2xl p-8 text-center">
                                    <Edit3 className="mx-auto mb-4 text-yellow-400" size={48} />
                                    <h4 className="text-white font-medium mb-2">No Training Data Yet</h4>
                                    <p className="text-gray-400 text-sm">
                                        Add your first training entry above to start customizing Aarya AI's responses.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-4">
                                    {knowledgeEntries.map((entry) => (
                                        <div
                                            key={entry.id}
                                            className="bg-black/20 border border-white/5 rounded-xl p-4 hover:border-green-500/20 transition-all"
                                        >
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 text-xs rounded">
                                                            {entry.topic}
                                                        </span>
                                                        <span className="text-xs text-gray-500">
                                                            {entry.keywords.length} keywords
                                                        </span>
                                                    </div>
                                                    <div className="mb-2">
                                                        <p className="text-xs text-gray-400 mb-1">Keywords:</p>
                                                        <div className="flex flex-wrap gap-1">
                                                            {entry.keywords.map((kw, idx) => (
                                                                <span
                                                                    key={idx}
                                                                    className="px-2 py-0.5 bg-gray-700/50 text-gray-300 text-xs rounded"
                                                                >
                                                                    {kw}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-gray-400 mb-1">Response:</p>
                                                        <p className="text-sm text-white">{entry.response}</p>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col gap-2">
                                                    <button
                                                        onClick={() => startEditEntry(entry)}
                                                        className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
                                                        title="Edit"
                                                    >
                                                        <Edit3 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteEntry(entry.id)}
                                                        className="p-2 bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Help Section */}
                        <div className="mt-6 bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                            <p className="text-sm text-blue-300">
                                <strong>How it works:</strong> When users ask questions, Aarya AI will first search the knowledge base for matching keywords.
                                If a match is found, it will use your custom response. Otherwise, it will fall back to Groq/Gemini AI.
                            </p>
                        </div>
                    </div>
                )}

                {/* --- FEEDBACK VIEW --- */}
                {activeView === 'feedback' && (
                    <div className="flex flex-1 h-full">
                        {/* Feedback List Sidebar */}
                        <div className="w-80 border-r border-white/5 bg-black/10 flex flex-col">
                            <div className="p-4 border-b border-white/5">
                                <h3 className="text-lg font-bold text-white mb-3">User Feedback</h3>
                                <div className="flex gap-2 flex-wrap">
                                    {['all', 'new', 'resolved', 'archived'].map(filter => (
                                        <button
                                            key={filter}
                                            onClick={() => setFeedbackFilter(filter as any)}
                                            className={`px-3 py-1 text-xs rounded-lg transition-colors ${feedbackFilter === filter
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-gray-800 text-gray-400 hover:text-white'
                                                }`}
                                        >
                                            {filter.charAt(0).toUpperCase() + filter.slice(1)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto">
                                {feedbackLoading ? (
                                    <div className="p-8 text-center text-gray-500">Loading...</div>
                                ) : filteredFeedback.length === 0 ? (
                                    <div className="p-8 text-center text-gray-600">
                                        <Mail size={48} className="mx-auto mb-4 opacity-20" />
                                        <p>No feedback found</p>
                                    </div>
                                ) : (
                                    filteredFeedback.map(item => (
                                        <div
                                            key={item.id}
                                            onClick={() => setSelectedFeedback(item)}
                                            className={`p-4 cursor-pointer hover:bg-white/5 border-l-2 transition-all ${selectedFeedback?.id === item.id
                                                ? 'border-blue-500 bg-blue-500/5'
                                                : 'border-transparent'
                                                }`}
                                        >
                                            <div className="flex items-start justify-between mb-2">
                                                <div className="flex items-center gap-2">
                                                    {getFeedbackTypeIcon(item.feedbackType)}
                                                    <span className="font-medium text-white text-sm">{item.name}</span>
                                                </div>
                                                {item.status === 'new' && (
                                                    <span className="bg-red-500/20 text-red-400 text-[10px] px-2 py-0.5 rounded">NEW</span>
                                                )}
                                                {item.status === 'resolved' && (
                                                    <span className="bg-green-500/20 text-green-400 text-[10px] px-2 py-0.5 rounded">RESOLVED</span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-400 line-clamp-2">{item.message}</p>
                                            <div className="text-[10px] text-gray-600 mt-2">
                                                {new Date(item.timestamp).toLocaleDateString()} • {item.userProfile}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Feedback Details */}
                        <div className="flex-1 flex flex-col h-full bg-[#0d0d14]">
                            {selectedFeedback ? (
                                <>
                                    <div className="p-6 border-b border-white/5 flex justify-between items-start">
                                        <div>
                                            <div className="flex items-center gap-2 mb-2">
                                                {getFeedbackTypeIcon(selectedFeedback.feedbackType)}
                                                <h2 className="text-lg font-bold text-white">
                                                    {selectedFeedback.feedbackType === 'bug' ? 'Bug Report' :
                                                        selectedFeedback.feedbackType === 'feature' ? 'Feature Request' : 'General Feedback'}
                                                </h2>
                                            </div>
                                            <p className="text-xs text-gray-500">
                                                From {selectedFeedback.name} • {new Date(selectedFeedback.timestamp).toLocaleString()}
                                            </p>
                                        </div>
                                        <div className="flex gap-2">
                                            {selectedFeedback.status !== 'resolved' && (
                                                <button
                                                    onClick={() => handleUpdateFeedbackStatus(selectedFeedback.id, 'resolved')}
                                                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-green-500/30 text-green-400 hover:bg-green-500/10"
                                                >
                                                    Mark Resolved
                                                </button>
                                            )}
                                            {selectedFeedback.status === 'resolved' && (
                                                <button
                                                    onClick={() => handleUpdateFeedbackStatus(selectedFeedback.id, 'new')}
                                                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-700 text-gray-400"
                                                >
                                                    Reopen
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDeleteFeedback(selectedFeedback.id)}
                                                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-red-500/30 text-red-400 hover:bg-red-500/10 flex items-center gap-1"
                                            >
                                                <Trash2 size={14} /> Delete
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex-1 overflow-y-auto p-6">
                                        <div className="space-y-4">
                                            <div className="bg-black/20 border border-white/5 rounded-xl p-4">
                                                <h3 className="text-sm font-medium text-gray-400 mb-2">Message</h3>
                                                <p className="text-white whitespace-pre-wrap">{selectedFeedback.message}</p>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="bg-black/20 border border-white/5 rounded-xl p-4">
                                                    <h3 className="text-sm font-medium text-gray-400 mb-2">Contact</h3>
                                                    <p className="text-sm text-white">Name: {selectedFeedback.name}</p>
                                                    <p className="text-sm text-white">Email: {selectedFeedback.email || 'Not provided'}</p>
                                                </div>

                                                <div className="bg-black/20 border border-white/5 rounded-xl p-4">
                                                    <h3 className="text-sm font-medium text-gray-400 mb-2">Context</h3>
                                                    <p className="text-sm text-white">Profile: {selectedFeedback.userProfile}</p>
                                                    <p className="text-sm text-white">Model: {selectedFeedback.selectedModel}</p>
                                                    <p className="text-sm text-white">Language: {selectedFeedback.language}</p>
                                                </div>
                                            </div>

                                            <div className="bg-black/20 border border-white/5 rounded-xl p-4">
                                                <h3 className="text-sm font-medium text-gray-400 mb-2">Status</h3>
                                                <span className={`px-3 py-1 rounded-lg text-sm ${selectedFeedback.status === 'new' ? 'bg-red-500/20 text-red-400' :
                                                    selectedFeedback.status === 'resolved' ? 'bg-green-500/20 text-green-400' :
                                                        'bg-gray-500/20 text-gray-400'
                                                    }`}>
                                                    {selectedFeedback.status.charAt(0).toUpperCase() + selectedFeedback.status.slice(1)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex items-center justify-center text-gray-600">
                                    <div className="text-center">
                                        <Mail size={64} className="mx-auto mb-4 opacity-20" />
                                        <p>Select a feedback item to view details</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* --- SETTINGS VIEW --- */}
                {activeView === 'settings' && (
                    <div className="flex-1 p-8 overflow-y-auto">
                        <h2 className="text-2xl font-bold text-white mb-6">System Configuration</h2>
                        {/* Existing Gemini Key Config would go here */}
                        <div className="bg-black/20 border border-white/5 rounded-2xl p-6">
                            <h3 className="text-lg font-medium text-white mb-4">Database Connection</h3>
                            <p className="text-sm text-gray-400">Currently using: <span className="text-blue-400 font-mono">Mock Mode (Local Storage)</span></p>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
};

export default AdminDashboard;
