export default function QuizResults({ results, topic, onRetake, onViewProgress }) {
  const correct = results.filter(r => r.isCorrect).length;
  const total = results.length;
  const score = Math.round((correct / total) * 100);

  const grade =
    score >= 90 ? { label: 'Excellent!', emoji: '🏆', color: 'text-yellow-400' } :
    score >= 70 ? { label: 'Good Job!', emoji: '🎉', color: 'text-green-400' } :
    score >= 50 ? { label: 'Keep Going!', emoji: '💪', color: 'text-blue-400' } :
    { label: 'Needs Work', emoji: '📚', color: 'text-red-400' };

  return (
    <div className="h-full overflow-y-auto bg-gray-950 text-white">
      <div className="max-w-2xl mx-auto px-6 py-8">
        {/* Score Card */}
        <div className="text-center mb-8 p-8 rounded-2xl bg-gradient-to-br from-gray-800/80 to-gray-900/80 border border-white/10">
          <div className="text-6xl mb-3">{grade.emoji}</div>
          <h2 className={`text-3xl font-bold mb-1 ${grade.color}`}>{grade.label}</h2>
          <p className="text-gray-400 text-sm mb-6">Quiz: {topic}</p>
          <div className="flex items-center justify-center gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-white">{score}<span className="text-2xl text-gray-400">%</span></div>
              <div className="text-xs text-gray-500 mt-1">Score</div>
            </div>
            <div className="w-px h-12 bg-white/10" />
            <div className="text-center">
              <div className="text-4xl font-bold text-emerald-400">{correct}</div>
              <div className="text-xs text-gray-500 mt-1">Correct</div>
            </div>
            <div className="w-px h-12 bg-white/10" />
            <div className="text-center">
              <div className="text-4xl font-bold text-red-400">{total - correct}</div>
              <div className="text-xs text-gray-500 mt-1">Wrong</div>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 mb-8">
          <button
            onClick={onRetake}
            className="flex-1 py-3 rounded-xl text-sm font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-all"
          >
            🔄 Retake Quiz
          </button>
          <button
            onClick={onViewProgress}
            className="flex-1 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white transition-all shadow-lg shadow-violet-500/20"
          >
            📊 View Progress
          </button>
        </div>

        {/* Per-question breakdown */}
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">Question Review</h3>
        <div className="space-y-4">
          {results.map((r, idx) => (
            <div
              key={idx}
              className={`p-5 rounded-xl border ${r.isCorrect ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5'}`}
            >
              <div className="flex items-start gap-3 mb-3">
                <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  r.isCorrect ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
                }`}>
                  {r.isCorrect ? '✓' : '✗'}
                </span>
                <p className="text-sm text-white font-medium leading-relaxed">{r.question}</p>
              </div>

              <div className="ml-9 space-y-1.5 text-xs">
                {r.userAnswer && !r.isCorrect && (
                  <p className="text-red-400">
                    <span className="font-medium">Your answer:</span> {r.userAnswer}
                  </p>
                )}
                <p className="text-emerald-400">
                  <span className="font-medium">Correct:</span> {r.correctAnswer}
                </p>
                {r.explanation && (
                  <p className="text-gray-400 mt-2 leading-relaxed">{r.explanation}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
