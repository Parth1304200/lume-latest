import React, { useState } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import { Sparkles } from 'lucide-react';
import '../components/layout/Layout.css';
import './SyllabusAI.css';

const SyllabusAI = () => {
    const [syllabusText, setSyllabusText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [studyPlan, setStudyPlan] = useState('');
    const [error, setError] = useState('');

    const handleGenerate = async () => {
        if (!syllabusText.trim()) return;

        setIsLoading(true);
        setError('');
        setStudyPlan('');

        try {
            // Firebase Function URL (Update region if different)
            const functionUrl = 'https://generateSyllabus-u7yew3gpaa-uc.a.run.app';
            // NOTE: In production, use the actual deployed URL from Firebase console.
            // Placeholder for user's actual function URL:
            const actualFunctionUrl = 'https://us-central1-lumeee-7b0b1.cloudfunctions.net/generateSyllabus';

            const response = await fetch(actualFunctionUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ syllabusText }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to generate study plan.');
            }

            const data = await response.json();
            setStudyPlan(data.studyPlan);
        } catch (err) {
            console.error('Error generating study plan:', err);
            setError(err.message || 'Something went wrong. Please check your connection and try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleGenerate();
        }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="main-content">
                <Topbar />

                <div className="syllabus-container">
                    <div className="syllabus-header">
                        <h1 className="syllabus-title">Syllabus AI</h1>
                        <p className="syllabus-subtitle">Paste your syllabus and get AI-powered study guidance</p>
                    </div>

                    <div className="syllabus-card">
                        <h3 className="card-title">Paste Your Syllabus</h3>
                        <textarea
                            className="syllabus-input"
                            placeholder="Paste your course syllabus here... Include topics, modules, assignments, and any important dates."
                            value={syllabusText}
                            onChange={(e) => setSyllabusText(e.target.value)}
                            onKeyDown={handleKeyDown}
                            disabled={isLoading}
                        />

                        {error && (
                            <div className="error-message" style={{ color: '#ef4444', marginBottom: '16px', fontSize: '14px' }}>
                                {error}
                            </div>
                        )}

                        <button
                            className={`generate-btn ${isLoading ? 'loading' : ''}`}
                            onClick={handleGenerate}
                            disabled={isLoading || !syllabusText.trim()}
                        >
                            <Sparkles />
                            {isLoading ? 'Generating Plan...' : 'Generate Study Plan'}
                        </button>
                    </div>

                    {studyPlan && (
                        <div className="study-plan-output">
                            <h3 className="output-title">Your Custom Study Plan</h3>
                            <div className="plan-content">
                                {studyPlan}
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default SyllabusAI;
