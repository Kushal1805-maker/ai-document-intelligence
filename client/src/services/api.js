import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      // Token expired or invalid
      console.log('Authentication failed, redirecting to login...');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export const uploadDocument = async (file, category = 'policy') => {
  // Check if user is authenticated
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Please log in to upload documents');
  }

  const formData = new FormData();
  formData.append('document', file);
  formData.append('category', category);
  
  // Don't set Content-Type header - let the browser set it with boundary
  const response = await api.post('/documents/upload', formData);
  
  return response.data;
};

export const getDocuments = async () => {
  const response = await api.get('/documents');
  return response.data;
};

export const getDocument = async (id) => {
  const response = await api.get(`/documents/${id}`);
  return response.data;
};

export const queryDocuments = async (query, documentIds = null) => {
  const response = await api.post('/queries', {
    query,
    documentIds,
  });
  return response.data;
};

// Tutor-specific API functions
export const tutorQuery = async (query, documentIds = null, mode = 'explain', customPrompt = null) => {
  const response = await api.post('/tutor/query', {
    query,
    documentIds,
    mode,
    customPrompt,
  });
  return response.data;
};



export const deleteDocument = async (documentId) => {
  const response = await api.delete(`/documents/${documentId}`);
  return response.data;
};

// ──── Learn Mode API Functions ────────────────────────────────

export const generateQuiz = async (documentIds = [], topic = '', questionCount = 5, difficulty = 'medium') => {
  const response = await api.post('/tutor/quiz', { documentIds, topic, questionCount, difficulty });
  return response.data;
};

export const submitQuizResult = async (topic, questions, documentIds = []) => {
  const response = await api.post('/progress/submit', { topic, questions, documentIds });
  return response.data;
};

export const getWeakTopics = async () => {
  const response = await api.get('/progress/weak-topics');
  return response.data;
};

export const getLearningRoadmap = async () => {
  const response = await api.get('/progress/roadmap');
  return response.data;
};

export const explainCodingProblem = async (problemText) => {
  const response = await api.post('/tutor/explain-problem', { problemText });
  return response.data;
};