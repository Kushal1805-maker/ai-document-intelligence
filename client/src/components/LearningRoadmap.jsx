import { useState, useEffect } from 'react';
import { getLearningRoadmap } from '../services/api';

const PRIORITY_CONFIG = {
  high:   { color: 'border-red-500/40 bg-red-500/5', badge: 'bg-red-500/20 border-red-500/40 text-red-300', dot: 'bg-red-500' },
  normal: { color: 'border-white/10 bg-white/5', badge: 'bg-blue-500/20 border-blue-500/40 text-blue-300', dot: 'bg-blue-500' },
};

export default function LearningRoadmap() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expandedWeek, setExpandedWeek] = useState(0);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getLearningRoadmap();
      setData(result);
      setExpandedWeek(0);
    } catch (err) {
      setError('Failed to generate roadmap. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const roadmap = data?.roadmap;

  return (
    <div className="h-full overflow-y-auto bg-gray-950 text-white">
      <div className="max-w-2xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            🗺️ Learning Roadmap
          </h2>
          <p className="text-sm text-gray-400 mt-1">AI-generated, personalised based on your quiz performance</p>
        </div>

        {!roadmap && !loading && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🗺️</div>
            <h3 className="text-xl font-semibold text-white mb-2">No roadmap yet</h3>
            <p className="text-gray-400 text-sm mb-6">
              Generate a personalised week-by-week learning plan.<br />
              Takes your quiz performance into account automatically.
            </p>
            <button
              onClick={generate}
              className="px-8 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-semibold transition-all shadow-lg shadow-violet-500/30"
            >
              ✨ Generate My Roadmap
            </button>
          </div>
        )}

        {loading && (
          <div className="text-center py-16">
            <div className="w-10 h-10 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-400 text-sm">Crafting your personalised roadmap...</p>
          </div>
        )}

        {error && (
          <div className="text-center py-8">
            <p className="text-red-400 text-sm mb-4">⚠️ {error}</p>
            <button onClick={generate} className="text-violet-400 hover:text-violet-300 text-sm underline">Try Again</button>
          </div>
        )}

        {roadmap && (
          <>
            {/* Roadmap header */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-violet-500/20 to-blue-500/10 border border-violet-500/30 mb-6">
              <h3 className="text-lg font-bold text-white mb-1">{roadmap.title}</h3>
              <p className="text-sm text-gray-300">{roadmap.description}</p>
            </div>

            {/* Timeline */}
            <div className="relative">
              {/* Vertical line */}
              <div className="absolute left-6 top-0 bottom-0 w-px bg-white/10" />

              <div className="space-y-4">
                {(roadmap.weeks || []).map((week, idx) => {
                  const cfg = PRIORITY_CONFIG[week.priority] || PRIORITY_CONFIG.normal;
                  const isExpanded = expandedWeek === idx;

                  return (
                    <div key={idx} className="relative pl-16">
                      {/* Week dot */}
                      <div className={`absolute left-4 top-5 w-4 h-4 rounded-full ${cfg.dot} border-2 border-gray-950 shadow-lg`} />

                      <div className={`rounded-xl border ${cfg.color} overflow-hidden`}>
                        {/* Week header */}
                        <button
                          className="w-full flex items-center justify-between p-4 text-left hover:bg-white/5 transition-all"
                          onClick={() => setExpandedWeek(isExpanded ? -1 : idx)}
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider w-12">Week {week.week}</span>
                            <span className="text-sm font-semibold text-white">{week.theme}</span>
                            {week.priority === 'high' && (
                              <span className={`text-xs px-2 py-0.5 rounded-full border ${cfg.badge}`}>Focus</span>
                            )}
                          </div>
                          <svg
                            className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                            fill="none" stroke="currentColor" viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>

                        {/* Week details */}
                        {isExpanded && (
                          <div className="px-4 pb-4 border-t border-white/10 pt-4 space-y-4">
                            {week.topics?.length > 0 && (
                              <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Topics</p>
                                <div className="flex flex-wrap gap-2">
                                  {week.topics.map((t, i) => (
                                    <span key={i} className="px-3 py-1 rounded-full bg-white/10 text-gray-300 text-xs">{t}</span>
                                  ))}
                                </div>
                              </div>
                            )}
                            {week.goals?.length > 0 && (
                              <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Goals</p>
                                <ul className="space-y-1">
                                  {week.goals.map((g, i) => <li key={i} className="text-xs text-gray-300 flex gap-2"><span className="text-emerald-400">✓</span>{g}</li>)}
                                </ul>
                              </div>
                            )}
                            {week.practiceProblems?.length > 0 && (
                              <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Practice Problems</p>
                                <ul className="space-y-1">
                                  {week.practiceProblems.map((p, i) => <li key={i} className="text-xs text-gray-300 flex gap-2"><span className="text-blue-400">→</span>{p}</li>)}
                                </ul>
                              </div>
                            )}
                            {week.resources?.length > 0 && (
                              <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Resources</p>
                                <ul className="space-y-1">
                                  {week.resources.map((r, i) => <li key={i} className="text-xs text-gray-300 flex gap-2"><span className="text-violet-400">📖</span>{r}</li>)}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tips */}
            {roadmap.tips?.length > 0 && (
              <div className="mt-8 p-5 rounded-xl bg-amber-500/5 border border-amber-500/20">
                <h4 className="text-sm font-semibold text-amber-300 mb-3">💡 Study Tips</h4>
                <ul className="space-y-2">
                  {roadmap.tips.map((tip, i) => (
                    <li key={i} className="text-xs text-gray-300 flex gap-2"><span className="text-amber-400 flex-shrink-0">•</span>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Regenerate */}
            <div className="mt-6 text-center">
              <button
                onClick={generate}
                className="text-sm text-gray-500 hover:text-gray-300 underline transition-colors"
              >
                Regenerate Roadmap
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
