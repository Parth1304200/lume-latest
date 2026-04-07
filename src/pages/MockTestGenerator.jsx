import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import Button from '../components/ui/Button';
import { Play, ClipboardList, Timer, ChevronRight, ChevronLeft, CheckCircle, AlertCircle, Loader2, BarChart2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLocation } from 'react-router-dom';
import { db } from '../firebase';
import { collection, addDoc, doc, updateDoc, increment, serverTimestamp } from 'firebase/firestore';
import ReactMarkdown from 'react-markdown';
import { checkLimit } from '../services/subscriptionService';
import UpgradeModal from '../components/ui/UpgradeModal';
import './MockTestGenerator.css';

const MockTestGenerator = () => {
    const { currentUser, userProfile } = useAuth();
    const location = useLocation();
    const [step, setStep] = useState('setup'); // setup, testing, results
    const [topic, setTopic] = useState(location.state?.predefinedTopic || '');
    const [difficulty, setDifficulty] = useState('medium');
    const [isLoading, setIsLoading] = useState(false);
    const [testData, setTestData] = useState(null);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [userAnswers, setUserAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(0);
    const [testResults, setTestResults] = useState(null);
    const [aiFeedback, setAiFeedback] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

    const timerRef = useRef(null);

    const hasAutoStarted = useRef(false);

    useEffect(() => {
        if (location.state?.autoStart && location.state?.predefinedTopic && !hasAutoStarted.current) {
            hasAutoStarted.current = true;
            startTest(location.state.predefinedTopic, location.state.predefinedText);
        }
    }, [location.state]);

    const startTest = async (overrideTopic = null, overrideText = null) => {
        const testTopic = typeof overrideTopic === 'string' ? overrideTopic : topic;
        if (!testTopic.trim()) return;

        // Check subscription limit
        if (!checkLimit(userProfile, 'mockTests', userProfile?.mockTestCount || 0)) {
            setIsUpgradeModalOpen(true);
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch('http://127.0.0.1:8000/generate-test', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    topic: testTopic, 
                    difficulty,
                    noteContent: typeof overrideText === 'string' ? overrideText.substring(0, 5000) : ''
                })
            });
            const data = await response.json();
            setTestData(data);
            setStep('testing');
            setTimeLeft(data.questions.length * 120); // 2 mins per question
            setCurrentQuestionIndex(0);
            setUserAnswers({});
        } catch (error) {
            console.error("Failed to generate test:", error);
            alert("Error generating test. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (step === 'testing' && timeLeft > 0) {
            timerRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current);
                        submitTest();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timerRef.current);
    }, [step, timeLeft]);

    const handleAnswer = (answer) => {
        setUserAnswers(prev => ({
            ...prev,
            [testData.questions[currentQuestionIndex].id]: answer
        }));
    };

    const submitTest = async () => {
        clearInterval(timerRef.current);
        setStep('results');
        calculateResults();
    };

    const calculateResults = async () => {
        let score = 0;
        const total = testData.questions.length;
        
        testData.questions.forEach(q => {
            if (q.type === 'mcq') {
                if (userAnswers[q.id] === q.correctAnswer) {
                    score++;
                }
            } else {
                // Short answers are harder to auto-grade perfectly without AI, 
                // but we'll mark as 'answered' for now and let AI analyze.
                if (userAnswers[q.id]) score += 0.5; // Simplified
            }
        });

        const percentage = (score / total) * 100;
        setTestResults({ score, total, percentage });
        
        setIsAnalyzing(true);
        try {
            const response = await fetch('http://127.0.0.1:8000/analyze-results', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    score,
                    total,
                    questions: testData.questions,
                    answers: Object.values(userAnswers)
                })
            });
            const data = await response.json();
            setAiFeedback(data.feedback);

            // Save to Firestore
            await addDoc(collection(db, 'mockTests'), {
                userId: currentUser.uid,
                topic: topic,
                score,
                total,
                percentage,
                date: serverTimestamp(),
                feedback: data.feedback
            });

            // Increment count
            await updateDoc(doc(db, 'users', currentUser.uid), {
                mockTestCount: increment(1)
            });

        } catch (error) {
            console.error("Feedback analysis failed:", error);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="main-content">
                <Topbar />
                <div className="mock-test-container">
                    {step === 'setup' && (
                        <div className="setup-card animate-fade-in">
                            <div className="setup-header">
                                <ClipboardList size={32} className="text-secondary" />
                                <h1>Mock Test Generator</h1>
                                <p>Generate custom AI tests based on any topic or your notes.</p>
                            </div>

                            <div className="setup-form">
                                <div className="form-group">
                                    <label>Topic / Subject</label>
                                    <input 
                                        type="text" 
                                        placeholder="e.g. Quantum Physics, Indian History..." 
                                        value={topic}
                                        onChange={(e) => setTopic(e.target.value)}
                                        className="setup-input"
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Difficulty</label>
                                    <div className="difficulty-selector">
                                        {['easy', 'medium', 'hard'].map(d => (
                                            <button 
                                                key={d}
                                                className={`diff-btn ${difficulty === d ? 'active' : ''}`}
                                                onClick={() => setDifficulty(d)}
                                            >
                                                {d.charAt(0).toUpperCase() + d.slice(1)}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <Button 
                                    className="start-test-btn" 
                                    onClick={startTest}
                                    disabled={isLoading || !topic.trim()}
                                >
                                    {isLoading ? <><Loader2 className="animate-spin" /> Generating...</> : <><Play size={18} /> Generate Test</>}
                                </Button>
                            </div>
                        </div>
                    )}

                    {step === 'testing' && testData && (
                        <div className="testing-interface">
                            <div className="test-top">
                                <div className="test-info">
                                    <h2>{testData.title}</h2>
                                    <span>Question {currentQuestionIndex + 1} of {testData.questions.length}</span>
                                </div>
                                <div className={`test-timer ${timeLeft < 60 ? 'timer-low' : ''}`}>
                                    <Timer size={20} />
                                    <span>{formatTime(timeLeft)}</span>
                                </div>
                            </div>

                            <div className="question-card animate-slide-up">
                                <p className="question-text">{testData.questions[currentQuestionIndex].question}</p>
                                
                                {testData.questions[currentQuestionIndex].type === 'mcq' ? (
                                    <div className="options-grid">
                                        {testData.questions[currentQuestionIndex].options.map((opt, idx) => (
                                            <button 
                                                key={idx}
                                                className={`option-btn ${userAnswers[testData.questions[currentQuestionIndex].id] === opt ? 'selected' : ''}`}
                                                onClick={() => handleAnswer(opt)}
                                            >
                                                <span className="option-letter">{String.fromCharCode(65 + idx)}</span>
                                                <span className="option-content">{opt}</span>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <textarea 
                                        className="short-answer-input"
                                        placeholder="Type your answer here..."
                                        value={userAnswers[testData.questions[currentQuestionIndex].id] || ''}
                                        onChange={(e) => handleAnswer(e.target.value)}
                                    />
                                )}
                            </div>

                            <div className="test-navigation">
                                <Button 
                                    variant="secondary"
                                    onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                                    disabled={currentQuestionIndex === 0}
                                >
                                    <ChevronLeft size={18} /> Previous
                                </Button>

                                {currentQuestionIndex === testData.questions.length - 1 ? (
                                    <Button className="submit-btn" onClick={submitTest}>
                                        Submit Test <CheckCircle size={18} />
                                    </Button>
                                ) : (
                                    <Button onClick={() => setCurrentQuestionIndex(prev => prev + 1)}>
                                        Next <ChevronRight size={18} />
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}

                    {step === 'results' && testResults && (
                        <div className="results-container animate-fade-in">
                            <div className="results-header">
                                <div className="score-circle">
                                    <span className="score-val">{testResults.score}</span>
                                    <span className="total-val">/ {testResults.total}</span>
                                </div>
                                <h1>Test Completed!</h1>
                                <p>You scored {testResults.percentage.toFixed(1)}%</p>
                            </div>

                            <div className="analysis-section">
                                <div className="analysis-header">
                                    <BarChart2 size={24} className="text-secondary" />
                                    <h2>AI Performance Insights</h2>
                                </div>
                                
                                {isAnalyzing ? (
                                    <div className="analyzing-state">
                                        <Loader2 className="animate-spin" size={32} />
                                        <p>Analyzing your answers and generating personalized feedback...</p>
                                    </div>
                                ) : (
                                    <div className="feedback-content">
                                        <ReactMarkdown>{aiFeedback}</ReactMarkdown>
                                    </div>
                                )}
                            </div>

                            <div className="results-actions">
                                <Button variant="secondary" onClick={() => setStep('setup')}>
                                    Take New Test
                                </Button>
                                <Button onClick={() => window.location.href='/dashboard'}>
                                    Back to Home
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <UpgradeModal 
                isOpen={isUpgradeModalOpen} 
                onClose={() => setIsUpgradeModalOpen(false)} 
            />
        </div>
    );
};

export default MockTestGenerator;
