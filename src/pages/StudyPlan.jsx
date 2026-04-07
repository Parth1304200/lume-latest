import React, { useState } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import { Plus, Trash2, X, AlertCircle } from 'lucide-react';
import '../components/layout/Layout.css';
import './StudyPlan.css';

const initialPlans = [];

const StudyPlan = () => {
    const [plans, setPlans] = useState(initialPlans);
    const [showModal, setShowModal] = useState(false);

    // Delete Confirmation State
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [planToDeleteId, setPlanToDeleteId] = useState(null);

    // Form State
    const [newPlanTitle, setNewPlanTitle] = useState('');
    const [newPlanUnit, setNewPlanUnit] = useState('Day');
    const [newPlanDuration, setNewPlanDuration] = useState(3);
    const [newPlanTaskLabels, setNewPlanTaskLabels] = useState({});

    const toggleTask = (planId, taskId) => {
        setPlans(plans.map(plan => {
            if (plan.id === planId) {
                // Find index of the task to check sequential logic
                const taskIndex = plan.tasks.findIndex(t => t.id === taskId);

                // If it's not the first task, check if previous task is completed
                if (taskIndex > 0) {
                    const prevTask = plan.tasks[taskIndex - 1];
                    // If previous is not completed and we are trying to check current, DO NOTHING (although UI should disable it)
                    if (!prevTask.completed && !plan.tasks[taskId].completed) return plan;
                }

                return {
                    ...plan,
                    tasks: plan.tasks.map(task =>
                        task.id === taskId ? { ...task, completed: !task.completed } : task
                    )
                };
            }
            return plan;
        }));
    };

    const handleCreatePlan = () => {
        if (!newPlanTitle) return;

        const tasks = [];
        for (let i = 1; i <= newPlanDuration; i++) {
            tasks.push({
                id: Date.now() + i,
                label: `${newPlanUnit} ${i}`,
                title: newPlanTaskLabels[i] || `${newPlanUnit} ${i} Task`, // Default or Empty
                completed: false
            });
        }

        const newPlan = {
            id: Date.now(),
            title: newPlanTitle,
            unit: newPlanUnit,
            tasks: tasks
        };

        setPlans([...plans, newPlan]);
        setShowModal(false);
        resetForm();
    };

    const resetForm = () => {
        setNewPlanTitle('');
        setNewPlanUnit('Day');
        setNewPlanDuration(3);
        setNewPlanTaskLabels({});
    };

    const handleDeleteClick = (id) => {
        setPlanToDeleteId(id);
        setIsDeleteModalOpen(true);
    };

    const confirmDeletePlan = () => {
        if (planToDeleteId) {
            setPlans(plans.filter(p => p.id !== planToDeleteId));
            setIsDeleteModalOpen(false);
            setPlanToDeleteId(null);
        }
    };

    const handleTaskLabelChange = (index, value) => {
        setNewPlanTaskLabels(prev => ({ ...prev, [index]: value }));
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="main-content">
                <Topbar />

                <div className="study-plan-container">
                    <div className="study-plan-header">
                        <h1 className="study-plan-title">My Study Plans</h1>
                        <p className="study-plan-subtitle">Create and track your custom learning schedules</p>
                    </div>

                    {plans.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                            <p style={{ marginBottom: '20px', fontSize: '1.1rem' }}>You haven't created any study plans yet.</p>
                            <p>Click the button below to get started!</p>
                        </div>
                    ) : (
                        plans.map(plan => {
                            const completedCount = plan.tasks.filter(t => t.completed).length;
                            const progressPercentage = Math.round((completedCount / plan.tasks.length) * 100);

                            return (
                                <div key={plan.id} style={{ marginBottom: '40px' }}>
                                    <div className="plan-header-row">
                                        <h2 style={{ fontSize: '20px', fontWeight: '600', color: 'var(--text-primary)' }}>{plan.title}</h2>
                                        <button className="delete-plan-btn" onClick={() => handleDeleteClick(plan.id)}>
                                            <Trash2 size={18} />
                                        </button>
                                    </div>

                                    <div className="progress-card">
                                        <div className="progress-header">
                                            <div>
                                                <h3 className="progress-title">Progress</h3>
                                                <p className="progress-subtitle">{completedCount} of {plan.tasks.length} {plan.unit}s completed</p>
                                            </div>
                                            <span className="progress-percentage">{progressPercentage}%</span>
                                        </div>
                                        <div className="progress-bar-container">
                                            <div
                                                className="progress-bar-fill"
                                                style={{ width: `${progressPercentage}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    <div className="weeks-list">
                                        {plan.tasks.map((task, index) => {
                                            // Sequential Logic: Disabled if previous task is not completed
                                            const isLocked = index > 0 && !plan.tasks[index - 1].completed;

                                            return (
                                                <div
                                                    key={task.id}
                                                    className={`week-item ${task.completed ? 'completed' : ''} ${isLocked ? 'disabled' : ''}`}
                                                    onClick={() => !isLocked && toggleTask(plan.id, task.id)}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={task.completed}
                                                        readOnly
                                                        className="week-checkbox"
                                                    />
                                                    <div className="week-label-container">
                                                        <span className="week-badge">{task.label}</span>
                                                        <span className="week-title">{task.title}</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        }))}

                    <div className="plan-actions">
                        <button className="action-btn btn-primary" onClick={() => setShowModal(true)}>
                            <Plus size={18} />
                            Create New Plan
                        </button>
                    </div>
                </div>

                {/* Create Plan Modal */}
                {showModal && (
                    <div className="modal-overlay">
                        <div className="modal-content">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="modal-title" style={{ marginBottom: 0 }}>Create Study Plan</h2>
                                <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                                    <X size={24} />
                                </button>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Plan Title</label>
                                <input
                                    className="form-input"
                                    placeholder="e.g., Python Bootcamp"
                                    value={newPlanTitle}
                                    onChange={(e) => setNewPlanTitle(e.target.value)}
                                />
                            </div>

                            <div className="flex gap-4">
                                <div className="form-group flex-1">
                                    <label className="form-label">Time Unit</label>
                                    <select
                                        className="form-select"
                                        value={newPlanUnit}
                                        onChange={(e) => setNewPlanUnit(e.target.value)}
                                    >
                                        <option value="Day">Day</option>
                                        <option value="Week">Week</option>
                                        <option value="Month">Month</option>
                                        <option value="Year">Year</option>
                                    </select>
                                </div>
                                <div className="form-group flex-1">
                                    <label className="form-label">Duration</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="50"
                                        className="form-input"
                                        value={newPlanDuration}
                                        onChange={(e) => setNewPlanDuration(Number(e.target.value))}
                                    />
                                </div>
                            </div>

                            <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '20px', paddingRight: '10px' }}>
                                <h3 style={{ fontSize: '14px', color: 'var(--text-primary)', marginBottom: '12px' }}>Task Labels</h3>
                                {Array.from({ length: newPlanDuration }).map((_, i) => (
                                    <div key={i} className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)', minWidth: '60px' }}>{newPlanUnit} {i + 1}</span>
                                        <input
                                            className="form-input"
                                            placeholder={`Task for ${newPlanUnit} ${i + 1}`}
                                            value={newPlanTaskLabels[i + 1] || ''}
                                            onChange={(e) => handleTaskLabelChange(i + 1, e.target.value)}
                                            style={{ padding: '8px' }}
                                        />
                                    </div>
                                ))}
                            </div>

                            <div className="modal-actions">
                                <button className="action-btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button className="action-btn btn-primary" onClick={handleCreatePlan}>Create Plan</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Delete Confirmation Modal */}
                {isDeleteModalOpen && (
                    <div className="modal-overlay">
                        <div style={{
                            backgroundColor: 'var(--bg-card)',
                            padding: '24px',
                            borderRadius: '12px',
                            width: '320px',
                            border: '1px solid var(--border-color)',
                            textAlign: 'center'
                        }}>
                            <h3 style={{ marginTop: 0, color: 'var(--text-primary)' }}>Delete Plan?</h3>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Are you sure you want to delete this study plan? This action cannot be undone.</p>
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
                                <button
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    className="action-btn btn-secondary"
                                    style={{ border: '1px solid var(--border-color)' }}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmDeletePlan}
                                    className="action-btn"
                                    style={{ backgroundColor: '#ef4444', color: 'white', border: 'none' }}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default StudyPlan;
