import { useState } from 'react';

const OPTION_COLORS = {
  A: 'from-violet-500/20 to-violet-600/10 border-violet-400/40 hover:border-violet-400',
  B: 'from-blue-500/20 to-blue-600/10 border-blue-400/40 hover:border-blue-400',
  C: 'from-emerald-500/20 to-emerald-600/10 border-emerald-400/40 hover:border-emerald-400',
  D: 'from-amber-500/20 to-amber-600/10 border-amber-400/40 hover:border-amber-400',
};

const OPTION_SELECTED = {
  A: 'from-violet-500/40 to-violet-600/30 border-violet-400 ring-2 ring-violet-400/50',
  B: 'from-blue-500/40 to-blue-600/30 border-blue-400 ring-2 ring-blue-400/50',
  C: 'from-emerald-500/40 to-emerald-600/30 border-emerald-400 ring-2 ring-emerald-400/50',
  D: 'from-amber-500/40 to-amber-600/30 border-amber-400 ring-2 ring-amber-400/50',
};

export default function QuizPlayer({ questions, topic, onComplete }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { index: selectedOption }
  const [submitted, setSubmitted] = useState(false);

  const question = questions[currentIndex];
  const totalQ = questions.length;
  const progress = ((currentIndex + 1) / totalQ) * 100;
  const selectedAnswer = answers[currentIndex];

  const getOptionKey = (opt) => opt?.charAt(0); // 'A', 'B', 'C', 'D'

  const handleSelect = (option) => {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [currentIndex]: option }));
  };

  const handleNext = () => {
    if (currentIndex < totalQ - 1) {
      setCurrentIndex(i => i + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(i => i - 1);
  };

  const handleSubmit = () => {
    setSubmitted(true);
    // Build results array
    const results = questions.map((q, idx) => ({
      question: q.question,
      options: q.options,
      correctAnswer: q.correctAnswer,
      userAnswer: answers[idx] || null,
      isCorrect: (answers[idx] || null) === q.correctAnswer,
      explanation: q.explanation || ''
    }));
    onComplete(results);
  };

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="h-full flex flex-col bg-gray-950 text-white">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b border-white/10">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-semibold text-white">🧠 Quiz: {topic}</h2>
            <p className="text-xs text-gray-400 mt-0.5">Question {currentIndex + 1} of {totalQ}</p>
          </div>
          <div className="text-right">
            <span className="text-xs text-gray-400">{answeredCount}/{totalQ} answered</span>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-violet-500 to-blue-500 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Question */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/30 text-violet-300 text-xs font-medium mb-4">
              Question {currentIndex + 1}
            </div>
            <p className="text-xl font-medium text-white leading-relaxed">{question.question}</p>
          </div>

          {/* Options */}
          <div className="space-y-3">
            {question.options.map((option, idx) => {
              const key = getOptionKey(option);
              const isSelected = selectedAnswer === option;
              const colorClass = isSelected
                ? OPTION_SELECTED[key] || 'from-violet-500/40 to-violet-600/30 border-violet-400 ring-2 ring-violet-400/50'
                : OPTION_COLORS[key] || 'from-gray-500/20 to-gray-600/10 border-gray-400/40 hover:border-gray-400';

              return (
                <button
                  key={idx}
                  onClick={() => handleSelect(option)}
                  className={`w-full text-left px-5 py-4 rounded-xl border bg-gradient-to-r ${colorClass} transition-all duration-200 group`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold border ${
                      isSelected ? 'bg-white/20 border-white/40 text-white' : 'bg-white/5 border-white/20 text-gray-400 group-hover:text-white'
                    }`}>
                      {key}
                    </span>
                    <span className={`text-sm leading-relaxed ${isSelected ? 'text-white font-medium' : 'text-gray-300 group-hover:text-white'}`}>
                      {option.slice(3)} {/* Strip 'A) ' prefix for display */}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Question navigator dots */}
          <div className="flex flex-wrap gap-2 mt-8">
            {questions.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`w-7 h-7 rounded-full text-xs font-medium transition-all ${
                  idx === currentIndex
                    ? 'bg-violet-500 text-white scale-110'
                    : answers[idx]
                    ? 'bg-green-500/50 text-green-300 border border-green-400/50'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer navigation */}
      <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between gap-4">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-white/10 text-gray-300 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        >
          ← Previous
        </button>

        <span className="text-xs text-gray-500">{answeredCount} of {totalQ} answered</span>

        {currentIndex < totalQ - 1 ? (
          <button
            onClick={handleNext}
            className="px-5 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white transition-all shadow-lg shadow-violet-500/30"
          >
            Next →
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            className="px-5 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white transition-all shadow-lg shadow-emerald-500/30"
          >
            Submit Quiz ✓
          </button>
        )}
      </div>
    </div>
  );
}
