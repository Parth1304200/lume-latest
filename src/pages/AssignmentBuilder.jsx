import React from 'react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import { Construction } from 'lucide-react';
import '../components/layout/Layout.css';

const AssignmentBuilder = () => {
    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="main-content">
                <Topbar />
                <div className="content-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center' }}>
                    <Construction size={64} style={{ color: 'var(--text-secondary)', marginBottom: '24px', opacity: 0.5 }} />
                    <h1 style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '16px' }}>Assignment Builder</h1>
                    <p style={{ fontSize: '18px', color: 'var(--text-secondary)', maxWidth: '400px' }}>
                        This feature is currently under development and will be available soon! Stay tuned.
                    </p>
                </div>
            </main>
        </div>
    );
};

export default AssignmentBuilder;
