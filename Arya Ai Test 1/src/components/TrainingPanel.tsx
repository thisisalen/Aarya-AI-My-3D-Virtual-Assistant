
import React, { useState } from 'react';
import { Database, Plus, Search, Trash2, Save, X } from 'lucide-react';
import { KnowledgeEntry } from '../types';
import { addKnowledgeEntry, deleteKnowledgeEntry } from '../services/firebase';

interface TrainingPanelProps {
    entries: KnowledgeEntry[];
    isConnected: boolean;
}

const TrainingPanel: React.FC<TrainingPanelProps> = ({ entries, isConnected }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [isAdding, setIsAdding] = useState(false);
    const [newTopic, setNewTopic] = useState('');
    const [newKeywords, setNewKeywords] = useState('');
    const [newResponse, setNewResponse] = useState('');

    const filteredEntries = entries.filter(e =>
        e.topic.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.keywords.some(k => k.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const handleAdd = async () => {
        if (!newTopic || !newKeywords || !newResponse) return;

        try {
            await addKnowledgeEntry({
                topic: newTopic,
                keywords: newKeywords.split(',').map(k => k.trim()),
                response: newResponse
            });
            setIsAdding(false);
            setNewTopic('');
            setNewKeywords('');
            setNewResponse('');
        } catch (e) {
            console.error("Failed to add entry", e);
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Are you sure you want to delete this training data?')) {
            await deleteKnowledgeEntry(id);
        }
    };

    return (
        <div className="flex flex-col h-full bg-gray-900/50 text-gray-100">
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Database size={20} className="text-blue-400" />
                    Knowledge Base
                </h2>
                <div className={`text-xs px-2 py-1 rounded-full ${isConnected ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                    {isConnected ? 'Connected' : 'Offline Mode'}
                </div>
            </div>

            <div className="p-4 space-y-4">
                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-2.5 text-gray-500" size={18} />
                    <input
                        type="text"
                        placeholder="Search topics..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-sm focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                    />
                </div>

                {/* Add New Button */}
                {!isAdding && (
                    <button
                        onClick={() => setIsAdding(true)}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center justify-center gap-2 transition-all font-medium text-sm"
                    >
                        <Plus size={18} />
                        Add New Entry
                    </button>
                )}

                {/* Add Form */}
                {isAdding && (
                    <div className="bg-gray-800 rounded-xl p-4 border border-blue-500/30 space-y-3 animate-in fade-in slide-in-from-top-2">
                        <input
                            placeholder="Topic (e.g., 'Greetings')"
                            value={newTopic}
                            onChange={(e) => setNewTopic(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-sm"
                        />
                        <input
                            placeholder="Keywords (comma separated)"
                            value={newKeywords}
                            onChange={(e) => setNewKeywords(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-sm"
                        />
                        <textarea
                            placeholder="AI Response..."
                            value={newResponse}
                            onChange={(e) => setNewResponse(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-sm min-h-[80px]"
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={handleAdd}
                                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 rounded text-sm flex items-center justify-center gap-2"
                            >
                                <Save size={16} /> Save
                            </button>
                            <button
                                onClick={() => setIsAdding(false)}
                                className="px-3 bg-gray-700 hover:bg-gray-600 text-gray-300 py-2 rounded text-sm"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-3 scrollbar-thin scrollbar-thumb-gray-700">
                {filteredEntries.map(entry => (
                    <div key={entry.id} className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4 group hover:border-gray-600 transition-all">
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="font-medium text-blue-300">{entry.topic}</h3>
                            <button
                                onClick={() => handleDelete(entry.id!)}
                                className="text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-1 mb-3">
                            {entry.keywords.slice(0, 5).map((k, i) => (
                                <span key={i} className="text-[10px] bg-gray-700 text-gray-300 px-2 py-0.5 rounded-full">
                                    {k}
                                </span>
                            ))}
                        </div>
                        <p className="text-sm text-gray-400 line-clamp-2">{entry.response}</p>
                    </div>
                ))}
                {filteredEntries.length === 0 && !isAdding && (
                    <div className="text-center text-gray-500 py-10 text-sm">
                        No knowledge entries found.
                    </div>
                )}
            </div>
        </div>
    );
};

export default TrainingPanel;
