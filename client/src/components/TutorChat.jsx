import { useState, useRef, useEffect } from 'react';
import { tutorQuery } from '../services/api';
import SystemPromptSettings from './SystemPromptSettings';

// Enhanced format function for better readability
const formatAIResponse = (content) => {
    if (!content || typeof content !== 'string') return '';
    
    try {
        return content
            // Convert **bold** to HTML bold
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            // Convert bullet points to proper HTML lists
            .replace(/^• (.+)$/gm, '<li>$1</li>')
            // Wrap consecutive list items in ul tags
            .replace(/(<li>.*?<\/li>\s*)+/gs, '<ul class="list-disc list-inside space-y-1 my-3">$&</ul>')
            // Convert numbered lists
            .replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>')
            // Convert line breaks to paragraphs
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>')
            // Wrap in paragraphs
            .replace(/^(.+)/, '<p>$1')
            .replace(/(.+)$/, '$1</p>')
            // Clean up empty paragraphs
            .replace(/<p><\/p>/g, '')
            // Fix list formatting inside paragraphs
            .replace(/<p>(<ul>.*?<\/ul>)<\/p>/gs, '$1')
            .replace(/<br><li>/g, '<li>')
            .replace(/<\/li><br>/g, '</li>');
    } catch (error) {
        console.error('Format error:', error);
        return content.replace(/\n/g, '<br>'); // Fallback with basic line breaks
    }
};

