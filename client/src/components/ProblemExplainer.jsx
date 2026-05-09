import { useState } from 'react';
import { explainCodingProblem } from '../services/api';

const EXAMPLE_PROBLEM = `Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

Example:
Input: nums = [2,7,11,15], target = 9
Output: [0,1]`;

export default function ProblemExplainer() {
  const [problemText, setProblemText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('approach');

  const handleExplain = async () => {
    if (!problemText.trim() || problemText.trim().length < 10) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await explainCodingProblem(problemText);
      setResult(data.explanation);
      setActiveTab('approach');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to explain problem. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { key: 'approach', label: '🔍 Approach' },
    { key: 'solution', label: '💻 Solution' },
    { key: 'edges', label: '⚠️ Edge Cases' },
  ];

  return (
    <div className="h-full flex flex-col bg-gray-950 text-white">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b border-white/10">
        <h2 className="text-lg font-bold text-white">💻 Problem Explainer</h2>
        <p className="text-xs text-gray-400 mt-0.5">Paste any coding problem — get explanation, approach & solution</p>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Input Area */}
        <div className="px-6 py-5">
          <div className="relative">
            <textarea
              value={problemText}
              onChange={e => setProblemText(e.target.value)}
              placeholder={EXAMPLE_PROBLEM}
              rows={8}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/30 resize-none transition-all font-mono"
            />
            {!problemText && (
              <button
                onClick={() => setProblemText(EXAMPLE_PROBLEM)}
                className="absolute bottom-3 right-3 text-xs text-gray-600 hover:text-gray-400 underline"
              >
                Load example
              </button>
            )}
          </div>
          <button
            onClick={handleExplain}
            disabled={loading || problemText.trim().length < 10}
            className="mt-3 w-full py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-all shadow-lg shadow-violet-500/20"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Analysing problem...
              </span>
            ) : '🔍 Explain This Problem'}
          </button>
          {error && <p className="text-red-400 text-xs mt-2 text-center">{error}</p>}
        </div>

        {/* Result */}
        {result && (
          <div className="px-6 pb-8">
            {/* Summary */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-violet-500/15 to-blue-500/5 border border-violet-500/25 mb-5">
              <p className="text-xs text-violet-300 uppercase tracking-wider font-medium mb-1">Problem Summary</p>
              <p className="text-sm text-gray-200 leading-relaxed">{result.problemSummary}</p>
            </div>

            {/* Key Insights */}
            {result.keyInsights?.length > 0 && (
              <div className="mb-5 p-4 rounded-xl bg-white/5 border border-white/10">
                <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-3">🔑 Key Insights</p>
                <ul className="space-y-2">
                  {result.keyInsights.map((insight, i) => (
                    <li key={i} className="flex gap-2 text-sm text-gray-300">
                      <span className="text-yellow-400 flex-shrink-0 mt-0.5">→</span>
                      {insight}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tabs */}
            <div className="flex gap-1 mb-4 bg-white/5 rounded-lg p-1">
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 py-2 rounded-md text-xs font-medium transition-all ${
                    activeTab === tab.key
                      ? 'bg-white/15 text-white shadow-sm'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            {activeTab === 'approach' && result.approach && (
              <div className="space-y-4">
                {/* Brute Force */}
                {result.approach.bruteForce && (
                  <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-amber-300">Brute Force</span>
                      <div className="flex gap-3 text-xs text-gray-500">
                        <span>Time: <span className="text-amber-400">{result.approach.bruteForce.timeComplexity}</span></span>
                        <span>Space: <span className="text-amber-400">{result.approach.bruteForce.spaceComplexity}</span></span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-300 leading-relaxed">{result.approach.bruteForce.description}</p>
                  </div>
                )}
                {/* Optimal */}
                {result.approach.optimal && (
                  <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-emerald-300">✨ Optimal</span>
                      <div className="flex gap-3 text-xs text-gray-500">
                        <span>Time: <span className="text-emerald-400">{result.approach.optimal.timeComplexity}</span></span>
                        <span>Space: <span className="text-emerald-400">{result.approach.optimal.spaceComplexity}</span></span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-300 leading-relaxed">{result.approach.optimal.description}</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'solution' && result.solution && (
              <div className="rounded-xl overflow-hidden border border-white/10">
                <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/10">
                  <span className="text-xs text-gray-400 font-medium">{result.solution.language || 'python'}</span>
                  <button
                    onClick={() => navigator.clipboard?.writeText(result.solution.code)}
                    className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
                  >
                    Copy
                  </button>
                </div>
                <pre className="p-4 text-xs text-gray-200 overflow-x-auto leading-relaxed font-mono bg-gray-900">
                  {result.solution.code}
                </pre>
              </div>
            )}

            {activeTab === 'edges' && (
              <div className="space-y-3">
                {result.edgeCases?.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Edge Cases to Handle</p>
                    <ul className="space-y-2">
                      {result.edgeCases.map((e, i) => (
                        <li key={i} className="flex gap-2 text-sm text-gray-300 p-3 rounded-lg bg-white/5 border border-white/10">
                          <span className="text-amber-400 flex-shrink-0">⚠️</span>{e}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {result.similarProblems?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Similar Problems to Practice</p>
                    <ul className="space-y-2">
                      {result.similarProblems.map((p, i) => (
                        <li key={i} className="text-sm text-blue-400 flex gap-2">
                          <span className="text-gray-600">→</span>{p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
