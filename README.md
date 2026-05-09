# 🚀 AI Document Intelligence Platform

A production-ready, full-stack AI-powered document intelligence platform that enables users to upload documents and interact with them through natural language conversations. Built with modern technologies and designed for scalability.

## ✨ Features

### 🧠 **Intelligent Document Analysis**
- **Multi-format Support**: PDF and text file processing
- **AI-Powered Understanding**: GPT-3.5-turbo for deep content comprehension
- **Smart Summarization**: Automatic document summaries with key insights
- **Semantic Search**: Advanced text analysis with fallback capabilities

### 💬 **Interactive Chat Interface**
- **Natural Language Queries**: Ask questions in plain English
- **Multi-Document Analysis**: Select and query multiple documents simultaneously
- **Conversation History**: Persistent chat sessions with context
- **Real-time Responses**: Instant AI-generated answers with confidence scores

### 🎨 **Modern User Experience**
- **Responsive Design**: Works seamlessly on desktop and mobile
- **Drag & Drop Upload**: Intuitive file upload with progress tracking
- **Multi-Selection**: Choose multiple documents for comprehensive analysis
- **Real-time Updates**: Live chat interface with typing indicators

### 🔧 **Advanced Capabilities**
- **Query Type Detection**: Specialized handling for definitions, explanations, analogies, etc.
- **Confidence Scoring**: Reliability indicators for AI responses
- **Fallback Systems**: Robust error handling and alternative processing methods
- **Source Attribution**: Clear references to document sources

## 🛠 Tech Stack

### Backend
- **Runtime**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **AI Integration**: OpenAI GPT-3.5-turbo & text-embedding-ada-002
- **File Processing**: pdf-parse, multer for uploads
- **Architecture**: RESTful API with modular services

### Frontend
- **Framework**: React 18 with modern hooks
- **Build Tool**: Vite for fast development and building
- **Styling**: TailwindCSS with custom gradients and animations
- **State Management**: React hooks with context
- **HTTP Client**: Axios for API communication

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- OpenAI API key

### 1. Installation

```bash
# Clone the repository
git clone <repository-url>
cd ai-document-intelligence

# Install backend dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..
```

### 2. Environment Setup

Create a `.env` file in the root directory:

```env
PORT=8080
MONGODB_URI=mongodb://localhost:27017/document-intelligence
OPENAI_API_KEY=your_openai_api_key_here
NODE_ENV=development
```

### 3. Start the Application

```bash
# Start both backend and frontend
npm run dev
```

**Access the application:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:8080

## 📖 Usage Guide

### 1. **Upload Documents**
- Navigate to the "Manage" tab
- Drag & drop files or click to browse
- Supports PDF and TXT files up to 10MB each
- Multiple file upload supported

### 2. **Select Documents for Analysis**
- Click on documents to select/deselect them
- Selected documents appear in the chat interface
- You can analyze multiple documents simultaneously

### 3. **Start Conversations**
- Switch to the "Chat" tab
- Ask questions in natural language
- Try different types of queries:
  - **Explanations**: "Explain machine learning for a beginner"
  - **Summaries**: "Summarize the main points"
  - **Analogies**: "Give me an analogy for neural networks"
  - **Definitions**: "What is deep learning?"
  - **Comparisons**: "Compare supervised and unsupervised learning"

### 4. **Interpret Results**
- Each response includes confidence scores
- Source attribution shows which documents were referenced
- Processing method indicates the analysis approach used

## 🏗 Architecture

### Backend Services

```
server/
├── index.js                 # Express server setup
├── models/
│   └── Document.js          # MongoDB schema
├── routes/
│   ├── documents.js         # Upload & management
│   └── queries.js           # Query processing
└── services/
    ├── documentProcessor.js # Text extraction & processing
    └── ragService.js        # AI analysis & RAG implementation
```

### Frontend Components

```
client/src/
├── components/
│   ├── ChatInterface.jsx    # Main chat UI
│   ├── DocumentList.jsx     # Document management
│   ├── DocumentUpload.jsx   # File upload interface
│   └── QueryInterface.jsx   # Legacy query component
├── services/
│   └── api.js              # API communication
└── App.jsx                 # Main application
```

## 🔧 API Reference

### Documents
- `POST /api/documents/upload` - Upload document(s)
- `GET /api/documents` - List all documents
- `GET /api/documents/:id` - Get specific document

### Queries
- `POST /api/queries` - Process natural language query

**Query Request:**
```json
{
  "query": "Explain machine learning",
  "documentId": "optional_document_id"
}
```

**Query Response:**
```json
{
  "answer": "Machine learning is...",
  "confidence": 0.85,
  "sources": [...],
  "metadata": {
    "searchMethod": "intelligent_text",
    "queryType": "explanation"
  }
}
```

## 🚀 Deployment

### Environment Variables for Production

```env
NODE_ENV=production
PORT=8080
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/document-intelligence
OPENAI_API_KEY=your_production_openai_key
```

### Build for Production

```bash
# Build frontend
cd client && npm run build

# Start production server
npm start
```

### Docker Deployment (Optional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN cd client && npm ci && npm run build
EXPOSE 8080
CMD ["npm", "start"]
```

## 🔒 Security Considerations

- **File Upload Limits**: 10MB per file, specific MIME types only
- **Input Validation**: Comprehensive request validation
- **Error Handling**: Graceful error responses without sensitive data
- **Rate Limiting**: Consider implementing for production use
- **API Key Security**: Never expose OpenAI keys in frontend

## 🎯 Performance Optimization

- **Chunking Strategy**: Intelligent text segmentation for better processing
- **Caching**: Ready for Redis integration for response caching
- **Memory Management**: Optimized for large document processing
- **Fallback Systems**: Multiple processing strategies for reliability

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, please open an issue in the GitHub repository or contact the development team.

---

**Built with ❤️ for intelligent document analysis**# ai-document-intelligence
