import React, { useState } from 'react';
import { X, Send, MessageCircleHeart, Bug, Lightbulb, MessageSquare } from 'lucide-react';
import { UserProfile } from '../types';
import { saveFeedback } from '../../services/firebase';

interface FeedbackModalProps {
    isOpen: boolean;
    onClose: () => void;
    userProfile?: UserProfile | null;
}

type FeedbackType = 'bug' | 'feature' | 'general';

const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose, userProfile }) => {
    const [name, setName] = useState(userProfile?.displayName || '');
    const [email, setEmail] = useState('');
    const [feedbackType, setFeedbackType] = useState<FeedbackType>('bug');
    const [message, setMessage] = useState('');

    if (!isOpen) return null;

    const feedbackTypes = [
        { id: 'bug', label: 'Bug Report', icon: Bug, color: 'red' },
        { id: 'feature', label: 'Feature Request', icon: Lightbulb, color: 'yellow' },
        { id: 'general', label: 'General Feedback', icon: MessageSquare, color: 'blue' }
    ] as const;

    const handleSubmit = async () => {
        if (!message.trim() || message.length < 10) return;

        const selectedType = feedbackTypes.find(t => t.id === feedbackType);

        // Show loading state
        const submitButton = document.querySelector('button[type="submit"]') as HTMLButtonElement;
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'Sending...';
        }

        try {
            // Save to Firebase first
            await saveFeedback({
                name: name || 'Anonymous',
                email: email || '',
                feedbackType,
                message,
                userProfile: userProfile?.displayName || 'Guest',
                selectedModel: userProfile?.selectedModel || 'unknown',
                language: userProfile?.language || 'en',
                timestamp: Date.now()
            });

            // Also send email via Web3Forms API
            const formData = new FormData();
            formData.append('access_key', 'a8524e6c-4460-4774-a6fc-d8ec7ceec2f5');
            formData.append('subject', `[${selectedType?.label}] Feedback from ${name || 'User'}`);
            formData.append('from_name', name || 'Anonymous User');
            formData.append('email', email || 'noreply@aryaai.app');
            formData.append('message', `
Feedback Type: ${selectedType?.label}
Name: ${name || 'Not provided'}
Email: ${email || 'Not provided'}

Message:
${message}

---
Submitted from: Aarya AI Application
User Profile: ${userProfile?.displayName || 'Guest'}
Selected Model: ${userProfile?.selectedModel || 'N/A'}
Language: ${userProfile?.language || 'N/A'}
Timestamp: ${new Date().toLocaleString()}
            `.trim());

            const response = await fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (result.success) {
                // Success - show confirmation
                alert('✅ Thank you! Your feedback has been sent successfully.');
                setMessage('');
                setEmail('');
                onClose();
            } else {
                throw new Error(result.message || 'Failed to send feedback');
            }
        } catch (error) {
            console.error('Feedback submission error:', error);
            alert('❌ Sorry, there was an error sending your feedback. Please try again or email us directly at arya.3dai@gmail.com');
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = 'Send Feedback';
            }
        }
    };

    const handleCancel = () => {
        setMessage('');
        setEmail('');
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
            <div className="w-[550px] bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">

                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-950/50">
                    <div className="flex items-center gap-2">
                        <MessageCircleHeart size={20} className="text-blue-400" />
                        <h2 className="text-lg font-semibold text-white">Send Feedback</h2>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-5">

                    {/* Info Banner */}
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                        <p className="text-xs text-blue-300 leading-relaxed">
                            Help us improve Aarya AI! Report bugs, suggest features, or share your thoughts. Your feedback goes directly to our team.
                        </p>
                    </div>

                    {/* Feedback Type */}
                    <div className="space-y-2">
                        <label className="text-xs font-medium text-gray-400 uppercase">Feedback Type</label>
                        <div className="grid grid-cols-3 gap-2">
                            {feedbackTypes.map((type) => {
                                const Icon = type.icon;
                                const isSelected = feedbackType === type.id;
                                return (
                                    <button
                                        key={type.id}
                                        onClick={() => setFeedbackType(type.id as FeedbackType)}
                                        className={`p-3 rounded-lg border text-sm transition-all ${isSelected
                                            ? `bg-${type.color}-500/10 border-${type.color}-500/30 text-${type.color}-300 ring-1 ring-${type.color}-500/20`
                                            : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700 hover:border-gray-600'
                                            }`}
                                    >
                                        <Icon size={18} className="mx-auto mb-1" />
                                        <div className="text-xs font-medium">{type.label.split(' ')[0]}</div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Name Field */}
                    <div className="space-y-2">
                        <label className="text-xs font-medium text-gray-400 uppercase">Name (Optional)</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                        />
                    </div>

                    {/* Email Field */}
                    <div className="space-y-2">
                        <label className="text-xs font-medium text-gray-400 uppercase">Email (Optional)</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="your.email@example.com"
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                        />
                        <p className="text-[10px] text-gray-500">We'll only use this to respond to your feedback</p>
                    </div>

                    {/* Message Field */}
                    <div className="space-y-2">
                        <label className="text-xs font-medium text-gray-400 uppercase">
                            Message <span className="text-red-400">*</span>
                        </label>
                        <textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Describe your feedback in detail..."
                            rows={6}
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none resize-none transition-all"
                        />
                        <div className="flex justify-between items-center">
                            <p className="text-[10px] text-gray-500">{message.length} characters</p>
                            {message.length < 10 && (
                                <p className="text-[10px] text-yellow-500">Please provide more details</p>
                            )}
                        </div>
                    </div>

                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-800 bg-gray-950/50 flex justify-end gap-3">
                    <button
                        onClick={handleCancel}
                        className="px-4 py-2 text-sm text-gray-400 hover:text-gray-200 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={!message.trim() || message.length < 10}
                        className={`px-4 py-2 text-sm rounded-lg shadow-lg flex items-center gap-2 transition-all ${message.trim() && message.length >= 10
                            ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-900/20'
                            : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                            }`}
                    >
                        <Send size={16} />
                        Send Feedback
                    </button>
                </div>

            </div>
        </div>
    );
};

export default FeedbackModal;
