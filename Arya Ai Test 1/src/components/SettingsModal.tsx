import React, { useState } from 'react';
import { X, Save, User, Volume2, Database, Cpu } from 'lucide-react';
import { UserProfile } from '../types';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSaveProfile: (profile: UserProfile, avatarFile: File | null) => void;
    userProfile: UserProfile;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onSaveProfile, userProfile }) => {
    const [activeTab, setActiveTab] = useState<'profile' | 'connections'>('profile');
    const [displayName, setDisplayName] = useState(userProfile.displayName);
    const [apiKey, setApiKey] = useState('');
    const [model, setModel] = useState(userProfile.selectedModel || 'merlin');
    const [language, setLanguage] = useState(userProfile.language || 'en');

    if (!isOpen) return null;

    const handleSave = () => {
        // Save logic here
        const updatedProfile: UserProfile = {
            ...userProfile,
            displayName,
            selectedModel: model as any,
            language: language as 'en' | 'hi' | 'ml'
        };
        onSaveProfile(updatedProfile, null);

        // If API key was entered, save to localStorage just for this session demo
        if (apiKey) {
            localStorage.setItem('firebot_api_key', apiKey);
            // In a real app, you'd likely update usage of the key immediately
        }

        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
            <div className="w-[500px] bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">

                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-950/50">
                    <h2 className="text-lg font-semibold text-white">Settings</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-300">
                        <X size={20} />
                    </button>
                </div>

                {/* content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">

                    {/* Tabs */}
                    <div className="flex gap-2 p-1 bg-gray-800/50 rounded-lg">
                        <button
                            onClick={() => setActiveTab('profile')}
                            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'profile' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200'}`}
                        >
                            Profile
                        </button>
                    </div>

                    {activeTab === 'profile' && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs font-medium text-gray-400 uppercase">Display Name</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-2.5 text-gray-500" size={16} />
                                    <input
                                        type="text"
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                        className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:border-blue-500 outline-none"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-medium text-gray-400 uppercase">Avatar Model</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {['merlin', 'aarya', 'priya'].map((m) => (
                                        <button
                                            key={m}
                                            onClick={() => setModel(m as any)}
                                            className={`p-2 rounded-lg border text-sm capitalize ${model === m
                                                ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                                                : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'
                                                }`}
                                        >
                                            {m}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-medium text-gray-400 uppercase">Response Language</label>
                                <div className="grid grid-cols-3 gap-2">
                                    <button
                                        onClick={() => setLanguage('en')}
                                        className={`p-3 rounded-lg border text-sm ${language === 'en'
                                            ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                                            : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'
                                            }`}
                                    >
                                        <div className="text-xl mb-1">🇬🇧</div>
                                        <div className="text-xs">English</div>
                                    </button>
                                    <button
                                        onClick={() => setLanguage('hi')}
                                        className={`p-3 rounded-lg border text-sm ${language === 'hi'
                                            ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                                            : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'
                                            }`}
                                    >
                                        <div className="text-xl mb-1">🇮🇳</div>
                                        <div className="text-xs">हिन्दी</div>
                                    </button>
                                    <button
                                        onClick={() => setLanguage('ml')}
                                        className={`p-3 rounded-lg border text-sm ${language === 'ml'
                                            ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                                            : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'
                                            }`}
                                    >
                                        <div className="text-xl mb-1">🇮🇳</div>
                                        <div className="text-xs">മലയാളം</div>
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}



                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-800 bg-gray-950/50 flex justify-end gap-2">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm text-gray-400 hover:text-gray-200"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-500 text-white rounded-lg shadow-lg shadow-blue-900/20 flex items-center gap-2"
                    >
                        <Save size={16} />
                        Save Changes
                    </button>
                </div>

            </div>
        </div>
    );
};

export default SettingsModal;
