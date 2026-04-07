import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
    FileText,
    Book,
    ScanLine,
    FileCode,
    Calendar,
    Bot,
    GraduationCap,
    Users,
    ChevronLeft,
    FileType,
    Crown,
    Plus,
    BarChart2,
    Shield
} from 'lucide-react';
import './Layout.css';
import { useAuth } from '../../context/AuthContext';
import UpgradeModal from '../ui/UpgradeModal';

const Sidebar = () => {
    const location = useLocation();
    const { userProfile } = useAuth();
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = React.useState(false);

    const isPro = userProfile?.subscriptionType === 'pro';
    const isAdmin = userProfile?.role === 'admin' || userProfile?.email === 'ptyagi1443@gmail.com';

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

    if (isAdmin) {
        menuItems.push({ icon: Shield, label: 'Admin Panel', path: '/admin-payments' });
    }

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <h1 className="app-logo-small">Lume</h1>
            </div>

            <nav className="sidebar-nav">
                {menuItems.map((item, index) => (
                    <Link
                        key={index}
                        to={item.path}
                        className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                    >
                        {typeof item.icon === 'function' || typeof item.icon === 'object' ? (
                            <item.icon size={20} className="nav-icon" />
                        ) : (
                            <FileText size={20} className="nav-icon" />
                        )}
                        <span className="nav-label">{item.label}</span>
                    </Link>
                ))}
            </nav>

            <div className="sidebar-footer">
                {!isPro ? (
                    <button className="upgrade-sidebar-btn" onClick={() => setIsUpgradeModalOpen(true)}>
                        <Crown size={16} className="text-yellow" />
                        <span>Upgrade to Pro</span>
                    </button>
                ) : (
                    <div className="pro-badge-sidebar">
                        <Crown size={16} />
                        <span>Pro Member</span>
                    </div>
                )}
                <ChevronLeft size={20} className="text-secondary" />
            </div>

            <UpgradeModal 
                isOpen={isUpgradeModalOpen} 
                onClose={() => setIsUpgradeModalOpen(false)} 
            />
        </aside>
    );
};

export default Sidebar;