const TutorChat = ({ selectedDocuments, user, currentChatId, onChatIdChange }) => {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPromptSettings, setShowPromptSettings] = useState(false);
    const [customPrompt, setCustomPrompt] = useState('');
    const [useCustomPrompt, setUseCustomPrompt] = useState(true); // Always use custom prompt
    const [showQuickPrompts, setShowQuickPrompts] = useState(true);
    const [chatId, setChatId] = useState(null);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        // Load custom prompt settings
        const savedPrompt = localStorage.getItem('tiligon-custom-prompt');
        const savedUseCustom = localStorage.getItem('tiligon-use-custom-prompt') === 'true';

        if (savedPrompt) {
            setCustomPrompt(savedPrompt);
        }
        setUseCustomPrompt(savedUseCustom);
    }, []);

    // Load tutor chat from history when currentChatId changes
    useEffect(() => {
        if (currentChatId && user) {
            const saved = localStorage.getItem(`tiligon-chat-history-${user.id}`);
            if (saved) {
                const chatHistory = JSON.parse(saved);
                const chat = chatHistory.find(c => c.id === currentChatId && c.type === 'tutor');
                if (chat) {
                    setMessages(chat.messages);
                    setChatId(currentChatId);
                }
            }
        }
    }, [currentChatId, user]);

    // Welcome message for tutor mode (separate effect)
    useEffect(() => {
        if (selectedDocuments.length > 0 && messages.length === 0 && !currentChatId) {
            const docNames = selectedDocuments.map(doc => doc.originalName).join(', ');
            setMessages([{
                id: Date.now(),
                type: 'tutor',
                content: `Hello! I'm your **AI Tutor** 👨‍🏫

I'm ready to help you learn from your ${selectedDocuments.length} document(s): **${docNames}**

**What I can do for you:**
• **📚 Explain Concepts** - Break down complex topics in simple terms
• **❓ Answer Questions** - Provide detailed explanations about your documents
• **📝 Create Summaries** - Generate comprehensive notes and key points
• **💡 Provide Examples** - Give practical examples and analogies
• **🎯 Study Support** - Help with exam preparation and learning strategies

**I use your custom prompt settings to provide personalized tutoring that matches your learning style!**

**Ask me anything about your documents to get started!**`,
                timestamp: new Date(),
                confidence: 1.0,
            }]);
        }
    }, [selectedDocuments, currentChatId]); // Removed messages.length dependency

    // Save to tutor history when messages change (but not during initial load)
    useEffect(() => {
        if (messages.length > 1 && user && !currentChatId) { // Only save new conversations
            saveTutorToHistory(messages);
        }
    }, [messages, user, currentChatId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        if (selectedDocuments.length === 0) {
            setMessages(prev => [...prev, {
                id: Date.now(),
                type: 'tutor',
                content: 'Please select at least one document from the sidebar to start your tutoring session.',
                timestamp: new Date(),
                isError: true
            }]);
            return;
        }

        const userMessage = {
            id: Date.now(),
            type: 'user',
            content: input,
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            // Use specialized tutor API with custom prompt
            const selectedDocumentIds = selectedDocuments.map(doc => doc._id);
            const promptToUse = customPrompt || null;
            const response = await tutorQuery(input, selectedDocumentIds, 'tutor', promptToUse);

            const tutorMessage = {
                id: Date.now() + 1,
                type: 'tutor',
                content: response.answer,
                timestamp: new Date(),
                confidence: response.confidence,
                sources: response.sources,
                metadata: response.metadata,
            };

            setMessages(prev => [...prev, tutorMessage]);
        } catch (error) {
            const errorMessage = {
                id: Date.now() + 1,
                type: 'tutor',
                content: 'I encountered an error while helping you. Please try rephrasing your question or try again.',
                timestamp: new Date(),
                isError: true
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    const clearSession = () => {
        setMessages([]);
        setChatId(null);
        if (onChatIdChange) onChatIdChange(null);
    };

    // Save tutor session to history
    const saveTutorToHistory = (updatedMessages) => {
        if (!user || updatedMessages.length === 0) return;

        const userMessage = updatedMessages.find(msg => msg.type === 'user');
        if (!userMessage) return;

        const chatTitle = userMessage.content.slice(0, 50) + (userMessage.content.length > 50 ? '...' : '');
        const currentChatId = chatId || `tutor_${Date.now()}`;
        
        const chatData = {
            id: currentChatId,
            title: `🎓 ${chatTitle}`,
            messages: updatedMessages,
            timestamp: new Date().toISOString(),
            isPinned: false,
            type: 'tutor',
            documentCount: selectedDocuments.length
        };

        // Get existing chat history
        const saved = localStorage.getItem(`tiligon-chat-history-${user.id}`);
        let chatHistory = saved ? JSON.parse(saved) : [];

        const existingIndex = chatHistory.findIndex(chat => chat.id === currentChatId);
        
        if (existingIndex >= 0) {
            // Update existing chat
            chatHistory[existingIndex] = { ...chatHistory[existingIndex], ...chatData };
        } else {
            // Add new chat
            chatHistory = [chatData, ...chatHistory];
        }

        localStorage.setItem(`tiligon-chat-history-${user.id}`, JSON.stringify(chatHistory));
        
        if (!chatId) {
            setChatId(currentChatId);
            if (onChatIdChange) onChatIdChange(currentChatId);
        }
    };

    const handlePromptSettingsSave = (settings) => {
        setCustomPrompt(settings.customPrompt);
        setUseCustomPrompt(settings.useCustomPrompt);
    };

    const quickPrompts = [
        "Create complete exam-ready notes from this document",
        "Explain all concepts in simple, student-friendly language",
        "Give me point-wise notes with examples and analogies",
        "Summarize the key points and main ideas",
        "Create practice questions from this content",
        "What are the most important topics to focus on?",
        "Explain this concept in the simplest way possible",
        "Give me examples to understand this better"
    ];

    return (
        <div className="flex flex-col h-full bg-white dark:bg-gray-900">
            {/* AI Tutor Header */}
            <div className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">AI Tutor</h3>
                        <button
                            onClick={() => setShowPromptSettings(true)}
                            className="flex items-center space-x-1 px-3 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            title="Customize AI Tutor Personality"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span>Customize Tutor</span>
                            {useCustomPrompt && (
                                <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto">
                {messages.length === 0 ? (
                    /* Welcome Screen */
                    <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                        <div className="w-16 h-16 bg-gray-900 dark:bg-gray-100 rounded-2xl flex items-center justify-center mb-6">
                            <svg className="w-8 h-8 text-white dark:text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-semibold text-gray-900 mb-2">Welcome to AI Tutor</h2>
                        <p className="text-gray-600 mb-8 max-w-md">
                            Your personal AI tutor for structured learning, exam preparation, and doubt clearing.
                        </p>

                        {selectedDocuments.length === 0 && (
                            <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 max-w-md">
                                <p className="text-gray-800 dark:text-gray-200 text-sm">
                                    📁 Please upload and select documents to start your tutoring session
                                </p>
                            </div>
                        )}
                    </div>
                ) : (
                    /* Chat Messages */
                    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
                        {messages.map((message) => (
                            <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`flex items-start space-x-3 max-w-3xl ${message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                                    {/* Avatar */}
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${message.type === 'user'
                                        ? 'bg-gray-700 dark:bg-gray-300'
                                        : message.isError
                                            ? 'bg-gray-200 dark:bg-gray-700'
                                            : 'bg-gray-900 dark:bg-gray-100'
                                        }`}>
                                        {message.type === 'user' ? (
                                            <svg className="w-4 h-4 text-white dark:text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                        ) : message.isError ? (
                                            <svg className="w-4 h-4 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        ) : (
                                            <svg className="w-4 h-4 text-white dark:text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                            </svg>
                                        )}
                                    </div>

                                    {/* Message Content */}
                                    <div className={`flex-1 ${message.type === 'user' ? 'text-right' : 'text-left'}`}>
                                        <div className={`inline-block p-4 rounded-2xl ${message.type === 'user'
                                            ? 'bg-gray-700 text-white dark:bg-gray-300 dark:text-gray-900'
                                            : message.isError
                                                ? 'bg-gray-100 text-gray-800 border border-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600'
                                                : 'bg-gray-50 text-gray-900 border border-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700'
                                            }`}>
                                            {/* Enhanced message rendering with proper formatting */}
                                            {message.type === 'tutor' && !message.isError ? (
                                                <div
                                                    className="prose prose-sm max-w-none prose-headings:text-gray-900 dark:prose-headings:text-gray-100 prose-p:text-gray-700 dark:prose-p:text-gray-300 prose-strong:text-gray-900 dark:prose-strong:text-gray-100 prose-ul:text-gray-700 dark:prose-ul:text-gray-300 prose-li:text-gray-700 dark:prose-li:text-gray-300"
                                                    dangerouslySetInnerHTML={{
                                                        __html: formatAIResponse(message.content || 'No content available')
                                                    }}
                                                />
                                            ) : (
                                                <div className="whitespace-pre-wrap">
                                                    {message.content || 'No content available'}
                                                </div>
                                            )}

                                            {/* Tutor metadata */}
                                            {message.type === 'tutor' && !message.isError && message.confidence && (
                                                <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <div className="flex items-center space-x-2">
                                                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                                                                👨‍🏫 AI Tutor
                                                            </span>

                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <div className={`w-2 h-2 rounded-full ${message.confidence > 0.8 ? 'bg-gray-700 dark:bg-gray-300' :
                                                                message.confidence > 0.6 ? 'bg-gray-500' : 'bg-gray-400'
                                                                }`}></div>
                                                            <span className="text-xs text-gray-500">
                                                                {Math.round(message.confidence * 100)}% confidence
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Source details */}
                                                    {message.sources && message.sources.length > 0 && (
                                                        <div className="text-xs text-gray-500">
                                                            <span className="font-medium">Learning from: </span>
                                                            {message.sources.map((source, idx) => (
                                                                <span key={idx}>
                                                                    {source.documentName}
                                                                    {idx < message.sources.length - 1 ? ', ' : ''}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div className={`text-xs text-gray-500 mt-2 ${message.type === 'user' ? 'text-right' : 'text-left'}`}>
                                            {message.timestamp ? new Date(message.timestamp).toLocaleTimeString() : 'Now'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Loading indicator */}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="flex items-start space-x-3">
                                    <div className="w-8 h-8 bg-gray-900 dark:bg-gray-100 rounded-full flex items-center justify-center">
                                        <svg className="w-4 h-4 text-white dark:text-gray-900 animate-spin" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-4 border border-gray-200 dark:border-gray-700">
                                        <div className="flex items-center space-x-2">
                                            <div className="flex space-x-1">
                                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                            </div>
                                            <span className="text-xs text-gray-600">Tutor is thinking...</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>
                )}
            </div>

            {/* Quick Prompts */}
            {selectedDocuments.length > 0 && showQuickPrompts && (
                <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-4">
                    <div className="max-w-4xl mx-auto">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Quick prompts:</p>
                            <button
                                onClick={() => setShowQuickPrompts(false)}
                                className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                                title="Hide quick prompts"
                            >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {quickPrompts.map((prompt, index) => (
                                <button
                                    key={index}
                                    onClick={() => setInput(prompt)}
                                    className="text-xs px-3 py-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-full hover:bg-gray-50 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 transition-colors"
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Input Area */}
            <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4">
                <div className="max-w-4xl mx-auto">
                    <form onSubmit={handleSubmit} className="flex items-end space-x-3">
                        <div className="flex-1 relative">
                            <textarea
                                ref={inputRef}
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder={selectedDocuments.length > 0
                                    ? "Ask your tutor anything..."
                                    : "Select documents first to start your tutoring session..."
                                }
                                disabled={selectedDocuments.length === 0 || isLoading}
                                className="w-full px-4 py-3 pr-12 border border-gray-300 dark:border-gray-600 rounded-2xl focus:ring-2 focus:ring-gray-500 focus:border-transparent resize-none disabled:bg-gray-50 disabled:text-gray-500 max-h-32 dark:bg-gray-700 dark:text-gray-100"
                                rows="1"
                                style={{
                                    minHeight: '48px',
                                    height: 'auto',
                                    overflowY: input.split('\\n').length > 3 ? 'scroll' : 'hidden'
                                }}
                            />
                            {input.trim() && (
                                <button
                                    type="button"
                                    onClick={() => setInput('')}
                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            )}
                        </div>
                        <button
                            type="submit"
                            disabled={!input.trim() || selectedDocuments.length === 0 || isLoading}
                            className="p-3 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-2xl hover:bg-gray-800 dark:hover:bg-gray-200 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex-shrink-0"
                        >
                            {isLoading ? (
                                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                </svg>
                            )}
                        </button>
                    </form>

                    {/* Clear session button and show quick prompts */}
                    {(messages.length > 0 || (!showQuickPrompts && selectedDocuments.length > 0)) && (
                        <div className="flex justify-center items-center gap-4 mt-3">
                            {messages.length > 0 && (
                                <button
                                    onClick={clearSession}
                                    className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 px-3 py-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                >
                                    Clear tutoring session
                                </button>
                            )}
                            {!showQuickPrompts && selectedDocuments.length > 0 && (
                                <button
                                    onClick={() => setShowQuickPrompts(true)}
                                    className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 px-3 py-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                >
                                    Show quick prompts
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
            {/* System Prompt Settings Modal */}
            <SystemPromptSettings
                isOpen={showPromptSettings}
                onClose={() => setShowPromptSettings(false)}
                onSave={handlePromptSettingsSave}
            />
        </div>
    );
};

export default TutorChat;