import { useState } from 'react';
import { deleteDocument } from '../services/api';

const DocumentList = ({ documents, selectedDocuments, onSelectionChange, onDocumentDeleted, userRole, accountType }) => {
  const [selectAll, setSelectAll] = useState(false);
  const [deletingIds, setDeletingIds] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const handleSelectAll = () => {
    if (selectAll) {
      onSelectionChange([]);
      setSelectAll(false);
    } else {
      onSelectionChange(documents);
      setSelectAll(true);
    }
  };

  const handleDocumentToggle = (document) => {
    const isSelected = selectedDocuments.some(doc => doc._id === document._id);
    
    if (isSelected) {
      const newSelection = selectedDocuments.filter(doc => doc._id !== document._id);
      onSelectionChange(newSelection);
      if (newSelection.length === 0) setSelectAll(false);
    } else {
      const newSelection = [...selectedDocuments, document];
      onSelectionChange(newSelection);
      if (newSelection.length === documents.length) setSelectAll(true);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleDeleteDocument = async (document, event) => {
    event.stopPropagation(); // Prevent triggering selection
    
    if (!confirm(`Are you sure you want to delete "${document.originalName}"?`)) {
      return;
    }

    setDeletingIds(prev => new Set([...prev, document._id]));
    
    try {
      await deleteDocument(document._id);
      
      // Remove from selected documents if it was selected
      const newSelection = selectedDocuments.filter(doc => doc._id !== document._id);
      onSelectionChange(newSelection);
      
      // Notify parent component to refresh the document list
      if (onDocumentDeleted) {
        onDocumentDeleted(document._id);
      }
      
    } catch (error) {
      console.error('Error deleting document:', error);
      alert('Failed to delete document. Please try again.');
    } finally {
      setDeletingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(document._id);
        return newSet;
      });
    }
  };

  // Filter and sort documents
  const filteredDocuments = documents
    .filter(doc => {
      // Search filter
      const matchesSearch = doc.originalName.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Category filter
      const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory;
      
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.uploadedAt) - new Date(a.uploadedAt);
        case 'oldest':
          return new Date(a.uploadedAt) - new Date(b.uploadedAt);
        case 'name':
          return a.originalName.localeCompare(b.originalName);
        case 'size':
          return b.fileSize - a.fileSize;
        default:
          return 0;
      }
    });

  const categories = ['all', 'policy', 'handbook', 'procedure', 'guideline', 'other'];
  const categoryIcons = {
    all: '📁',
    policy: '📋',
    handbook: '📖',
    procedure: '📝',
    guideline: '📌',
    other: '📄'
  };

  if (documents.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
          <svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400">No documents uploaded yet</p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Upload your first PDF to get started</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Compact Search & Filter Bar */}
      <div className="space-y-2">
        {/* Search Bar */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-1.5 pl-8 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-400"
          />
          <svg className="absolute left-2.5 top-2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1.5 text-gray-400 hover:text-gray-600"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Compact Filter Row */}
        <div className="flex items-center gap-2 text-xs">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="flex-1 px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          >
            <option value="all">📁 All</option>
            <option value="policy">📋 Policy</option>
            <option value="handbook">📖 Handbook</option>
            <option value="procedure">📝 Procedure</option>
            <option value="guideline">📌 Guideline</option>
            <option value="other">📄 Other</option>
          </select>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="flex-1 px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          >
            <option value="newest">⬇️ Newest</option>
            <option value="oldest">⬆️ Oldest</option>
            <option value="name">🔤 Name</option>
            <option value="size">📊 Size</option>
          </select>
        </div>

        {/* Results Count */}
        {(searchQuery || selectedCategory !== 'all') && (
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {filteredDocuments.length} of {documents.length} documents
          </div>
        )}
      </div>

      {/* Select All - Compact */}
      {filteredDocuments.length > 1 && (
        <div className="flex items-center justify-between py-1.5 border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={handleSelectAll}
            className="flex items-center space-x-1.5 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
          >
            <div className={`w-3.5 h-3.5 rounded border-2 flex items-center justify-center ${
              selectAll ? 'bg-gray-900 border-gray-900 dark:bg-white dark:border-white' : 'border-gray-300 dark:border-gray-600'
            }`}>
              {selectAll && (
                <svg className="w-2.5 h-2.5 text-white dark:text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            <span>{selectAll ? 'Deselect' : 'Select'} All</span>
          </button>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {selectedDocuments.length} selected
          </span>
        </div>
      )}

      {/* Document List */}
      <div className="space-y-2">
        {filteredDocuments.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-gray-500 dark:text-gray-400">No documents match your filters</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="mt-2 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
            >
              Clear filters
            </button>
          </div>
        ) : (
          filteredDocuments.map((document) => {
          const isSelected = selectedDocuments.some(doc => doc._id === document._id);
          
          return (
            <div
              key={document._id}
              onClick={() => handleDocumentToggle(document)}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                isSelected
                  ? 'bg-gray-50 border-gray-400 ring-1 ring-gray-300 dark:bg-gray-800 dark:border-gray-600 dark:ring-gray-700'
                  : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:bg-gray-900 dark:border-gray-700 dark:hover:border-gray-600 dark:hover:bg-gray-800'
              }`}
            >
              <div className="flex items-start space-x-3">
                {/* Checkbox */}
                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center mt-0.5 flex-shrink-0 ${
                  isSelected ? 'bg-gray-900 border-gray-900 dark:bg-white dark:border-white' : 'border-gray-300'
                }`}>
                  {isSelected && (
                    <svg className="w-3 h-3 text-white dark:text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>

                {/* Document Icon */}
                <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>

                {/* Document Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                    {document.originalName}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <div className="flex items-center space-x-1.5 text-xs text-gray-500 dark:text-gray-400">
                      <span>{formatFileSize(document.fileSize)}</span>
                      <span>•</span>
                      <span>{formatDate(document.uploadedAt)}</span>
                    </div>
                    {document.category && document.category !== 'other' && (
                      <span className="text-xs">
                        {categoryIcons[document.category]}
                      </span>
                    )}
                  </div>
                  
                  {/* Processing Status */}
                  {document.processingStatus && (
                    <div className="mt-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        document.processingStatus === 'completed'
                          ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                          : document.processingStatus === 'processing'
                            ? 'bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-300'
                            : 'bg-gray-300 text-gray-800 dark:bg-gray-500 dark:text-gray-200'
                      }`}>
                        {document.processingStatus === 'completed' && '✓ Ready'}
                        {document.processingStatus === 'processing' && '⏳ Processing'}
                        {document.processingStatus === 'failed' && '✗ Failed'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Delete Button - Admin for company, always for personal */}
                {(accountType === 'personal' || userRole === 'admin') && (
                  <button
                    onClick={(e) => handleDeleteDocument(document, e)}
                    disabled={deletingIds.has(document._id)}
                    className="p-1 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors disabled:opacity-50"
                    title="Delete document"
                  >
                    {deletingIds.has(document._id) ? (
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })
        )}
      </div>

      {/* Selection Summary */}
      {selectedDocuments.length > 0 && (
        <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-2">
            <svg className="w-4 h-4 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
              {selectedDocuments.length} document{selectedDocuments.length !== 1 ? 's' : ''} selected for analysis
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentList;