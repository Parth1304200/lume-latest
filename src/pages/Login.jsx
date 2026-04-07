import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sun, Moon, ArrowLeft } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import './Auth.css';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const Login = () => {
    const navigate = useNavigate();
    const { theme, toggleTheme } = useTheme();
    const { login, googleSignIn } = useAuth();
    
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            setError('');
            setLoading(true);
            await login(email, password);
            navigate('/dashboard');
        } catch (err) {
            console.error("Login error:", err);
            if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
                setError('Incorrect email or password. Please try again.');
            } else if (err.code === 'auth/too-many-requests') {
                setError('Too many failed attempts. Your account is temporarily locked for safety.');
            } else if (err.code === 'auth/network-request-failed') {
                setError('Network error. Please check your connection.');
            } else {
                setError('Failed to log in. Please check your connection or try again later.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        try {
            setError('');
            setLoading(true);
            await googleSignIn();
            navigate('/dashboard');
        } catch (err) {
            console.error("Google login error:", err);
            if (err.code === 'auth/popup-blocked') {
                setError('Popup blocked! Please allow popups for this website to sign in with Google.');
            } else if (err.code === 'auth/popup-closed-by-user') {
                // Silently handle user closing the popup, or show a subtle message
                setError('Sign-in cancelled.');
            } else {
                setError('Failed to sign in with Google. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-back-button" onClick={() => navigate('/')} title="Back to Home">
                <ArrowLeft size={24} />
            </div>

            <div className="auth-header-icon" onClick={toggleTheme}>
                {theme === 'light' ? <Moon className="top-right-icon" /> : <Sun className="top-right-icon" />}
            </div>

            <div className="auth-card">
                <div className="auth-title-section">
                    <h1 className="app-logo">Lume</h1>
                    <p className="auth-subtitle">Welcome back</p>
                </div>

                {error && <div className="auth-error-message">{error}</div>}

                <form onSubmit={handleLogin} className="auth-form">
                    <Input
                        label="Email"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    <Input
                        label="Password"
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <div className="forgot-password">
                        <Link to="#" className="link-text">Forgot password?</Link>
                    </div>

                    <Button type="submit" variant="primary" disabled={loading}>
                        {loading ? 'Logging in...' : 'Log In'}
                    </Button>
                </form>

                <div className="divider">
                    <span>or</span>
                </div>

                <Button 
                    variant="secondary" 
                    className="google-btn" 
                    onClick={handleGoogleLogin}
                    disabled={loading}
                >
                    <img 
                        src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" 
                        alt="Google" 
                        style={{ width: '18px', marginRight: '10px' }} 
                    />
                    Continue with Google
                </Button>

                <div className="auth-footer">
                    <span className="text-secondary">Don't have an account? </span>
                    <Link to="/signup" className="link-text">Sign up</Link>
                </div>
            </div>
        </div>
    );
};

export default Login;
