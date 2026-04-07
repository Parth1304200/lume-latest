import React, { useState, useEffect } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import { BarChart3, TrendingUp, Target, AlertTriangle, Loader2, Crown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import UpgradeModal from '../components/ui/UpgradeModal';
import './Analytics.css';

const Analytics = () => {
    const { currentUser, userProfile } = useAuth();
    const [testHistory, setTestHistory] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

    const isPro = userProfile?.subscriptionType === 'pro';

    useEffect(() => {
        if (!isPro) {
            setIsLoading(false);
            return;
        }

        const fetchAnalytics = async () => {
            try {
                const q = query(
                    collection(db, 'mockTests'),
                    where('userId', '==', currentUser.uid),
                    orderBy('date', 'desc'),
                    limit(10)
                );
                const querySnapshot = await getDocs(q);
                const docs = querySnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    dateLabel: doc.data().date?.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                })).reverse();
                setTestHistory(docs);
            } catch (error) {
                console.error("Error fetching analytics:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchAnalytics();
    }, [currentUser, isPro]);

    if (!isPro) {
        return (
            <div className="dashboard-layout">
                <Sidebar />
                <main className="main-content">
                    <Topbar />
                    <div className="analytics-locked-container">
                        <div className="locked-card animate-fade-in">
                            <div className="crown-icon-container">
                                <Crown size={48} className="text-yellow" />
                            </div>
                            <h1>Analytics is a Pro Feature</h1>
                            <p>Upgrade to Pro to unlock advanced performance tracking, weak area analysis, and improvement trends.</p>
                            
                            <div className="preview-stats">
                                <div className="preview-item">
                                    <TrendingUp size={20} />
                                    <span>Performance Trends</span>
                                </div>
                                <div className="preview-item">
                                    <Target size={20} />
                                    <span>Accuracy Breakdown</span>
                                </div>
                                <div className="preview-item">
                                    <AlertTriangle size={20} />
                                    <span>Weak Topic Analysis</span>
                                </div>
                            </div>

                            <button className="upgrade-btn-primary" onClick={() => setIsUpgradeModalOpen(true)}>
                                Upgrade to Pro
                            </button>
                        </div>
                    </div>
                    <UpgradeModal isOpen={isUpgradeModalOpen} onClose={() => setIsUpgradeModalOpen(false)} />
                </main>
            </div>
        );
    }

    const averageScore = testHistory.length > 0 
        ? (testHistory.reduce((acc, curr) => acc + curr.percentage, 0) / testHistory.length).toFixed(1)
        : 0;

    const highestScore = testHistory.length > 0
        ? Math.max(...testHistory.map(t => t.percentage)).toFixed(1)
        : 0;

    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="main-content">
                <Topbar />
                <div className="analytics-container animate-fade-in">
                    <div className="analytics-header">
                        <h1 className="analytics-title">Learning Insights</h1>
                        <p className="analytics-subtitle">Track your progress and identify areas for improvement.</p>
                    </div>

                    <div className="stats-grid">
                        <div className="stat-card">
                            <div className="stat-icon-bg accuracy">
                                <Target size={24} />
                            </div>
                            <div className="stat-info">
                                <span className="stat-label">Average Accuracy</span>
                                <h3 className="stat-value">{averageScore}%</h3>
                            </div>
                        </div>

                        <div className="stat-card">
                            <div className="stat-icon-bg trend">
                                <TrendingUp size={24} />
                            </div>
                            <div className="stat-info">
                                <span className="stat-label">Highest Score</span>
                                <h3 className="stat-value">{highestScore}%</h3>
                            </div>
                        </div>

                        <div className="stat-card">
                            <div className="stat-icon-bg tests">
                                <BarChart3 size={24} />
                            </div>
                            <div className="stat-info">
                                <span className="stat-label">Tests Taken</span>
                                <h3 className="stat-value">{userProfile?.mockTestCount || 0}</h3>
                            </div>
                        </div>
                    </div>

                    <div className="charts-container">
                        <div className="chart-box">
                            <h3>Performance Trend</h3>
                            <div className="chart-wrapper">
                                {isLoading ? (
                                    <div className="chart-loader"><Loader2 className="animate-spin" /></div>
                                ) : testHistory.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={300}>
                                        <LineChart data={testHistory}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                                            <XAxis dataKey="dateLabel" stroke="var(--text-secondary)" />
                                            <YAxis stroke="var(--text-secondary)" domain={[0, 100]} />
                                            <Tooltip 
                                                contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                                                itemStyle={{ color: '#a78bfa' }}
                                            />
                                            <Line type="monotone" dataKey="percentage" stroke="#a78bfa" strokeWidth={3} dot={{ fill: '#a78bfa' }} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="no-data">Take some mock tests to see your progress!</div>
                                )}
                            </div>
                        </div>

                        <div className="chart-box">
                            <h3>Topic Distribution</h3>
                            <div className="chart-wrapper">
                                {isLoading ? (
                                    <div className="chart-loader"><Loader2 className="animate-spin" /></div>
                                ) : testHistory.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={testHistory}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                                            <XAxis dataKey="topic" stroke="var(--text-secondary)" hide />
                                            <YAxis stroke="var(--text-secondary)" />
                                            <Tooltip 
                                                contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                                                itemStyle={{ color: '#818cf8' }}
                                            />
                                            <Bar dataKey="score" fill="#818cf8" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="no-data">Take some mock tests to see your progress!</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Analytics;
