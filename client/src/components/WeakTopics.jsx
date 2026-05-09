import { useState, useEffect } from 'react';
import { getWeakTopics } from '../services/api';

const STATUS_CONFIG = {
  weak:    { color: 'bg-red-500', text: 'text-red-400', badge: 'bg-red-500/20 border-red-500/30 text-red-300', label: 'Weak' },
  average: { color: 'bg-amber-500', text: 'text-amber-400', badge: 'bg-amber-500/20 border-amber-500/30 text-amber-300', label: 'Average' },
  strong:  { color: 'bg-emerald-500', text: 'text-emerald-400', badge: 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300', label: 'Strong' },
  unknown: { color: 'bg-gray-500', text: 'text-gray-400', badge: 'bg-gray-500/20 border-gray-500/30 text-gray-300', label: '—' },
};

export default function WeakTopics({ onGenerateQuiz }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getWeakTopics();
      setData(result);
    } catch (err) {
      setError('Failed to load progress data.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-950 text-gray-400">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm">Analysing your progress...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-950">
        <div className="text-center text-red-400">
          <p className="text-lg mb-2">⚠️ {error}</p>
          <button onClick={loadData} className="text-sm text-gray-400 hover:text-white underline">Retry</button>
        </div>
      </div>
    );
  }

  const { weakTopics = [], strongTopics = [], allTopics = [], totalQuizzes = 0, message } = data || {};

  if (totalQuizzes === 0) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-950 text-center px-6">
        <div>
          <div className="text-5xl mb-4">📊</div>
          <h3 className="text-xl font-semibold text-white mb-2">No quiz data yet</h3>
          <p className="text-gray-400 text-sm mb-6">{message || 'Take some quizzes to see your performance analytics!'}</p>
          <button
            onClick={() => onGenerateQuiz && onGenerateQuiz()}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white text-sm font-semibold transition-all shadow-lg shadow-violet-500/30"
          >
            🧠 Take Your First Quiz
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-gray-950 text-white">
      <div className="max-w-2xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-white">📊 Your Progress</h2>
            <p className="text-xs text-gray-400 mt-1">{totalQuizzes} quiz{totalQuizzes !== 1 ? 'zes' : ''} completed</p>
          </div>
          <button
            onClick={loadData}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/15 text-gray-400 hover:text-white transition-all"
            title="Refresh"
          >
            🔄
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Total Quizzes', value: totalQuizzes, emoji: '🎯', color: 'from-violet-500/20 to-violet-600/10 border-violet-400/20' },
            { label: 'Weak Topics', value: weakTopics.length, emoji: '⚡', color: 'from-red-500/20 to-red-600/10 border-red-400/20' },
            { label: 'Strong Topics', value: strongTopics.length, emoji: '💪', color: 'from-emerald-500/20 to-emerald-600/10 border-emerald-400/20' },
          ].map(card => (
            <div key={card.label} className={`p-4 rounded-xl bg-gradient-to-br border ${card.color} text-center`}>
              <div className="text-2xl mb-1">{card.emoji}</div>
              <div className="text-2xl font-bold text-white">{card.value}</div>
              <div className="text-xs text-gray-400">{card.label}</div>
            </div>
          ))}
        </div>

        {/* All topics with accuracy bars */}
        {allTopics.length > 0 && (
          <div className="mb-8">
            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">Topic Accuracy</h3>
            <div className="space-y-3">
              {allTopics.map(t => {
                const cfg = STATUS_CONFIG[t.status] || STATUS_CONFIG.unknown;
                return (
                  <div key={t.topic} className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white">{t.topic}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${cfg.badge}`}>{cfg.label}</span>
                      </div>
                      <span className={`text-sm font-bold ${cfg.text}`}>{t.accuracy}%</span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${cfg.color} rounded-full transition-all duration-700`}
                        style={{ width: `${t.accuracy}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-gray-500 mt-1.5">
                      <span>{t.attempts} attempt{t.attempts !== 1 ? 's' : ''}</span>
                      <span>Recent: {t.recentScore}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Weak topics recommendations */}
        {weakTopics.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">💡 Recommendations</h3>
            <div className="space-y-3">
              {weakTopics.map(t => (
                <div key={t.topic} className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-white">{t.topic}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Only {t.accuracy}% accuracy — needs more practice</p>
                  </div>
                  <button
                    onClick={() => onGenerateQuiz && onGenerateQuiz(t.topic)}
                    className="flex-shrink-0 px-4 py-2 rounded-lg text-xs font-semibold bg-red-500/20 border border-red-500/30 text-red-300 hover:bg-red-500/30 transition-all"
                  >
                    Practice →
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
