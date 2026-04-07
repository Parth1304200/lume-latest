import React, { useState, useRef, useEffect } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import { Mic, Send } from 'lucide-react';
import '../components/layout/Layout.css';
import './AIAssistant.css';
import { useAuth } from '../context/AuthContext';
import { checkLimit } from '../services/subscriptionService';
import UpgradeModal from '../components/ui/UpgradeModal';
import { db } from '../firebase';
import { doc, updateDoc, increment } from 'firebase/firestore';

const AIAssistant = () => {
    const [messages, setMessages] = useState([
        {
            id: 1,
            type: 'ai',
            text: "Hello! I'm your AI study assistant. I can help you understand concepts, explain topics, solve problems, and provide educational guidance. How can I help you today?",
            time: '04:23 PM'
        }
    ]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
    const { currentUser, userProfile } = useAuth();
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async () => {
        if (!inputText.trim() || isLoading) return;

        // Check subscription limit
        if (!checkLimit(userProfile, 'aiMessagesPerDay', userProfile?.aiUsageCount || 0)) {
            setIsUpgradeModalOpen(true);
            return;
        }

        const currentInput = inputText;

        // Add user message
        const newMessage = {
            id: messages.length + 1,
            type: 'user',
            text: currentInput,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, newMessage]);
        setInputText('');
        setIsLoading(true);

        try {
            const response = await fetch('http://127.0.0.1:8000/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message: currentInput }),
            });

            if (!response.ok) {
                throw new Error('Failed to connect to AI server');
            }

            const data = await response.json();

            const aiResponse = {
                id: messages.length + 2,
                type: 'ai',
                text: data.reply,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages(prev => [...prev, aiResponse]);

            // Increment usage count in Firestore
            await updateDoc(doc(db, 'users', currentUser.uid), {
                aiUsageCount: increment(1)
            });
        } catch (error) {
            console.error('Error:', error);
            const errorResponse = {
                id: messages.length + 2,
                type: 'ai',
                text: "I'm sorry, I'm having trouble connecting to my brain right now. Please make sure the backend server is running and try again!",
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages(prev => [...prev, errorResponse]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="main-content">
                <Topbar />

                <div className="ai-assistant-container">
                    <div className="ai-header">
                        <h1 className="ai-title">AI Assistant</h1>
                        <p className="ai-subtitle">Get educational explanations and study guidance</p>
                    </div>

                    <div className="chat-interface">
                        <div className="chat-history">
                            {messages.map((msg) => (
                                <div key={msg.id} className={`message ${msg.type}`}>
                                    <div className="message-content">{msg.text}</div>
                                    <span className="message-time">{msg.time}</span>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>

                        <div className="input-area-wrapper">
                            <div className="chat-input-container">
                                <button className="input-action-btn">
                                    <Mic size={20} />
                                </button>
                                <input
                                    className="chat-input"
                                    placeholder="Ask me anything about your studies..."
                                    value={inputText}
                                    onChange={(e) => setInputText(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                />
                                <button
                                    className="input-action-btn send-btn"
                                    onClick={handleSend}
                                    disabled={isLoading || !inputText.trim()}
                                >
                                    <Send size={18} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <UpgradeModal 
                isOpen={isUpgradeModalOpen} 
                onClose={() => setIsUpgradeModalOpen(false)} 
            />
        </div>
    );
};

export default AIAssistant;
