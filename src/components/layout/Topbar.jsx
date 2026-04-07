import React, { useState } from 'react';
import { 
    Search, Sun, Moon, Settings, User, Menu, X,
    FileText, Book, ScanLine, FileCode, Calendar, Bot, GraduationCap, Users, FileType, Plus, BarChart2, Crown
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import './Layout.css';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import UserProfileModal from '../profile/UserProfileModal';
import UpgradeModal from '../ui/UpgradeModal';

const Topbar = ({ onSearch }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
    
    const { theme, toggleTheme } = useTheme();
    const { currentUser, userProfile, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
        onSearch && onSearch(e.target.value);
    };

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
        } catch (error) {
            console.error('Failed to log out:', error);
        }
    };

    const menuItems = [
        { icon: FileText, label: 'Notes', path: '/dashboard' },
        { icon: Book, label: 'Notebooks', path: '/notebooks' },
        { icon: ScanLine, label: 'Scan Notes', path: '/scan-notes' },
        { icon: FileCode, label: 'Syllabus AI', path: '/syllabus-ai' },
        { icon: Calendar, label: 'Study Plan', path: '/study-plan' },
        { icon: Bot, label: 'AI Assistant', path: '/ai-assistant' },
        { icon: FileType, label: 'File Converter', path: '/file-converter' },
        { icon: Plus, label: 'Mock Test Generator', path: '/mock-test-generator' },
        { icon: BarChart2, label: 'Analytics', path: '/analytics' },
        { icon: GraduationCap, label: 'Assignment Builder', path: '/assignment-builder' },
    ];

    const isPro = userProfile?.subscriptionType === 'pro';

    return (
        <header className="topbar">
            {/* Show app logo on mobile instead of just search bar if desired, but we keep search for now */}
            <h1 className="app-logo-small mobile-only-logo">Lume</h1>

            <div className="search-container">
                <Search size={18} className="search-icon" />
                <input
                    type="text"
                    placeholder="Search your notes..."
                    className="search-input"
                    value={searchTerm}
                    onChange={handleSearchChange}
                />
            </div>

            <div className="topbar-actions">
                <button className="icon-btn" onClick={toggleTheme}>
                    {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                </button>
                <button className="icon-btn desktop-only" onClick={() => navigate('/settings')}><Settings size={20} /></button>
                <button className="icon-btn user-profile-btn" onClick={() => setIsProfileModalOpen(true)}>
                    {currentUser?.photoURL ? (
                        <img src={currentUser.photoURL} alt="User" style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                        <User size={20} />
                    )}
                </button>
                
                <button className="icon-btn mobile-menu-btn" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
                    {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
            </div>

            {isMobileMenuOpen && (
                <div className="mobile-dropdown-menu">
                    {menuItems.map((item, index) => (
                        <Link
                            key={index}
                            to={item.path}
                            className={`mobile-nav-item ${location.pathname === item.path ? 'active' : ''}`}
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            {typeof item.icon === 'function' || typeof item.icon === 'object' ? (
                                <item.icon size={20} className="nav-icon" />
                            ) : (
                                <FileText size={20} className="nav-icon" />
                            )}
                            <span className="nav-label">{item.label}</span>
                        </Link>
                    ))}
                    <Link to="/settings" className="mobile-nav-item" onClick={() => setIsMobileMenuOpen(false)}>
                        <Settings size={20} className="nav-icon" />
                        <span className="nav-label">Settings</span>
                    </Link>
                    {!isPro && (
                        <button 
                            className="mobile-nav-item" 
                            style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', color: '#eab308' }}
                            onClick={() => {
                                setIsMobileMenuOpen(false);
                                setIsUpgradeModalOpen(true);
                            }}
                        >
                            <Crown size={20} className="nav-icon" />
                            <span className="nav-label">Upgrade to Pro</span>
                        </button>
                    )}
                </div>
            )}

            <UserProfileModal 
                isOpen={isProfileModalOpen} 
                onClose={() => setIsProfileModalOpen(false)} 
                userProfile={{ 
                    name: currentUser?.displayName || 'User', 
                    username: currentUser?.email?.split('@')[0] || 'username', 
                    avatarUrl: currentUser?.photoURL 
                }}
                onLogout={handleLogout}
            />

            <UpgradeModal 
                isOpen={isUpgradeModalOpen} 
                onClose={() => setIsUpgradeModalOpen(false)} 
            />
        </header>
    );
};

export default Topbar;
