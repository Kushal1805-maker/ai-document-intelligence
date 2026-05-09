import { useState, useEffect } from 'react';
import DocumentUpload from './components/DocumentUpload';
import DocumentList from './components/DocumentList';
import ChatInterface from './components/ChatInterface';
import TutorChat from './components/TutorChat';
import ChatHistory from './components/ChatHistory';
import TiligonLogo from './components/TiligonLogo';
import ThemeToggle from './components/ThemeToggle';
import AuthPage from './components/AuthPage';
import LoadingSpinner from './components/LoadingSpinner';
import LearnMode from './components/LearnMode';

import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { getDocuments } from './services/api';

// Main App Component
const AppContent = () => {
  const { isAuthenticated, loading, logout, user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('chat'); // chat, tutor
  const [currentChatId, setCurrentChatId] = useState(null);
  const [sidebarTab, setSidebarTab] = useState('documents'); // documents, history
  const [uploadExpanded, setUploadExpanded] = useState(false); // Collapsed by default

  useEffect(() => {
    if (isAuthenticated) {
      loadDocuments();
    }
  }, [isAuthenticated]);

  const loadDocuments = async () => {
    try {
      const docs = await getDocuments();
      setDocuments(docs);
      // Auto-select all documents for convenience
      setSelectedDocuments(docs);
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  };

  const handleDocumentUploaded = () => {
    loadDocuments();
  };

  const handleDocumentSelection = (selectedDocs) => {
    setSelectedDocuments(selectedDocs);
  };

  const handleDocumentDeleted = (deletedDocumentId) => {
    // Remove from documents list
    setDocuments(prev => prev.filter(doc => doc._id !== deletedDocumentId));
    // Remove from selected documents
    setSelectedDocuments(prev => prev.filter(doc => doc._id !== deletedDocumentId));
  };

  const handleChatSelect = (chat) => {
    setCurrentChatId(chat.id);
    // Switch to the appropriate tab if needed
    if (chat.type && chat.type !== activeTab) {
      setActiveTab(chat.type);
    }
  };

  // Show loading spinner while checking authentication
  if (loading) {
    return <LoadingSpinner />;
  }

  // Show auth page if not authenticated
  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <div className="h-screen bg-white dark:bg-gray-900 flex overflow-hidden transition-colors">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-40 w-80 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 transition-transform duration-300 ease-in-out lg:static lg:inset-0 ${sidebarOpen ? 'lg:block' : 'lg:hidden'}`}>
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center space-x-3">
              <TiligonLogo size={28} className="text-gray-900 dark:text-white" />
              <h1 className="text-lg font-medium text-gray-900 dark:text-white">Tiligon</h1>
            </div>
            <div className="flex items-center space-x-2">
              <ThemeToggle />
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* User Info */}
          <div className="p-6 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {user?.name || 'User'}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {user?.email}
                  </p>
                </div>
              </div>
              <button
                onClick={logout}
                className="p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                title="Sign out"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>

          {/* Main Tab Navigation - Hide Tutor for company accounts */}
          <div className="p-6 border-b border-gray-200 dark:border-gray-800">
            {user?.accountType === 'company' ? (
              <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                <div className="px-4 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm rounded-md text-sm font-medium text-center">
                  Policy Chat
                </div>
              </div>
            ) : (
              <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                    activeTab === 'chat'
                      ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  Chat
                </button>
                <button
                  onClick={() => setActiveTab('tutor')}
                  className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                    activeTab === 'tutor'
                      ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  Tutor
                </button>
                <button
                  onClick={() => setActiveTab('learn')}
                  className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                    activeTab === 'learn'
                      ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  Learn
                </button>
              </div>
            )}
          </div>

          {/* Sidebar Tab Navigation */}
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
            <div className="flex space-x-1">
              <button
                onClick={() => setSidebarTab('documents')}
                className={`flex-1 px-3 py-2 rounded-md text-xs font-medium transition-all ${
                  sidebarTab === 'documents'
                    ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                📁 Documents
              </button>
              <button
                onClick={() => setSidebarTab('history')}
                className={`flex-1 px-3 py-2 rounded-md text-xs font-medium transition-all ${
                  sidebarTab === 'history'
                    ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                💬 History
              </button>
            </div>
            
            {/* New Chat Button - only show in history tab */}
            {sidebarTab === 'history' && (
              <div className="mt-3">
                <button
                  onClick={() => {
                    setCurrentChatId(null);
                    // Clear current chat messages by triggering a refresh
                    window.location.hash = `#new-${activeTab}`;
                    setTimeout(() => window.location.hash = '', 100);
                  }}
                  className="w-full px-3 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center justify-center space-x-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>New {activeTab === 'chat' ? 'Chat' : 'Session'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Conditional Content */}
          {sidebarTab === 'documents' ? (
            <>
              {/* Collapsible Upload Section */}
              {(user?.accountType !== 'company' || user?.role === 'admin') && (
                <div className="border-b border-gray-200 dark:border-gray-800">
                  <button
                    onClick={() => setUploadExpanded(!uploadExpanded)}
                    className="w-full px-6 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {user?.accountType === 'company' ? '📋 Upload Policies' : '📄 Upload Documents'}
                    </span>
                    <svg 
                      className={`w-4 h-4 text-gray-500 transition-transform ${uploadExpanded ? 'rotate-180' : ''}`}
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {uploadExpanded && (
                    <div className="px-6 pb-4">
                      <DocumentUpload onDocumentUploaded={handleDocumentUploaded} />
                    </div>
                  )}
                </div>
              )}

              {/* Documents List - Now takes full space */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {user?.accountType === 'company' 
                      ? (user?.role === 'admin' ? '📋 Company Policies' : '📖 Available Policies')
                      : '📄 My Documents'
                    } ({documents.length})
                  </h3>
                </div>
                {user?.accountType === 'company' && user?.role === 'worker' && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                    💡 Select policies to ask questions about them
                  </p>
                )}
                <DocumentList 
                  documents={documents}
                  selectedDocuments={selectedDocuments}
                  onSelectionChange={handleDocumentSelection}
                  onDocumentDeleted={handleDocumentDeleted}
                  userRole={user?.role}
                  accountType={user?.accountType}
                />
              </div>
            </>
          ) : (
            /* Chat History */
            <ChatHistory 
              user={user}
              onChatSelect={handleChatSelect}
              currentChatId={currentChatId}
              activeTab={activeTab}
            />
          )}

          {/* Footer */}
          <div className="p-6 border-t border-gray-200 dark:border-gray-800">
            <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
              <p>Powered by AI</p>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Sidebar Toggle Button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className={`fixed top-1/2 -translate-y-1/2 z-50 p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-r-lg shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-all duration-300 hidden lg:block ${
          sidebarOpen ? 'left-80' : 'left-0'
        }`}
        title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
      >
        <svg 
          className={`w-4 h-4 transition-transform duration-300 ${sidebarOpen ? 'rotate-180' : ''}`} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="flex items-center space-x-3">
            <TiligonLogo size={24} className="text-gray-900 dark:text-white" />
            <span className="font-medium text-gray-900 dark:text-white">Tiligon</span>
          </div>
          <div className="flex items-center space-x-2">
            <ThemeToggle />
            <button
              onClick={logout}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title="Sign out"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>

        {/* Main Interface */}
        <div className="flex-1 overflow-hidden">
          {user?.accountType === 'company' || activeTab === 'chat' ? (
            <ChatInterface 
              selectedDocuments={selectedDocuments}
              user={user}
              currentChatId={currentChatId}
              onChatIdChange={setCurrentChatId}
            />
          ) : activeTab === 'tutor' ? (
            <TutorChat 
              selectedDocuments={selectedDocuments}
              user={user}
              currentChatId={currentChatId}
              onChatIdChange={setCurrentChatId}
            />
          ) : (
            <LearnMode selectedDocuments={selectedDocuments} />
          )}
        </div>
      </div>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

// Main App with Theme and Auth Providers
function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;