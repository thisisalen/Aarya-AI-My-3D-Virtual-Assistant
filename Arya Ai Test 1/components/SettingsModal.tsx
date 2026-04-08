import React, { useState, useEffect } from 'react';
import { X, User, Save, Globe, Volume2, Palette, Trash2, Users } from 'lucide-react';
import { UserProfile } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveProfile: (profile: UserProfile) => void;
  onClearHistory: () => void;
  userProfile: UserProfile;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onSaveProfile,
  onClearHistory,
  userProfile
}) => {
  // Profile Form State
  const [profileData, setProfileData] = useState<UserProfile>(userProfile);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'credits'>('profile');

  useEffect(() => {
    if (userProfile) setProfileData(userProfile);
  }, [userProfile, isOpen]);

  // --- Logic for Profile Tab ---

  const colors = ['purple', 'blue', 'green', 'orange', 'pink', 'cyan'];

  const handleSaveProfile = () => {
    onSaveProfile(profileData);
    onClose();
  };

  const handleClearHistory = () => {
    onClearHistory();
    setShowClearConfirm(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">

        {/* Header */}
        <div className="flex items-center justify-between p-6 bg-gray-800/50 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Settings
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors p-1 hover:bg-gray-800 rounded-full">
            <X size={24} />
          </button>
        </div>


        {/* Tabs */}
        <div className="flex border-b border-gray-700 px-6 gap-6">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-4 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'profile' ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400 hover:text-white'}`}
          >
            <User size={16} />
            Profile & Theme
          </button>
          <button
            onClick={() => setActiveTab('credits')}
            className={`py-4 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'credits' ? 'border-purple-500 text-purple-400' : 'border-transparent text-gray-400 hover:text-white'}`}
          >
            <Users size={16} />
            Credits
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh] custom-scrollbar">
          {activeTab === 'profile' ? (
            <div className="space-y-8 animate-in slide-in-from-right-4 fade-in duration-300">
              <div>
                <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                  <User size={18} className="text-blue-400" />
                  User Identity
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-gray-500 font-medium uppercase ml-1">Display Name</label>
                    <input
                      type="text"
                      value={profileData.displayName}
                      onChange={(e) => setProfileData({ ...profileData, displayName: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-4 py-3 mt-1 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all"
                      placeholder="Enter your name..."
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-800 pt-6">
                <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                  <Globe size={18} className="text-green-400" />
                  Language & Voice
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-gray-500 font-medium uppercase ml-1 block mb-2">Primary Language</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => setProfileData({ ...profileData, language: 'en' })}
                        className={`py-2 px-3 rounded-lg text-sm border transition-all ${profileData.language === 'en' ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'}`}
                      >
                        English (EN)
                      </button>
                      <button
                        onClick={() => setProfileData({ ...profileData, language: 'hi' })}
                        className={`py-2 px-3 rounded-lg text-sm border transition-all ${profileData.language === 'hi' ? 'bg-orange-600/20 border-orange-500 text-orange-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'}`}
                      >
                        Hindi (हिंदी)
                      </button>
                      <button
                        onClick={() => setProfileData({ ...profileData, language: 'ml' })}
                        className={`py-2 px-3 rounded-lg text-sm border transition-all ${profileData.language === 'ml' ? 'bg-green-600/20 border-green-500 text-green-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'}`}
                      >
                        Malayalam (മലയാളം)
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 font-medium uppercase ml-1 block mb-2">Accessibility</label>
                    <div
                      onClick={() => setProfileData({ ...profileData, autoSpeak: !profileData.autoSpeak })}
                      className={`cursor-pointer flex items-center justify-between p-3 rounded-lg border transition-all ${profileData.autoSpeak ? 'bg-purple-600/20 border-purple-500' : 'bg-gray-800 border-gray-700'}`}
                    >
                      <div className="flex items-center gap-2 text-sm text-gray-300">
                        <Volume2 size={16} />
                        <span>Auto-Read Responses</span>
                      </div>
                      <div className={`w-8 h-4 rounded-full relative transition-colors ${profileData.autoSpeak ? 'bg-purple-500' : 'bg-gray-600'}`}>
                        <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${profileData.autoSpeak ? 'left-4.5' : 'left-0.5'}`} style={{ left: profileData.autoSpeak ? '18px' : '2px' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-800 pt-6">
                <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                  <Trash2 size={18} className="text-red-400" />
                  Data Management
                </h3>
                <div>
                  <label className="text-xs text-gray-500 font-medium uppercase ml-1 mb-3 block">Clear Chat History</label>
                  <button
                    onClick={() => setShowClearConfirm(true)}
                    className="w-full px-4 py-3 bg-red-600/10 border border-red-500/30 hover:bg-red-600/20 hover:border-red-500/50 text-red-400 rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-medium"
                  >
                    <Trash2 size={16} />
                    Clear All Messages
                  </button>
                  <p className="text-xs text-gray-500 mt-2 ml-1">This will permanently delete all your conversation history.</p>
                </div>
              </div>

              <div className="border-t border-gray-800 pt-6">
                <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                  <Palette size={18} className="text-purple-400" />
                  Theme
                </h3>
                <div>
                  <label className="text-xs text-gray-500 font-medium uppercase ml-1 mb-3 block">Chat Bubble Color</label>
                  <div className="flex gap-3">
                    {colors.map(c => (
                      <button
                        key={c}
                        onClick={() => setProfileData({ ...profileData, themeColor: c })}
                        className={`w-10 h-10 rounded-full border-2 transition-all ${profileData.themeColor === c ? 'border-white scale-110' : 'border-transparent hover:scale-105'
                          }`}
                        style={{ backgroundColor: `var(--color-${c}-600, ${c})` }}
                      >
                        <div className={`w-full h-full rounded-full ${c === 'purple' ? 'bg-purple-600' :
                          c === 'blue' ? 'bg-blue-600' :
                            c === 'green' ? 'bg-green-600' :
                              c === 'orange' ? 'bg-orange-600' :
                                c === 'pink' ? 'bg-pink-600' :
                                  'bg-cyan-600'
                          }`}></div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-800 pt-6">
                <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                  <Palette size={18} className="text-green-400" />
                  Background Color
                </h3>
                <div>
                  <label className="text-xs text-gray-500 font-medium uppercase ml-1 mb-3 block">Scene Background (for chroma key)</label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      onClick={() => setProfileData({ ...profileData, backgroundColor: 'default' })}
                      className={`py-3 px-4 rounded-lg text-sm border transition-all ${(profileData.backgroundColor || 'default') === 'default' ? 'bg-gray-600/20 border-gray-400 text-gray-300' : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'}`}
                    >
                      Default
                    </button>
                    <button
                      onClick={() => setProfileData({ ...profileData, backgroundColor: 'blue' })}
                      className={`py-3 px-4 rounded-lg text-sm border transition-all ${profileData.backgroundColor === 'blue' ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'}`}
                    >
                      Blue
                    </button>
                    <button
                      onClick={() => setProfileData({ ...profileData, backgroundColor: 'green' })}
                      className={`py-3 px-4 rounded-lg text-sm border transition-all ${profileData.backgroundColor === 'green' ? 'bg-green-600/20 border-green-500 text-green-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'}`}
                    >
                      Green
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-2 ml-1">Use Blue or Green for chroma key recording</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-8 animate-in slide-in-from-right-4 fade-in duration-300">
              <div>
                <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                  <Users className="text-blue-400" />
                  Development Team
                </h3>

                <div className="grid grid-cols-1 gap-6">
                  {/* Alen J Varghese */}
                  <div className="bg-black/20 border border-white/5 rounded-2xl p-6 hover:border-blue-500/30 transition-all group flex flex-col items-center text-center">
                    <div className="w-32 h-32 rounded-full overflow-hidden mb-4 border-4 border-blue-500/20 group-hover:border-blue-500/50 transition-all shadow-xl shadow-blue-900/10">
                      <img
                        src="/team/alen.jpg"
                        alt="Alen J Varghese"
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=Alen+J+Varghese&background=0D8ABC&color=fff&size=200';
                        }}
                      />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">
                      Alen J Varghese
                    </h3>
                    <p className="text-xs font-medium text-blue-300 uppercase tracking-wider mb-2">
                      Core Idea & UI Design
                    </p>
                    <p className="text-gray-400 text-sm">
                      Visionary behind the project concept and architect of the user interface experience.
                    </p>
                  </div>

                  {/* Ajay Joseph */}
                  <div className="bg-black/20 border border-white/5 rounded-2xl p-6 hover:border-purple-500/30 transition-all group flex flex-col items-center text-center">
                    <div className="w-32 h-32 rounded-full overflow-hidden mb-4 border-4 border-purple-500/20 group-hover:border-purple-500/50 transition-all shadow-xl shadow-purple-900/10">
                      <img
                        src="/team/ajay.jpg"
                        alt="Ajay Joseph"
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=Ajay+Joseph&background=8b5cf6&color=fff&size=200';
                        }}
                      />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-1 group-hover:text-purple-400 transition-colors">
                      Ajay Joseph
                    </h3>
                    <p className="text-xs font-medium text-purple-300 uppercase tracking-wider mb-2">
                      Backend & Database
                    </p>
                    <p className="text-gray-400 text-sm">
                      Database Management & Backend Deployment specialist ensuring robust infrastructure.
                    </p>
                  </div>

                  {/* Ramith A P */}
                  <div className="bg-black/20 border border-white/5 rounded-2xl p-6 hover:border-green-500/30 transition-all group flex flex-col items-center text-center">
                    <div className="w-32 h-32 rounded-full overflow-hidden mb-4 border-4 border-green-500/20 group-hover:border-green-500/50 transition-all shadow-xl shadow-green-900/10">
                      <img
                        src="/team/ramith.jpg"
                        alt="Ramith A P"
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=Ramith+A+P&background=10b981&color=fff&size=200';
                        }}
                      />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-1 group-hover:text-green-400 transition-colors">
                      Ramith A P
                    </h3>
                    <p className="text-xs font-medium text-green-300 uppercase tracking-wider mb-2">
                      Web Design & Debugging
                    </p>
                    <p className="text-gray-400 text-sm">
                      Expert in webpage implementation and critical system debugging.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-800 bg-gray-900/50 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all text-sm font-medium"
          >
            Cancel
          </button>

          <button
            onClick={handleSaveProfile}
            className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white text-sm font-medium rounded-xl transition-all shadow-lg shadow-purple-500/20 flex items-center gap-2 transform active:scale-95"
          >
            <Save size={18} />
            Save Profile
          </button>
        </div>

      </div>

      {/* Clear History Confirmation Dialog */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-red-500/30 rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-600/20 border border-red-500/30 flex items-center justify-center">
                <Trash2 size={24} className="text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white">Clear Chat History?</h3>
            </div>

            <p className="text-gray-300 mb-6">
              Are you sure you want to delete all your conversation messages? This action cannot be undone.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl transition-all text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleClearHistory}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl transition-all text-sm font-medium flex items-center justify-center gap-2"
              >
                <Trash2 size={16} />
                Clear History
              </button>
            </div>
          </div>
        </div>
      )}
    </div >
  );
};

export default SettingsModal;