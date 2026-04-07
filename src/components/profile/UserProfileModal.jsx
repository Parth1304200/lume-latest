import React, { useRef, useState, useEffect } from 'react';
import { X, Upload, FileText, Book, Calendar, Clock } from 'lucide-react';
import { useNotes } from '../../context/NotesContext';
import { useAuth } from '../../context/AuthContext';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import './UserProfileModal.css';

const UserProfileModal = ({ isOpen, onClose, userProfile, onLogout }) => {
    const { notes, notebooks } = useNotes();
    const { currentUser } = useAuth();
    const [activities, setActivities] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(true);

    useEffect(() => {
        if (!isOpen || !currentUser) return;

        const q = query(
            collection(db, 'users', currentUser.uid, 'activity'),
            orderBy('timestamp', 'desc'),
            limit(5)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const activitiesData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setActivities(activitiesData);
            setLoadingHistory(false);
        });

        return unsubscribe;
    }, [isOpen, currentUser]);

    if (!isOpen) return null;

    const stats = {
        notebooks: notebooks.length,
        notes: notes.length,
        daysActive: (userProfile?.createdAt && typeof userProfile.createdAt.toDate === 'function') ? Math.floor((Date.now() - userProfile.createdAt.toDate()) / (1000 * 60 * 60 * 24)) : 0
    };

    return (
        <div className="modal-overlay profile-modal-overlay">
            <div className="profile-modal-container">
                <div className="profile-modal-header">
                    <h3>User Profile</h3>
                    <button className="icon-btn close-btn" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className="profile-modal-content">
                    <div className="profile-avatar-section">
                        <div className="avatar-wrapper">
                            {userProfile?.photoURL || userProfile?.avatarUrl ? (
                                <img src={userProfile.photoURL || userProfile.avatarUrl} alt="User Avatar" className="profile-avatar-img large" />
                            ) : (
                                <div className="profile-avatar-placeholder large">
                                    {userProfile?.name?.charAt(0) || 'U'}
                                </div>
                            )}
                        </div>

                        <div className="profile-user-info">
                            <h2 className="profile-name">{userProfile?.name || 'User'}</h2>
                            <p className="profile-username">@{userProfile?.email?.split('@')[0] || 'user'}</p>
                            {userProfile?.bio && <p className="profile-mini-bio">{userProfile.bio}</p>}
                        </div>
                    </div>

                    <div className="profile-stats-grid">
                        <div className="stat-card">
                            <Book size={20} className="stat-icon" />
                            <div className="stat-value">{stats.notebooks}</div>
                            <div className="stat-label">Notebooks</div>
                        </div>
                        <div className="stat-card">
                            <FileText size={20} className="stat-icon" />
                            <div className="stat-value">{stats.notes}</div>
                            <div className="stat-label">Total Notes</div>
                        </div>
                        <div className="stat-card">
                            <Clock size={20} className="stat-icon" />
                            <div className="stat-value">{stats.daysActive}</div>
                            <div className="stat-label">Days Logged</div>
                        </div>
                    </div>

                    <div className="profile-history-section">
                        <h4>Recent Activity</h4>
                        <div className="history-list">
                            {loadingHistory ? (
                                <p className="history-loading">Loading history...</p>
                            ) : activities.length > 0 ? (
                                activities.map(activity => (
                                    <div key={activity.id} className="history-item">
                                        <div className="history-dot"></div>
                                        <div className="history-details">
                                            <p>{activity.action}</p>
                                            <span>{typeof activity.timestamp?.toDate === 'function' ? activity.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}</span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="history-empty">No activity history yet.</p>
                            )}
                        </div>
                    </div>

                    <div className="profile-modal-footer">
                        <button className="logout-action-btn" onClick={() => { onLogout(); onClose(); }}>
                            Log Out
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UserProfileModal;
