import React, { useRef, useEffect, useCallback } from 'react';
import { Send, Mic, Image as ImageIcon, Loader2, Camera } from 'lucide-react';
import { Message, UserProfile } from '../types';
import { createPortal } from 'react-dom';
import Webcam from 'react-webcam';

interface ChatInterfaceProps {
    messages: Message[];
    onSendMessage: (text: string) => void;
    onAnalyzeEmotion: (imageBase64: string) => void;
    isTyping: boolean;
    userProfile: UserProfile;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
    messages,
    onSendMessage,
    onAnalyzeEmotion,
    isTyping,
    userProfile
}) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [inputText, setInputText] = React.useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Camera State
    const [isCameraOpen, setIsCameraOpen] = React.useState(false);
    const webcamRef = useRef<Webcam>(null);

    // Voice State
    const [isListening, setIsListening] = React.useState(false);
    const recognitionRef = useRef<any>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    // --- Automatic Emotion Detection Loop ---
    useEffect(() => {
        let intervalId: NodeJS.Timeout;

        if (isCameraOpen) {
            console.log("🎥 Starting Live Emotion Detection (5s interval) - v2");
            intervalId = setInterval(() => {
                const imageSrc = webcamRef.current?.getScreenshot();
                if (imageSrc) {
                    console.log("📸 Auto-capturing frame for emotion analysis");
                    onAnalyzeEmotion(imageSrc);
                }
            }, 5000);
        }

        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [isCameraOpen, onAnalyzeEmotion]);

    // Stable callback for voice auto-send
    const handleVoiceAutoSend = useCallback((text: string) => {
        if (text.trim()) {
            console.log("🎙️ Voice Auto-Send:", text);
            onSendMessage(text);
            setInputText('');
        }
    }, [onSendMessage]);

    // --- Voice Recognition Setup ---
    useEffect(() => {
        // @ts-ignore
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            console.error("Speech Recognition not supported in this browser");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
            console.log("🎤 Microphone started listening");
        };

        recognition.onresult = (event: any) => {
            const transcript = Array.from(event.results)
                // @ts-ignore
                .map((result: any) => result[0])
                .map((result) => result.transcript)
                .join('');

            console.log("🗣️ Transcript:", transcript);
            setInputText(transcript);

            // Check for final result
            const lastResult = event.results[event.results.length - 1];
            if (lastResult.isFinal) {
                const finalText = lastResult[0].transcript.trim();
                console.log("✅ Final transcript:", finalText);
                handleVoiceAutoSend(finalText);
            }
        };

        recognition.onerror = (event: any) => {
            console.error("❌ Speech error:", event.error);
            if (event.error === 'no-speech') {
                // Silently restart for no-speech
                return;
            }
            if (event.error !== 'aborted') {
                setIsListening(false);
            }
        };

        recognition.onend = () => {
            console.log("🔴 Recognition ended");
            if (isListening) {
                console.log("🔄 Restarting recognition...");
                setTimeout(() => {
                    try {
                        recognition.start();
                    } catch (e) {
                        console.error("Failed to restart:", e);
                    }
                }, 300);
            }
        };

        recognitionRef.current = recognition;

        return () => {
            if (recognitionRef.current) {
                try { recognitionRef.current.stop(); } catch (e) { }
            }
        };
    }, [isListening, handleVoiceAutoSend]);

    // Handle Mic Toggle
    useEffect(() => {
        if (!recognitionRef.current) return;

        if (isListening) {
            console.log("▶️ Starting mic...");
            try {
                recognitionRef.current.start();
            } catch (e) {
                console.log("Mic already started");
            }
        } else {
            console.log("⏸️ Stopping mic...");
            try {
                recognitionRef.current.stop();
            } catch (e) { }
        }
    }, [isListening]);

    const handleSend = () => {
        if (inputText.trim()) {
            onSendMessage(inputText);
            setInputText('');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = reader.result as string;
                onAnalyzeEmotion(base64String);
            };
            reader.readAsDataURL(file);
        }
    };

    const toggleCamera = () => {
        setIsCameraOpen(!isCameraOpen);
    };

    const toggleMic = () => {
        setIsListening(!isListening);
    };

    return (
        <div className="flex flex-col h-full bg-transparent relative">

            {/* Webcam Preview - PORTALED TO BODY (Guaranteed Screen Top-Left) */}
            {isCameraOpen && createPortal(
                <div className="fixed top-4 left-4 z-[9999] animate-in fade-in zoom-in duration-200 pointer-events-auto">
                    <div className="relative rounded-2xl overflow-hidden border-2 border-red-500/60 shadow-2xl shadow-red-900/40 bg-black w-56 h-40 cursor-move">
                        <Webcam
                            audio={false}
                            ref={webcamRef}
                            screenshotFormat="image/jpeg"
                            className="w-full h-full object-cover transform scale-x-[-1]"
                            videoConstraints={{ facingMode: "user" }}
                        />
                        <div className="absolute top-2 left-2 flex items-center gap-1 bg-red-500 backdrop-blur-md px-2 py-1 rounded-full z-10 shadow-lg">
                            <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                            <span className="text-[10px] font-bold text-white tracking-wide">LIVE v3</span>
                        </div>
                        <div className="absolute bottom-2 left-2 right-2 text-center">
                            <span className="text-[9px] text-white/70 bg-black/60 px-2 py-0.5 rounded-full">
                                Auto-scanning...
                            </span>
                        </div>
                        {/* Close Button on Preview */}
                        <button
                            onClick={toggleCamera}
                            className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
                        >
                            <Loader2 size={12} className="animate-spin opacity-50" />
                        </button>
                    </div>
                </div>,
                document.body
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
                {/* Empty State Removed Completely */}

                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${msg.sender === 'user'
                                ? `bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-br-none`
                                : `bg-gray-800 text-gray-100 rounded-bl-none border border-gray-700/50`
                                }`}
                        >
                            <div className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</div>
                            <div className={`text-[10px] mt-1 opacity-50 ${msg.sender === 'user' ? 'text-blue-200' : 'text-gray-400'}`}>
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                        </div>
                    </div>
                ))}

                {isTyping && (
                    <div className="flex justify-start animate-fade-in">
                        <div className="bg-gray-800 rounded-2xl rounded-bl-none px-4 py-3 border border-gray-700/50 flex items-center gap-2">
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area - Floating */}
            <div className="p-4 bg-transparent">
                <div className="flex items-end gap-2 bg-gray-900/80 backdrop-blur-md rounded-xl border border-gray-700/50 p-2 focus-within:border-gray-600 transition-all shadow-xl">

                    {/* Camera Toggle */}
                    <button
                        onClick={toggleCamera}
                        className={`p-2 rounded-lg transition-all duration-200 ${isCameraOpen
                            ? 'bg-red-500/20 text-red-400 ring-1 ring-red-500/50 animate-pulse'
                            : 'text-gray-400 hover:text-blue-400 hover:bg-gray-800'
                            }`}
                        title="Live Video (Auto-Emotion Every 5s)"
                    >
                        <Camera size={20} />
                    </button>

                    {/* Mic Toggle (Hands-Free) */}
                    <button
                        onClick={toggleMic}
                        className={`p-2 rounded-lg transition-all duration-200 ${isListening
                            ? 'bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-900/30 animate-pulse'
                            : 'text-gray-400 hover:text-blue-400 hover:bg-gray-800'
                            }`}
                        title="Hands-Free Voice (Auto-Send on Pause)"
                    >
                        {isListening ? <Loader2 size={20} className="animate-spin" /> : <Mic size={20} />}
                    </button>

                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 text-gray-400 hover:text-blue-400 hover:bg-gray-800 rounded-lg transition-colors"
                        title="Upload Image"
                    >
                        <ImageIcon size={20} />
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageUpload}
                            key={Date.now()}
                        />
                    </button>

                    <textarea
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={isListening ? "🎙️ Listening..." : "Type a message..."}
                        className="flex-1 bg-transparent border-0 focus:ring-0 text-white placeholder-gray-500 resize-none min-h-[44px] max-h-32 py-3 text-sm scrollbar-hide"
                        rows={1}
                        disabled={isListening}
                    />

                    <button
                        onClick={handleSend}
                        disabled={!inputText.trim() || isListening}
                        className={`p-2 rounded-lg transition-all duration-200 ${inputText.trim() && !isListening
                            ? 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-900/20'
                            : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                            }`}
                    >
                        <Send size={20} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ChatInterface;
