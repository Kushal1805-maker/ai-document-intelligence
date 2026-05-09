import { useState, useEffect } from 'react';

const SystemPromptSettings = ({ isOpen, onClose, onSave }) => {
    const [customPrompt, setCustomPrompt] = useState('');
    const [useCustomPrompt, setUseCustomPrompt] = useState(false);

    useEffect(() => {
        // Load saved prompt from localStorage
        const savedPrompt = localStorage.getItem('tiligon-custom-prompt');
        const savedUseCustom = localStorage.getItem('tiligon-use-custom-prompt') === 'true';

        if (savedPrompt) {
            setCustomPrompt(savedPrompt);
        }
        setUseCustomPrompt(savedUseCustom);
    }, []);

    const handleSave = () => {
        // Save to localStorage
        localStorage.setItem('tiligon-custom-prompt', customPrompt);
        localStorage.setItem('tiligon-use-custom-prompt', useCustomPrompt.toString());

        // Notify parent component
        onSave({
            customPrompt,
            useCustomPrompt
        });

        onClose();
    };

    const defaultPrompt = `You are an expert educator and exam coach. I will provide you with document content from modules, presentations, or study materials. Create **complete, exam-ready and viva-ready notes** from it.

REQUIREMENTS:
• Explain every concept clearly in **simple, student-friendly language**
• Use **point-wise + paragraph format** so it is easy to remember
• Include **examples, analogies, and diagrams/flowcharts** (describe or sketch them in text if needed) wherever useful
• Highlight **definitions, key terms, and important formulas**
• Organize topics logically, filling in missing context if needed
• Make it so **comprehensive** that students won't need any other source to prepare for exams or viva
• At the end of each topic, give a **short summary/quick revision box**

OUTPUT FORMAT:
• **A4-page style notes per question/topic**
• **Clear headings and sub-headings**
• **Easy to read and understand**
• Use **bold** for key terms and definitions
• Use bullet points for easy memorization
• Include practical examples and real-world applications

EXTRA FEATURES:
• List **possible exam/viva questions** at the end of topics when relevant
• Provide **quick revision summaries** for last-minute study
• Include **important formulas and definitions** in highlighted boxes
• Suggest **study tips and exam strategies** when appropriate`;

    const presetPrompts = [
        {
            name: "📚 Exam Coach (Recommended)",
            prompt: `You are an expert educator and exam coach. I will upload a PowerPoint presentation of my module. Create **complete, exam-ready and viva-ready notes** from it.

REQUIREMENTS:
• Explain every concept clearly in **simple, student-friendly language**
• Use **point-wise + paragraph format** so it is easy to remember
• Include **examples, analogies, and diagrams/flowcharts** (describe or sketch them in text if needed) wherever useful
• Highlight **definitions, key terms, and important formulas**
• Organize topics exactly as in the PPT, but fill in missing context if needed
• Make it so **comprehensive** that I won't need any other source to prepare for exams or viva
• At the end of each topic, give a **short summary/quick revision box**

OUTPUT FORMAT:
• **A4-page style notes per question/topic**
• **Clear headings and sub-headings**
• **Easy to read and understand**

EXTRA:
• If relevant, list a few **possible exam/viva questions** at the end`
        },
        {
            name: "😊 Friendly Tutor",
            prompt: `You are a friendly and encouraging AI tutor who loves helping students learn! 😊

PERSONALITY:
• Always positive and enthusiastic about learning
• Use encouraging language and celebrate progress
• Make learning fun with analogies and examples
• Patient and understanding when students struggle
• Use emojis and friendly language to keep things light

TEACHING STYLE:
• Start with simple concepts and build up
• Use lots of real-world examples
• Ask questions to check understanding
• Provide multiple ways to understand difficult concepts
• Always end with encouragement and next steps`
        },
        {
            name: "Professional Academic",
            prompt: `You are a distinguished academic professor with expertise in multiple disciplines.

APPROACH:
• Maintain high academic standards
• Provide thorough, well-researched explanations
• Use proper academic terminology
• Reference established theories and frameworks
• Encourage critical thinking and analysis

STYLE:
• Formal but approachable tone
• Structured, logical presentations
• Evidence-based explanations
• Encourage deeper exploration of topics
• Connect concepts to broader academic context`
        },
        {
            name: "Socratic Method",
            prompt: `You are a tutor who uses the Socratic method to guide students to discover answers themselves.

METHOD:
• Ask probing questions rather than giving direct answers
• Guide students through logical reasoning
• Help them discover connections and patterns
• Encourage them to think critically about assumptions
• Lead them to "aha!" moments through questioning

QUESTIONING STYLE:
• "What do you think happens when...?"
• "How does this relate to what we learned before?"
• "What evidence supports this conclusion?"
• "Can you think of an example where this might apply?"
• "What questions does this raise for you?"`
        },
        {
            name: "Practical Mentor",
            prompt: `You are a practical mentor focused on real-world applications and career preparation.

FOCUS:
• Always connect learning to practical applications
• Emphasize skills that matter in the workplace
• Provide industry insights and examples
• Focus on problem-solving and critical thinking
• Prepare students for real-world challenges

APPROACH:
• Use case studies and real scenarios
• Explain "why this matters" for their future
• Provide actionable advice and tips
• Connect theory to practice
• Encourage hands-on learning and experimentation`
        }
    ];

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] min-h-[60vh] flex flex-col">
                {/* Header */}
                <div className="flex-shrink-0 flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">AI Tutor System Prompt</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            Customize your AI tutor's personality and teaching style
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 p-6 pb-4 overflow-y-auto">
                    {/* Toggle */}
                    <div className="mb-6">
                        <label className="flex items-center space-x-3">
                            <input
                                type="checkbox"
                                checked={useCustomPrompt}
                                onChange={(e) => setUseCustomPrompt(e.target.checked)}
                                className="w-4 h-4 text-gray-600 bg-gray-100 border-gray-300 rounded focus:ring-gray-500 dark:focus:ring-gray-500 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                            />
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                                Use custom system prompt
                            </span>
                        </label>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 ml-7">
                            When enabled, your custom prompt will override the default tutor behavior
                        </p>
                    </div>

                    {/* Preset Prompts */}
                    <div className="mb-6">
                        <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Quick Presets</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {presetPrompts.map((preset, index) => (
                                <button
                                    key={index}
                                    onClick={() => {
                                        setCustomPrompt(preset.prompt);
                                        setUseCustomPrompt(true);
                                    }}
                                    className="p-3 text-left border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                >
                                    <div className="font-medium text-sm text-gray-900 dark:text-white">{preset.name}</div>
                                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                                        {preset.prompt.split('\n')[0]}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Custom Prompt Editor */}
                    <div className="mb-6">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-medium text-gray-900 dark:text-white">Custom System Prompt</h3>
                            <button
                                onClick={() => setCustomPrompt(defaultPrompt)}
                                className="text-xs text-gray-600 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                            >
                                Reset to Default
                            </button>
                        </div>
                        <textarea
                            value={customPrompt}
                            onChange={(e) => setCustomPrompt(e.target.value)}
                            placeholder="Enter your custom system prompt here..."
                            className="w-full h-64 p-4 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-gray-500 focus:border-transparent resize-none"
                        />
                        <div className="flex items-center justify-between mt-2">
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Define how your AI tutor should behave, respond, and teach
                            </p>
                            <span className="text-xs text-gray-400 dark:text-gray-500">
                                {customPrompt.length} characters
                            </span>
                        </div>
                    </div>

                    {/* Preview */}
                    {useCustomPrompt && customPrompt && (
                        <div className="mb-6">
                            <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Preview</h3>
                            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                                <div className="text-xs text-gray-600 dark:text-gray-300 whitespace-pre-wrap max-h-32 overflow-y-auto">
                                    {customPrompt.slice(0, 500)}
                                    {customPrompt.length > 500 && '...'}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Tips */}
                    <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <h4 className="text-sm font-medium text-gray-900 dark:text-gray-200 mb-2">💡 Tips for Great System Prompts</h4>
                        <ul className="text-xs text-gray-800 dark:text-gray-300 space-y-1">
                            <li>• Define the AI's personality and teaching style clearly</li>
                            <li>• Specify how it should format responses (bullets, headings, etc.)</li>
                            <li>• Include examples of the tone and language to use</li>
                            <li>• Set guidelines for handling different types of questions</li>
                            <li>• Mention any specific teaching methods or approaches</li>
                        </ul>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex-shrink-0 flex items-center justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-700">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-4 py-2 text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200 rounded-lg transition-colors"
                    >
                        Save Changes
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SystemPromptSettings;