import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import { User, Palette, Shield, Database, LogOut, ChevronLeft } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import './Settings.css';

const Settings = () => {
    const navigate = useNavigate();
    const { theme } = useTheme();
    const { userProfile, updateUserProfile, logout } = useAuth();
    const [activeTab, setActiveTab] = useState('profile');
    const [showMobileDetail, setShowMobileDetail] = useState(false);

    // Profile State
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        bio: ''
    });

    // Update local state when profile loads
    useEffect(() => {
        if (userProfile) {
            setFormData({
                name: userProfile.name || '',
                email: userProfile.email || '',
                bio: userProfile.bio || ''
            });
        }
    }, [userProfile]);

    // Password State
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    // Modal States
    const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
    const [isDeleteAccountModalOpen, setIsDeleteAccountModalOpen] = useState(false);

    const [error, setError] = useState('');

    const handleTabSelect = (tab) => {
        setActiveTab(tab);
        setShowMobileDetail(true);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const confirmDeleteAccount = () => {
        // Implementation for account deletion if needed
        navigate('/login');
    };

    const handlePasswordChange = (e) => {
        const { name, value } = e.target;
        setPasswordData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSave = async () => {
        try {
            await updateUserProfile(formData);
            setIsSaveModalOpen(true);
        } catch (err) {
            alert('Failed to update profile: ' + err.message);
        }
    };

    const handleUpdatePassword = () => {
        // Note: Firebase password update requires re-authentication usually
        alert('Password update requires sensitive operation flow. Feature coming soon.');
    };

    const confirmLogout = async () => {
        await logout();
        navigate('/login');
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="main-content">
                <Topbar />
                <div className="content-container">
                    <div className="settings-page-container">
                        <div className="settings-header">
                            <h2>Settings</h2>
                            <p className="settings-description">Manage your account and preferences</p>
                        </div>

                        <div className={`settings-layout ${showMobileDetail ? 'mobile-detail-active' : ''}`}>
                            {/* Settings Sidebar */}
                            <nav className="settings-sidebar">
                                <button
                                    className={`settings-nav-item ${activeTab === 'profile' ? 'active' : ''}`}
                                    onClick={() => handleTabSelect('profile')}
                                >
                                    <User size={18} /> Profile
                                </button>
                                <button
                                    className={`settings-nav-item ${activeTab === 'theme' ? 'active' : ''}`}
                                    onClick={() => handleTabSelect('theme')}
                                >
                                    <Palette size={18} /> Theme
                                </button>
                                <button
                                    className={`settings-nav-item ${activeTab === 'security' ? 'active' : ''}`}
                                    onClick={() => handleTabSelect('security')}
                                >
                                    <Shield size={18} /> Security
                                </button>
                                <button
                                    className={`settings-nav-item ${activeTab === 'data' ? 'active' : ''}`}
                                    onClick={() => handleTabSelect('data')}
                                >
                                    <Database size={18} /> Data Management
                                </button>
                            </nav>

                            {/* Settings Content */}
                            <div className="settings-content-card">
                                <button className="mobile-back-btn" onClick={() => setShowMobileDetail(false)}>
                                    <ChevronLeft size={18} /> Back
                                </button>
                                
                                {activeTab === 'profile' && (
                                    <>
                                        <div className="settings-card-header">
                                            <h3>Profile Settings</h3>
                                        </div>

                                        <div className="settings-form">
                                            <div className="form-group">
                                                <label className="form-label">Name</label>
                                                <input
                                                    type="text"
                                                    name="name"
                                                    className="form-input"
                                                    value={formData.name}
                                                    onChange={handleInputChange}
                                                />
                                            </div>

                                            <div className="form-group">
                                                <label className="form-label">Email</label>
                                                <input
                                                    type="email"
                                                    name="email"
                                                    className="form-input"
                                                    value={formData.email}
                                                    onChange={handleInputChange}
                                                />
                                            </div>

                                            <div className="form-group">
                                                <label className="form-label">Bio</label>
                                                <textarea
                                                    name="bio"
                                                    className="form-textarea"
                                                    value={formData.bio}
                                                    onChange={handleInputChange}
                                                />
                                            </div>

                                            <div className="settings-actions">
                                                <button className="save-btn" onClick={handleSave}>
                                                    Save Changes
                                                </button>

                                                <div className="logout-container">
                                                    <button className="logout-btn" onClick={() => setIsLogoutModalOpen(true)}>
                                                        <LogOut size={16} /> Log Out
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {activeTab === 'theme' && (
                                    <>
                                        <div className="settings-card-header">
                                            <h3>Theme Preferences</h3>
                                        </div>

                                        <div className="theme-section">
                                            <p className="current-theme-text">Current theme: {theme.charAt(0).toUpperCase() + theme.slice(1)}</p>

                                            <div className="theme-info-box">
                                                <p>Theme automatically switches based on your system preferences.</p>
                                                <p>Use the theme toggle in the navigation bar to switch manually.</p>
                                            </div>

                                            <h4 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '8px' }}>Color Scheme</h4>
                                            <p className="theme-description">
                                                Lume uses a monochrome grayscale design for a clean, distraction-free experience.
                                            </p>
                                        </div>

                                        <div className="settings-actions">
                                            <div className="logout-container" style={{ borderTop: 'none', marginTop: '40px' }}>
                                                <button className="logout-btn" onClick={() => setIsLogoutModalOpen(true)}>
                                                    <LogOut size={16} /> Log Out
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {activeTab === 'security' && (
                                    <>
                                        <div className="settings-card-header">
                                            <h3>Security Settings</h3>
                                        </div>

                                        <div className="settings-form">
                                            <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>Change Password</h4>

                                            <div className="form-group">
                                                <input
                                                    type="password"
                                                    name="currentPassword"
                                                    className="form-input"
                                                    placeholder="Current password"
                                                    value={passwordData.currentPassword}
                                                    onChange={handlePasswordChange}
                                                />
                                            </div>

                                            <div className="form-group">
                                                <input
                                                    type="password"
                                                    name="newPassword"
                                                    className="form-input"
                                                    placeholder="New password"
                                                    value={passwordData.newPassword}
                                                    onChange={handlePasswordChange}
                                                />
                                            </div>

                                            <div className="form-group">
                                                <input
                                                    type="password"
                                                    name="confirmPassword"
                                                    className="form-input"
                                                    placeholder="Confirm new password"
                                                    value={passwordData.confirmPassword}
                                                    onChange={handlePasswordChange}
                                                />
                                            </div>

                                            <div style={{ marginTop: '8px' }}>
                                                <button className="save-btn" onClick={handleUpdatePassword} style={{ backgroundColor: '#fff', color: '#000' }}>
                                                    Update Password
                                                </button>
                                            </div>

                                            <div style={{ marginTop: '32px' }}>
                                                <h4 style={{ margin: '0 0 8px 0', fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>Two-Factor Authentication</h4>
                                                <p style={{ margin: '0 0 16px 0', color: 'var(--text-secondary)', fontSize: '14px' }}>Add an extra layer of security to your account</p>
                                                <button
                                                    className="save-btn"
                                                    style={{ backgroundColor: '#27272a', color: '#fff', border: '1px solid #3f3f46' }}
                                                    onClick={() => alert('2FA Setup Flow (Mock)')}
                                                >
                                                    Enable 2FA
                                                </button>
                                            </div>

                                            <div className="settings-actions">
                                                <div className="logout-container">
                                                    <button className="logout-btn" onClick={() => setIsLogoutModalOpen(true)}>
                                                        <LogOut size={16} /> Log Out
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {activeTab === 'data' && (
                                    <>
                                        <div className="settings-card-header">
                                            <h3>Data Management</h3>
                                        </div>

                                        <div className="settings-form">
                                            <div style={{ marginBottom: '24px' }}>
                                                <h4 style={{ margin: '0 0 8px 0', fontSize: '16px', color: 'var(--text-primary)', fontWeight: '500' }}>Export Your Data</h4>
                                                <p style={{ margin: '0 0 16px 0', color: 'var(--text-secondary)', fontSize: '14px' }}>Download a copy of all your notes, notebooks, and study plans</p>
                                                <button
                                                    className="save-btn"
                                                    style={{ backgroundColor: '#fff', color: '#000', border: 'none' }}
                                                    onClick={() => alert('Data Export (Mock): Download started...')}
                                                >
                                                    Export Data
                                                </button>
                                            </div>

                                            <div className="danger-zone">
                                                <h4 className="danger-zone-title">Danger Zone</h4>
                                                <p className="danger-zone-text">Once you delete your account, there is no going back. Please be certain.</p>
                                                <button
                                                    className="danger-btn"
                                                    onClick={() => setIsDeleteAccountModalOpen(true)}
                                                >
                                                    Delete Account
                                                </button>
                                            </div>

                                            <div className="settings-actions">
                                                <div className="logout-container">
                                                    <button className="logout-btn" onClick={() => setIsLogoutModalOpen(true)}>
                                                        <LogOut size={16} /> Log Out
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {activeTab !== 'profile' && activeTab !== 'theme' && activeTab !== 'security' && activeTab !== 'data' && (
                                    <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
                                        <p>This section is under construction.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Save Confirmation Modal */}
            {isSaveModalOpen && (
                <div className="modal-overlay">
                    <div className="confirmation-modal">
                        <h3>Changes Saved</h3>
                        <p>Your profile changes have been saved successfully.</p>
                        <div className="modal-actions">
                            <button className="modal-btn modal-btn-primary" onClick={() => setIsSaveModalOpen(false)}>
                                Okay
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Logout Confirmation Modal */}
            {isLogoutModalOpen && (
                <div className="modal-overlay">
                    <div className="confirmation-modal">
                        <h3>Log Out</h3>
                        <p>Are you sure you want to log out?</p>
                        <div className="modal-actions">
                            <button className="modal-btn modal-btn-secondary" onClick={() => setIsLogoutModalOpen(false)}>
                                Cancel
                            </button>
                            <button className="modal-btn modal-btn-danger" onClick={confirmLogout}>
                                Log Out
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Settings;
