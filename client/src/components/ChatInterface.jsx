import { useState, useRef, useEffect } from 'react';
import { queryDocuments } from '../services/api';
import TiligonLogo from './TiligonLogo';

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

const ChatInterface = ({ selectedDocuments, user, currentChatId, onChatIdChange }) => {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showSuggestedQuestions, setShowSuggestedQuestions] = useState(true);
    const [chatId, setChatId] = useState(null);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Load chat from history when currentChatId changes
    useEffect(() => {
        if (currentChatId && user) {
            const saved = localStorage.getItem(`tiligon-chat-history-${user.id}`);
            if (saved) {
                const chatHistory = JSON.parse(saved);
                const chat = chatHistory.find(c => c.id === currentChatId && c.type === 'chat');
                if (chat) {
                    setMessages(chat.messages);
                    setChatId(currentChatId);
                }
            }
        }
    }, [currentChatId, user]);

    // Welcome message when documents are selected (separate effect)
    useEffect(() => {
        if (selectedDocuments.length > 0 && messages.length === 0 && !currentChatId) {
            setMessages([{
                id: Date.now(),
                type: 'assistant',
                content: user?.role === 'admin' 
                    ? `Hello! I'm **Tiligon**, your AI policy assistant 🤖

As an admin, you can upload and manage company policies. Ask me anything about the uploaded documents.`
                    : `Hello! I'm **Tiligon**, your company policy assistant 🤖

I'm here to help you understand company policies and procedures. Ask me anything about:
• Company policies
• Employee handbook
• Procedures and guidelines
• Rules and regulations

Select policies from the sidebar to get started!`,
                timestamp: new Date(),
                confidence: 1.0,
                documents: selectedDocuments.map(doc => doc.originalName)
            }]);
        }
    }, [selectedDocuments, currentChatId]); // Removed messages.length dependency

    // Save to chat history when messages change (but not during initial load)
    useEffect(() => {
        if (messages.length > 1 && user && !currentChatId) { // Only save new conversations
            saveChatToHistory(messages);
        }
    }, [messages, user, currentChatId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        if (selectedDocuments.length === 0) {
            setMessages(prev => [...prev, {
                id: Date.now(),
                type: 'assistant',
                content: 'Please select at least one document from the sidebar to start asking questions.',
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
            // Query only the selected documents
            const selectedDocumentIds = selectedDocuments.map(doc => doc._id);
            const response = await queryDocuments(input, selectedDocumentIds);

            const assistantMessage = {
                id: Date.now() + 1,
                type: 'assistant',
                content: response.answer,
                timestamp: new Date(),
                confidence: response.confidence,
                sources: response.sources,
                metadata: response.metadata
            };

            setMessages(prev => [...prev, assistantMessage]);
        } catch (error) {
            const errorMessage = {
                id: Date.now() + 1,
                type: 'assistant',
                content: 'I encountered an error while processing your question. Please try again or rephrase your query.',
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

    const clearChat = () => {
        setMessages([]);
        setChatId(null);
        if (onChatIdChange) onChatIdChange(null);
    };

    // Save chat to history
    const saveChatToHistory = (updatedMessages) => {
        if (!user || updatedMessages.length === 0) return;

        const userMessage = updatedMessages.find(msg => msg.type === 'user');
        if (!userMessage) return;

        const chatTitle = userMessage.content.slice(0, 50) + (userMessage.content.length > 50 ? '...' : '');
        const currentChatId = chatId || `chat_${Date.now()}`;

        const chatData = {
            id: currentChatId,
            title: chatTitle,
            messages: updatedMessages,
            timestamp: new Date().toISOString(),
            isPinned: false,
            type: 'chat',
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

    const suggestedQuestions = [
        "Summarize the key points in this document",
        "Explain the main concepts for a beginner",
        "What are the most important topics covered?",
        "Give me examples or analogies to understand better",
        "How does this work step by step?",
        "What are the benefits and advantages mentioned?",
        "Compare different approaches or methods",
        "What should I know about this topic?"
    ];

    return (
        <div className="flex flex-col h-full bg-white dark:bg-gray-900 transition-colors">
            {/* Chat Header - Only show on mobile when there are messages */}
            {messages.length > 0 && (
                <div className="lg:hidden bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 bg-gray-900 dark:bg-gray-100 rounded-full flex items-center justify-center">
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                        </div>
                        <span className="text-sm font-medium text-gray-700">
                            {selectedDocuments.length > 0
                                ? `Analyzing ${selectedDocuments.length} document(s)`
                                : 'Ready to help'
                            }
                        </span>
                    </div>
                    <button
                        onClick={clearChat}
                        className="text-gray-400 hover:text-gray-600 text-sm"
                    >
                        Clear
                    </button>
                </div>
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto">
                {messages.length === 0 ? (
                    /* Welcome Screen */
                    <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                        <TiligonLogo size={64} className="text-gray-900 dark:text-white mb-6" />
                        <h2 className="text-2xl font-medium text-gray-900 dark:text-white mb-2">Welcome to Tiligon</h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md">
                            Your AI-powered document assistant. Upload documents and ask questions to get intelligent, detailed answers.
                        </p>

                        {selectedDocuments.length > 0 ? (
                            showSuggestedQuestions ? (
                                <div className="w-full max-w-2xl">
                                    <div className="flex items-center justify-between mb-4">
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Try asking:</p>
                                        <button
                                            onClick={() => setShowSuggestedQuestions(false)}
                                            className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                                            title="Hide suggested questions"
                                        >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {suggestedQuestions.slice(0, 6).map((question, index) => (
                                            <button
                                                key={index}
                                                onClick={() => setInput(question)}
                                                className="text-left p-3 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 transition-colors border border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500"
                                            >
                                                {question}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="w-full max-w-2xl text-center">
                                    <button
                                        onClick={() => setShowSuggestedQuestions(true)}
                                        className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 px-3 py-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                    >
                                        Show suggested questions
                                    </button>
                                </div>
                            )
                        ) : (
                            <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 max-w-md">
                                <p className="text-gray-800 dark:text-gray-200 text-sm">
                                    📁 Please upload and select documents from the sidebar to start chatting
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
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                            </svg>
                                        )}
                                    </div>

                                    {/* Message Content */}
                                    <div className={`flex-1 ${message.type === 'user' ? 'text-right' : 'text-left'}`}>
                                        <div className={`inline-block p-4 rounded-2xl ${message.type === 'user'
                                            ? 'bg-gray-700 text-white dark:bg-gray-300 dark:text-gray-900'
                                            : message.isError
                                                ? 'bg-gray-100 text-gray-800 border border-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600'
                                                : 'bg-gray-50 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                                            }`}>
                                            {/* Enhanced message rendering with proper formatting */}
                                            {message.type === 'assistant' && !message.isError ? (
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

                                            {/* Enhanced metadata for assistant messages */}
                                            {message.type === 'assistant' && !message.isError && message.confidence && (
                                                <div className="mt-4 pt-3 border-t border-gray-200">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <div className="flex items-center space-x-2">
                                                            <div className={`w-2 h-2 rounded-full ${message.confidence > 0.8 ? 'bg-gray-700 dark:bg-gray-300' :
                                                                message.confidence > 0.6 ? 'bg-gray-500' : 'bg-gray-400'
                                                                }`}></div>
                                                            <span className="text-xs font-medium text-gray-600">
                                                                {message.confidence > 0.8 ? 'High Confidence' :
                                                                    message.confidence > 0.6 ? 'Good Confidence' : 'Moderate Confidence'}
                                                            </span>
                                                            <span className="text-xs text-gray-500">
                                                                ({Math.round(message.confidence * 100)}%)
                                                            </span>
                                                        </div>
                                                        {message.sources && message.sources.length > 0 && (
                                                            <span className="text-xs text-gray-500">
                                                                📄 {message.sources.length} source{message.sources.length !== 1 ? 's' : ''}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* AI System Badge */}
                                                    {message.metadata?.processingType && (
                                                        <div className="mb-2">
                                                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${message.metadata.processingType === 'groq_llama'
                                                                ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                                                                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                                                                }`}>
                                                                {message.metadata.processingType === 'groq_llama' ? '⚡ Groq AI' : '🧠 AI Analysis'}
                                                            </span>
                                                        </div>
                                                    )}

                                                    {/* Source details */}
                                                    {message.sources && message.sources.length > 0 && (
                                                        <div className="text-xs text-gray-500">
                                                            <span className="font-medium">Sources: </span>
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
                                    <div className="bg-gray-50 rounded-2xl p-4">
                                        <div className="flex space-x-1">
                                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>
                )}
            </div>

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
                                    ? "Ask me anything about your documents..."
                                    : "Select documents first to start asking questions..."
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

                    {/* Clear chat button */}
                    {messages.length > 0 && (
                        <div className="flex justify-center mt-3">
                            <button
                                onClick={clearChat}
                                className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 px-3 py-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            >
                                Clear conversation
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ChatInterface;