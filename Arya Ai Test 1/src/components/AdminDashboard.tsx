import React, { useState, useEffect } from 'react';
import { Users, MessageSquare, Settings, LogOut, Trash2, Ban, CheckCircle, Search, Key, Mail, Bug, Lightbulb, MessageCircle } from 'lucide-react';
import {
    getAllUsers, toggleUserStatus, getUserMessages, deleteUserMessages,
    AdminUser, ChatLog, logoutAdmin, getAllFeedback, updateFeedbackStatus, deleteFeedback, FeedbackEntry
} from '../../services/firebase';

interface AdminDashboardProps {
    onLogout: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onLogout }) => {
    const [activeView, setActiveView] = useState<'users' | 'feedback' | 'settings'>('users');
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
    const [userChats, setUserChats] = useState<ChatLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [chatLoading, setChatLoading] = useState(false);

    // Feedback State
    const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);
    const [selectedFeedback, setSelectedFeedback] = useState<FeedbackEntry | null>(null);
    const [feedbackLoading, setFeedbackLoading] = useState(false);
    const [feedbackFilter, setFeedbackFilter] = useState<'all' | 'new' | 'resolved' | 'archived'>('all');

    // Global Settings State
    const [apiKey, setApiKey] = useState(localStorage.getItem('firebot_gemini_key') || '');
    const [configSaved, setConfigSaved] = useState(false);

    useEffect(() => {
        loadUsers();
        if (activeView === 'feedback') {
            loadFeedback();
        }
    }, [activeView]);

    const loadUsers = async () => {
        try {
            const data = await getAllUsers();
            setUsers(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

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

    const handleUserSelect = async (user: AdminUser) => {
        setSelectedUser(user);
        setChatLoading(true);
        try {
            const chats = await getUserMessages(user.uid);
            setUserChats(chats);
        } catch (e) {
            console.error(e);
        } finally {
            setChatLoading(false);
        }
    };

    const handleToggleStatus = async (user: AdminUser) => {
        const newStatus = !user.disabled;
        await toggleUserStatus(user.uid, newStatus);
        setUsers(users.map(u => u.uid === user.uid ? { ...u, disabled: newStatus } : u));
        if (selectedUser?.uid === user.uid) {
            setSelectedUser({ ...selectedUser, disabled: newStatus });
        }
    };

    const handleDeleteChats = async (uid: string) => {
        if (confirm("Are you sure you want to delete all chat history for this user? This cannot be undone.")) {
            await deleteUserMessages(uid);
            setUserChats([]);
        }
    };

    const handleSaveGlobalSettings = () => {
        localStorage.setItem('firebot_gemini_key', apiKey);
        // Dispatch custom event or callback if needed to update App state immediately
        // For now, reloading or simple storage update is enough for the requirement "Enable database connections config"
        setConfigSaved(true);
        setTimeout(() => setConfigSaved(false), 2000);
    };

    const handleUpdateFeedbackStatus = async (id: string, status: 'new' | 'resolved' | 'archived') => {
        await updateFeedbackStatus(id, status);
        await loadFeedback();
        if (selectedFeedback?.id === id) {
            setSelectedFeedback({ ...selectedFeedback, status });
        }
    };

    const handleDeleteFeedback = async (id: string) => {
        if (confirm("Are you sure you want to delete this feedback?")) {
            await deleteFeedback(id);
            await loadFeedback();
            setSelectedFeedback(null);
        }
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

    return (
        <div className="flex h-screen bg-gray-950 text-gray-100 font-sans">
            {/* Sidebar */}
            <aside className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col">
                <div className="p-6 border-b border-gray-800">
                    <h1 className="text-xl font-bold text-white flex items-center gap-2">
                        <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                        Admin Panel
                    </h1>
                </div>

                <nav className="flex-1 p-4 space-y-2">
                    <button
                        onClick={() => setActiveView('users')}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeView === 'users' ? 'bg-blue-600/10 text-blue-400' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
                    >
                        <Users size={20} />
                        User Management
                    </button>
                    <button
                        onClick={() => setActiveView('feedback')}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeView === 'feedback' ? 'bg-blue-600/10 text-blue-400' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
                    >
                        <Mail size={20} />
                        Feedback
                        {feedback.filter(f => f.status === 'new').length > 0 && (
                            <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                                {feedback.filter(f => f.status === 'new').length}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={() => setActiveView('settings')}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeView === 'settings' ? 'bg-blue-600/10 text-blue-400' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
                    >
                        <Settings size={20} />
                        Global Settings
                    </button>
                </nav>

                <div className="p-4 border-t border-gray-800">
                    <button
                        onClick={onLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                        <LogOut size={20} />
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex overflow-hidden">
                {activeView === 'users' && (
                    <>
                        {/* Users List */}
                        <div className="w-1/3 border-r border-gray-800 flex flex-col bg-gray-900/50">
                            <div className="p-4 border-b border-gray-800">
                                <div className="relative">
                                    <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
                                    <input
                                        type="text"
                                        placeholder="Search users..."
                                        className="w-full bg-gray-800 border-none rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:ring-1 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto">
                                {loading ? (
                                    <div className="p-8 text-center text-gray-500">Loading users...</div>
                                ) : (
                                    users.map(user => (
                                        <div
                                            key={user.uid}
                                            onClick={() => handleUserSelect(user)}
                                            className={`p-4 border-b border-gray-800 cursor-pointer hover:bg-gray-800 transition-colors ${selectedUser?.uid === user.uid ? 'bg-blue-500/10 border-l-4 border-l-blue-500' : 'border-l-4 border-l-transparent'}`}
                                        >
                                            <div className="flex justify-between items-start mb-1">
                                                <span className="font-medium text-white">{user.displayName || 'Guest'}</span>
                                                {user.disabled && <span className="bg-red-500/20 text-red-400 text-[10px] px-2 py-0.5 rounded">DISABLED</span>}
                                            </div>
                                            <div className="text-xs text-gray-500 truncate">{user.email}</div>
                                            <div className="text-[10px] text-gray-600 mt-2">ID: {user.uid}</div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* User Details & Chats */}
                        <div className="flex-1 flex flex-col bg-gray-950">
                            {selectedUser ? (
                                <>
                                    <div className="p-6 border-b border-gray-800 flex justify-between items-center bg-gray-900/30">
                                        <div>
                                            <h2 className="text-lg font-semibold text-white">{selectedUser.displayName}</h2>
                                            <p className="text-sm text-gray-500">{selectedUser.email}</p>
                                        </div>
                                        <div className="flex gap-3">
                                            <button
                                                onClick={() => handleToggleStatus(selectedUser)}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${selectedUser.disabled
                                                    ? 'border-green-500/30 text-green-400 hover:bg-green-500/10'
                                                    : 'border-red-500/30 text-red-400 hover:bg-red-500/10'}`}
                                            >
                                                {selectedUser.disabled ? 'Enable Account' : 'Disable Account'}
                                            </button>
                                            <button
                                                onClick={() => handleDeleteChats(selectedUser.uid)}
                                                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-700 text-gray-400 hover:text-red-400 hover:border-red-500/30 transition-colors"
                                            >
                                                Delete All Chats
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex-1 overflow-y-auto p-6 space-y-4">
                                        {chatLoading ? (
                                            <div className="text-center text-gray-500 mt-10">Loading chats...</div>
                                        ) : userChats.length === 0 ? (
                                            <div className="text-center text-gray-600 mt-10">
                                                <MessageSquare size={48} className="mx-auto mb-4 opacity-20" />
                                                <p>No chat history found for this user.</p>
                                            </div>
                                        ) : (
                                            userChats.map(chat => (
                                                <div key={chat.id} className={`flex ${chat.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 my-1 text-sm ${chat.sender === 'user' ? 'bg-blue-600/20 text-blue-100' : 'bg-gray-800 text-gray-300'}`}>
                                                        {chat.text}
                                                        <div className="text-[10px] opacity-40 mt-1">
                                                            {new Date(chat.timestamp).toLocaleString()}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center text-gray-600">
                                    <Users size={64} className="mb-4 opacity-20" />
                                    <p>Select a user to view details and chats</p>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {activeView === 'feedback' && (
                    <>
                        {/* Feedback List */}
                        <div className="w-1/3 border-r border-gray-800 flex flex-col bg-gray-900/50">
                            <div className="p-4 border-b border-gray-800">
                                <h3 className="text-lg font-semibold text-white mb-3">User Feedback</h3>
                                <div className="flex gap-2">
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
                                    <div className="p-8 text-center text-gray-500">Loading feedback...</div>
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
                                            className={`p-4 border-b border-gray-800 cursor-pointer hover:bg-gray-800 transition-colors ${selectedFeedback?.id === item.id
                                                    ? 'bg-blue-500/10 border-l-4 border-l-blue-500'
                                                    : 'border-l-4 border-l-transparent'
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
                        <div className="flex-1 flex flex-col bg-gray-950">
                            {selectedFeedback ? (
                                <>
                                    <div className="p-6 border-b border-gray-800 bg-gray-900/30">
                                        <div className="flex items-start justify-between mb-4">
                                            <div>
                                                <div className="flex items-center gap-2 mb-2">
                                                    {getFeedbackTypeIcon(selectedFeedback.feedbackType)}
                                                    <h2 className="text-lg font-semibold text-white">
                                                        {selectedFeedback.feedbackType === 'bug' ? 'Bug Report' :
                                                            selectedFeedback.feedbackType === 'feature' ? 'Feature Request' : 'General Feedback'}
                                                    </h2>
                                                </div>
                                                <p className="text-sm text-gray-400">
                                                    From {selectedFeedback.name} • {new Date(selectedFeedback.timestamp).toLocaleString()}
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                {selectedFeedback.status !== 'resolved' && (
                                                    <button
                                                        onClick={() => handleUpdateFeedbackStatus(selectedFeedback.id, 'resolved')}
                                                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-green-500/30 text-green-400 hover:bg-green-500/10"
                                                    >
                                                        Mark as Resolved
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
                                                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-red-500/30 text-red-400 hover:bg-red-500/10"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex-1 overflow-y-auto p-6">
                                        <div className="space-y-4">
                                            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                                                <h3 className="text-sm font-medium text-gray-400 mb-2">Message</h3>
                                                <p className="text-white whitespace-pre-wrap">{selectedFeedback.message}</p>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                                                    <h3 className="text-sm font-medium text-gray-400 mb-2">Contact Info</h3>
                                                    <p className="text-sm text-white">Name: {selectedFeedback.name}</p>
                                                    <p className="text-sm text-white">Email: {selectedFeedback.email || 'Not provided'}</p>
                                                </div>

                                                <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                                                    <h3 className="text-sm font-medium text-gray-400 mb-2">User Context</h3>
                                                    <p className="text-sm text-white">Profile: {selectedFeedback.userProfile}</p>
                                                    <p className="text-sm text-white">Model: {selectedFeedback.selectedModel}</p>
                                                    <p className="text-sm text-white">Language: {selectedFeedback.language}</p>
                                                </div>
                                            </div>

                                            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                                                <h3 className="text-sm font-medium text-gray-400 mb-2">Status</h3>
                                                <div className="flex items-center gap-2">
                                                    <span className={`px-3 py-1 rounded-lg text-sm ${selectedFeedback.status === 'new' ? 'bg-red-500/20 text-red-400' :
                                                            selectedFeedback.status === 'resolved' ? 'bg-green-500/20 text-green-400' :
                                                                'bg-gray-500/20 text-gray-400'
                                                        }`}>
                                                        {selectedFeedback.status.charAt(0).toUpperCase() + selectedFeedback.status.slice(1)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center text-gray-600">
                                    <Mail size={64} className="mb-4 opacity-20" />
                                    <p>Select a feedback item to view details</p>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {activeView === 'settings' && (
                    <div className="flex-1 p-8 overflow-y-auto">
                        <div className="max-w-2xl mx-auto">
                            <h2 className="text-2xl font-bold text-white mb-6">Global Application Settings</h2>

                            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
                                <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
                                    <Key size={18} className="text-blue-500" />
                                    API Configurations
                                </h3>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-400 mb-2">Gemini API Key (Global)</label>
                                        <input
                                            type="password"
                                            value={apiKey}
                                            onChange={(e) => setApiKey(e.target.value)}
                                            className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:border-blue-500 outline-none"
                                            placeholder="Enter API Key"
                                        />
                                        <p className="text-xs text-gray-500 mt-2">This key will be used for all users unless overridden by system defaults.</p>
                                    </div>

                                    <div className="pt-4">
                                        <button
                                            onClick={handleSaveGlobalSettings}
                                            className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg shadow-lg shadow-blue-900/20 transition-all flex items-center gap-2"
                                        >
                                            {configSaved ? <CheckCircle size={18} /> : null}
                                            {configSaved ? 'Saved!' : 'Save Configuration'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                                <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
                                    <Ban size={18} className="text-red-500" />
                                    Danger Zone
                                </h3>
                                <p className="text-sm text-gray-400 mb-4">Actions here can affect all users and system stability.</p>
                                <button className="px-4 py-2 border border-red-500/30 text-red-500 hover:bg-red-500/10 rounded-lg text-sm transition-colors">
                                    Reset System Database
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default AdminDashboard;
