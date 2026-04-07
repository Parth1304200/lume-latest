import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sun, Moon, ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import './Auth.css';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const Signup = () => {
    const navigate = useNavigate();
    const { theme, toggleTheme } = useTheme();
    const { signup } = useAuth();
    
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Password validation logic
    const validations = useMemo(() => ({
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    }), [password]);

    const strengthScore = Object.values(validations).filter(Boolean).length;
    const isPasswordStrong = strengthScore === 5;

    const getStrengthColor = () => {
        if (password.length === 0) return 'transparent';
        if (strengthScore <= 2) return '#ef4444'; // Red
        if (strengthScore <= 4) return '#eab308'; // Yellow
        return '#22c55e'; // Green
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        
        if (!isPasswordStrong) {
            setError('Please meet all password requirements before signing up.');
            return;
        }

        try {
            setError('');
            setLoading(true);
            await signup(email, password, name);
            navigate('/dashboard');
        } catch (err) {
            console.error("Signup error:", err);
            if (err.code === 'auth/email-already-in-use') {
                setError('This email is already in use. Try logging in instead.');
            } else if (err.code === 'auth/invalid-email') {
                setError('Please provide a valid email address.');
            } else if (err.code === 'auth/weak-password') {
                setError('Password is too weak. Please use a stronger one.');
            } else if (err.code === 'auth/network-request-failed') {
                setError('Network error. Check your connection and try again.');
            } else {
                setError('Failed to create an account. ' + (err.message || 'Please try again.'));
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
                    <p className="auth-subtitle">Create your account</p>
                </div>

                {error && <div className="auth-error-message">{error}</div>}

                <form onSubmit={handleSignup} className="auth-form">
                    <Input
                        label="Name"
                        placeholder="Your Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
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

                    {/* Password Strength Indicator */}
                    <div className="password-strength-container">
                        <div className="strength-bar-bg">
                            <div 
                                className="strength-bar-fill" 
                                style={{ 
                                    width: `${(strengthScore / 5) * 100}%`,
                                    backgroundColor: getStrengthColor()
                                }} 
                            />
                        </div>
                        <p className="strength-text">
                            Password Strength: {strengthScore <= 2 ? 'Weak' : strengthScore <= 4 ? 'Medium' : 'Strong'}
                        </p>
                        
                        <ul className="validation-list">
                            <li className={validations.length ? 'valid' : ''}>
                                {validations.length ? <CheckCircle2 size={12} /> : <XCircle size={12} />} 8+ Characters
                            </li>
                            <li className={validations.uppercase ? 'valid' : ''}>
                                {validations.uppercase ? <CheckCircle2 size={12} /> : <XCircle size={12} />} One Uppercase
                            </li>
                            <li className={validations.number ? 'valid' : ''}>
                                {validations.number ? <CheckCircle2 size={12} /> : <XCircle size={12} />} One Number
                            </li>
                            <li className={validations.special ? 'valid' : ''}>
                                {validations.special ? <CheckCircle2 size={12} /> : <XCircle size={12} />} One Special (!@#)
                            </li>
                        </ul>
                    </div>

                    <Button type="submit" variant="primary" disabled={loading || !isPasswordStrong}>
                        {loading ? 'Creating Account...' : 'Sign Up'}
                    </Button>
                </form>

                <div className="divider">
                    <span>or</span>
                </div>

                <div className="auth-footer">
                    <span className="text-secondary">Already have an account? </span>
                    <Link to="/login" className="link-text">Log in</Link>
                </div>
            </div>
        </div>
    );
};

export default Signup;
