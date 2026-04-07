import React from 'react';
import { useNavigate } from 'react-router-dom';
import Galaxy from '../components/ui/Galaxy';
import Button from '../components/ui/Button';
import './Home.css';
import { ArrowRight, Sparkles, Mail, Instagram, Linkedin } from 'lucide-react';

const Home = () => {
    const navigate = useNavigate();

    return (
        <div className="home-container">
            <div className="galaxy-background">
                <Galaxy
                    mouseRepulsion
                    mouseInteraction
                    density={1}
                    glowIntensity={0.3}
                    saturation={0}
                    hueShift={140}
                    twinkleIntensity={0.3}
                    rotationSpeed={0.1}
                    repulsionStrength={2}
                    autoCenterRepulsion={0}
                    starSpeed={0.5}
                    speed={1}
                />
            </div>

            <div className="home-content">
                <div className="home-navbar">
                    <div className="home-logo-container">
                        <img src="img/lumee.png" alt="Lume Logo" className="nav-logo-icon" />
                        <h1 className="home-logo">Lume</h1>
                    </div>
                    <div className="home-nav-actions">
                        <Button variant="secondary" onClick={() => navigate('/login')} className="nav-login-btn">
                            Log In
                        </Button>
                        <Button variant="primary" onClick={() => navigate('/signup')} className="nav-signup-btn">
                            Sign Up
                        </Button>
                    </div>
                </div>

                <div className="home-hero">
                    <div className="hero-badge">
                        <Sparkles size={16} style={{ marginRight: '8px' }} />
                        Your Intelligent Study Partner
                    </div>
                    <h2 className="hero-title">
                        Master your studies with <span className="text-gradient">Lume</span>
                    </h2>
                    <p className="hero-subtitle">
                        An all-in-one platform to track your tasks, analyze your syllabus, scan notes, and make studying easier and more effective than ever before.
                    </p>

                    <div className="hero-actions">
                        <Button variant="primary" onClick={() => navigate('/signup')} className="hero-btn-primary">
                            Get Started for Free <ArrowRight size={18} style={{ marginLeft: '8px' }} />
                        </Button>
                    </div>
                </div>

                <div className="home-features">
                    <div className="feature-card">
                        <h3>AI Analyzer</h3>
                        <p>Upload your syllabus and let AI guide your learning path.</p>
                    </div>
                    <div className="feature-card">
                        <h3>Smart Notes</h3>
                        <p>Keep track of your study materials, scan physical notes, and organize efficiently.</p>
                    </div>
                    <div className="feature-card">
                        <h3>Task Tracking</h3>
                        <p>Never miss a deadline. Stay on top of your studying schedule seamlessly.</p>
                    </div>
                </div>
            </div>

            <footer className="home-footer">
                <div className="footer-content">
                    <div className="footer-top">
                        <div className="footer-brand">
                            <div className="footer-logo-container">
                                <img src="img/lumee.png" alt="Lume Logo" className="footer-logo-icon" />
                                <h3 className="footer-logo">Lume</h3>
                            </div>
                            <p className="footer-tagline">Your Intelligent Study Partner</p>
                        </div>
                        <div className="footer-links">
                            <div className="footer-column">
                                <h4>Contact</h4>
                                <a href="mailto:lumepvtltd@gmail.com" className="footer-link">lumepvtltd@gmail.com</a>
                            </div>
                            <div className="footer-column">
                                <h4>Social</h4>
                                <div className="footer-socials">
                                    <a href="mailto:lumepvtltd@gmail.com" className="social-link" title="Email Us">
                                        <Mail size={18} />
                                    </a>
                                    <a href="https://instagram.com/thelumeee" className="social-link" title="Follow on Instagram">
                                        <Instagram size={18} />
                                    </a>
                                    <a href="https://linkedin.com/company/lume-ai" className="social-link" title="Connect on LinkedIn">
                                        <Linkedin size={18} />
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="footer-bottom">
                        <p className="footer-copyright">
                            © 2026 Lume. All rights reserved.
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default Home;
