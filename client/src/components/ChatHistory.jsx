import { useState, useEffect } from 'react';

const ChatHistory = ({ user, onChatSelect, currentChatId, activeTab }) => {
    const [chatHistory, setChatHistory] = useState([]);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

    useEffect(() => {
        if (user) {
            loadChatHistory();
        } else {
            setChatHistory([]);
        }
    }, [user]);

    const loadChatHistory = () => {
        const saved = localStorage.getItem(`tiligon-chat-history-${user.id}`);
        if (saved) {
            setChatHistory(JSON.parse(saved));
        }
    };

    const saveChatHistory = (history) => {
        localStorage.setItem(`tiligon-chat-history-${user.id}`, JSON.stringify(history));
        setChatHistory(history);
    };

    const saveCurrentChat = (messages, title = null) => {
        if (!user || !messages || messages.length === 0) return;

        const chatTitle = title || generateChatTitle(messages);
        const chatId = currentChatId || `chat_${Date.now()}`;
        
        const chatData = {
            id: chatId,
            title: chatTitle,
            messages: messages,
            timestamp: new Date().toISOString(),
            isPinned: false,
            documentCount: 0 // You can update this based on selected documents
        };

        const existingIndex = chatHistory.findIndex(chat => chat.id === chatId);
        let newHistory;
        
        if (existingIndex >= 0) {
            // Update existing chat
            newHistory = [...chatHistory];
            newHistory[existingIndex] = { ...newHistory[existingIndex], ...chatData };
        } else {
            // Add new chat
            newHistory = [chatData, ...chatHistory];
        }

        saveChatHistory(newHistory);
        return chatId;
    };

    const generateChatTitle = (messages) => {
        const userMessage = messages.find(msg => msg.type === 'user');
        if (userMessage) {
            return userMessage.content.slice(0, 50) + (userMessage.content.length > 50 ? '...' : '');
        }
        return `Chat ${new Date().toLocaleDateString()}`;
    };

    const togglePin = (chatId) => {
        const newHistory = chatHistory.map(chat => 
            chat.id === chatId ? { ...chat, isPinned: !chat.isPinned } : chat
        );
        saveChatHistory(newHistory);
    };

    const deleteChat = (chatId) => {
        const newHistory = chatHistory.filter(chat => chat.id !== chatId);
        saveChatHistory(newHistory);
        setShowDeleteConfirm(null);
    };

    const formatTimestamp = (timestamp) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) return 'Today';
        if (diffDays === 2) return 'Yesterday';
        if (diffDays <= 7) return `${diffDays - 1} days ago`;
        return date.toLocaleDateString();
    };

    // Filter and sort chats based on active tab
    const filteredChats = chatHistory.filter(chat => {
        // If no activeTab is provided, show all chats
        if (!activeTab) return true;
        // Filter by chat type
        return chat.type === activeTab;
    });

    // Sort chats: pinned first, then by timestamp
    const sortedChats = [...filteredChats].sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.timestamp) - new Date(a.timestamp);
    });

    // Expose saveCurrentChat function to parent components
    ChatHistory.saveCurrentChat = saveCurrentChat;

    if (!user) {
        return null;
    }

    return (
        <div className="flex-1 overflow-y-auto">
            <div className="p-4">
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
                    {activeTab === 'chat' ? 'Chat History' : activeTab === 'tutor' ? 'Tutor Sessions' : 'Recent Chats'} ({filteredChats.length})
                </h3>
                
                {filteredChats.length === 0 ? (
                    <div className="text-center py-8">
                        <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                            {activeTab === 'tutor' ? (
                                <svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                </svg>
                            ) : (
                                <svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                            )}
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {activeTab === 'tutor' ? 'No tutor sessions yet' : 'No chat history yet'}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                            {activeTab === 'tutor' ? 'Start a tutoring session to see it here' : 'Start a conversation to see it here'}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {sortedChats.map((chat) => (
                            <div
                                key={chat.id}
                                className={`group relative p-3 rounded-lg cursor-pointer transition-all hover:bg-gray-50 dark:hover:bg-gray-800 ${
                                    currentChatId === chat.id ? 'bg-gray-100 dark:bg-gray-800 ring-1 ring-gray-300 dark:ring-gray-600' : ''
                                }`}
                                onClick={() => onChatSelect(chat)}
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center space-x-2">
                                            {chat.isPinned && (
                                                <svg className="w-3 h-3 text-gray-500 dark:text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                                                </svg>
                                            )}
                                            {chat.type === 'tutor' && (
                                                <span className="text-xs">👨‍🏫</span>
                                            )}
                                            <h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                                {chat.title}
                                            </h4>
                                        </div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                            {formatTimestamp(chat.timestamp)} • {chat.messages.length} messages
                                        </p>
                                    </div>
                                    
                                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                togglePin(chat.id);
                                            }}
                                            className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                                            title={chat.isPinned ? "Unpin chat" : "Pin chat"}
                                        >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                                            </svg>
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setShowDeleteConfirm(chat.id);
                                            }}
                                            className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                                            title="Delete chat"
                                        >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Delete Confirmation Modal */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-sm w-full p-6">
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                            Delete Chat
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                            Are you sure you want to delete this chat? This action cannot be undone.
                        </p>
                        <div className="flex space-x-3">
                            <button
                                onClick={() => setShowDeleteConfirm(null)}
                                className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => deleteChat(showDeleteConfirm)}
                                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-gray-900 dark:bg-gray-100 dark:text-gray-900 rounded-lg hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatHistory;