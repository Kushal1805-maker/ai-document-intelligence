import { useState } from 'react';
import { generateQuiz, submitQuizResult } from '../services/api';
import QuizPlayer from './QuizPlayer';
import QuizResults from './QuizResults';
import WeakTopics from './WeakTopics';
import LearningRoadmap from './LearningRoadmap';
import ProblemExplainer from './ProblemExplainer';

const TABS = [
  { key: 'quiz',       label: '🧠 Quiz',       title: 'Auto Quiz Generator' },
  { key: 'progress',  label: '📊 Progress',    title: 'Weak Topic Detector' },
  { key: 'roadmap',   label: '🗺️ Roadmap',     title: 'Learning Roadmap' },
  { key: 'problem',   label: '💻 Explainer',   title: 'Problem Explainer' },
];

// Quiz sub-states: 'setup' | 'playing' | 'results'
export default function LearnMode({ selectedDocuments = [] }) {
  const [activeTab, setActiveTab] = useState('quiz');

  // --- Quiz state ---
  const [quizSetup, setQuizSetup] = useState({
    topic: '',
    questionCount: 5,
    difficulty: 'medium',
  });
  const [quizState, setQuizState] = useState('setup'); // 'setup' | 'loading' | 'playing' | 'results'
  const [quizData, setQuizData] = useState(null); // { questions, topic }
  const [quizResults, setQuizResults] = useState(null);
  const [quizError, setQuizError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const documentIds = selectedDocuments.map(d => d._id);

  const startQuiz = async () => {
    setQuizState('loading');
    setQuizError(null);
    try {
      const data = await generateQuiz(
        documentIds,
        quizSetup.topic,
        quizSetup.questionCount,
        quizSetup.difficulty
      );
      setQuizData(data);
      setQuizState('playing');
    } catch (err) {
      setQuizError('Failed to generate quiz. Please try again.');
      setQuizState('setup');
    }
  };

  const handleQuizComplete = async (results) => {
    setQuizResults(results);
    setQuizState('results');
    // Submit to backend (non-blocking)
    try {
      setSubmitting(true);
      await submitQuizResult(quizData.topic, results, documentIds);
    } catch (e) {
      console.warn('Failed to submit quiz result:', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    setQuizData(null);
    setQuizResults(null);
    setQuizState('setup');
  };

  const handleViewProgress = () => {
    setActiveTab('progress');
  };

  const handleGenerateQuiz = (preFillTopic = '') => {
    setActiveTab('quiz');
    if (preFillTopic) setQuizSetup(s => ({ ...s, topic: preFillTopic }));
    handleRetake();
  };

  // ---- Render quiz panel ----
  const renderQuizPanel = () => {
    if (quizState === 'loading') {
      return (
        <div className="flex items-center justify-center h-full bg-gray-950">
          <div className="text-center">
            <div className="w-10 h-10 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-400 text-sm">Generating your quiz with AI...</p>
          </div>
        </div>
      );
    }

    if (quizState === 'playing' && quizData) {
      return (
        <QuizPlayer
          questions={quizData.questions}
          topic={quizData.topic}
          onComplete={handleQuizComplete}
        />
      );
    }

    if (quizState === 'results' && quizResults) {
      return (
        <QuizResults
          results={quizResults}
          topic={quizData?.topic || 'Quiz'}
          onRetake={handleRetake}
          onViewProgress={handleViewProgress}
        />
      );
    }

    // Setup screen
    return (
      <div className="h-full overflow-y-auto bg-gray-950 text-white">
        <div className="max-w-lg mx-auto px-6 py-8">
          <div className="text-center mb-8">
            <div className="text-5xl mb-3">🧠</div>
            <h2 className="text-2xl font-bold text-white mb-1">Auto Quiz Generator</h2>
            <p className="text-sm text-gray-400">AI generates quizzes from your documents</p>
          </div>

          <div className="space-y-5 mb-8">
            {/* Topic */}
            <div>
              <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">Topic (optional)</label>
              <input
                type="text"
                value={quizSetup.topic}
                onChange={e => setQuizSetup(s => ({ ...s, topic: e.target.value }))}
                placeholder="e.g. Binary Search, Recursion, Arrays..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/30 transition-all"
              />
              {selectedDocuments.length > 0 && (
                <p className="text-xs text-gray-600 mt-1.5">
                  📄 Using {selectedDocuments.length} selected document{selectedDocuments.length > 1 ? 's' : ''}
                </p>
              )}
            </div>

            {/* Question count */}
            <div>
              <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
                Number of Questions: <span className="text-violet-400">{quizSetup.questionCount}</span>
              </label>
              <input
                type="range"
                min={3} max={10} step={1}
                value={quizSetup.questionCount}
                onChange={e => setQuizSetup(s => ({ ...s, questionCount: Number(e.target.value) }))}
                className="w-full accent-violet-500"
              />
              <div className="flex justify-between text-xs text-gray-600 mt-1">
                <span>3</span><span>10</span>
              </div>
            </div>

            {/* Difficulty */}
            <div>
              <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">Difficulty</label>
              <div className="grid grid-cols-3 gap-2">
                {['easy', 'medium', 'hard'].map(d => (
                  <button
                    key={d}
                    onClick={() => setQuizSetup(s => ({ ...s, difficulty: d }))}
                    className={`py-2.5 rounded-xl text-sm font-medium border transition-all capitalize ${
                      quizSetup.difficulty === d
                        ? d === 'easy'   ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : d === 'medium' ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        :                  'bg-red-500/20 border-red-400 text-red-300'
                        : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {d === 'easy' ? '🟢' : d === 'medium' ? '🟡' : '🔴'} {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {quizError && <p className="text-red-400 text-sm text-center mb-4">{quizError}</p>}

          <button
            onClick={startQuiz}
            className="w-full py-4 rounded-xl text-base font-semibold bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white transition-all shadow-xl shadow-violet-500/30"
          >
            ✨ Generate Quiz
          </button>

          {selectedDocuments.length === 0 && (
            <p className="text-xs text-amber-400/80 text-center mt-4">
              💡 Select documents from the sidebar to ground the quiz in your study materials
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-gray-950">
      {/* Sub-tab navigation */}
      <div className="flex-shrink-0 px-4 pt-4 pb-0 border-b border-white/10">
        <div className="flex gap-1">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2.5 rounded-t-lg text-xs font-medium transition-all ${
                activeTab === tab.key
                  ? 'bg-gray-900 text-white border border-white/10 border-b-gray-900 -mb-px'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Panel content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'quiz'     && renderQuizPanel()}
        {activeTab === 'progress' && <WeakTopics onGenerateQuiz={handleGenerateQuiz} />}
        {activeTab === 'roadmap'  && <LearningRoadmap />}
        {activeTab === 'problem'  && <ProblemExplainer />}
      </div>
    </div>
  );
}
