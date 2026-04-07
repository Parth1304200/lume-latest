import React, { useState } from 'react';
import { X, Check, ShieldCheck, Zap, BarChart2, FileText, Clock, AlertCircle } from 'lucide-react';
import { db } from '../../firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import './UpgradeModal.css';

const UpgradeModal = ({ isOpen, onClose }) => {
    const { currentUser, userProfile } = useAuth();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [utr, setUtr] = useState('');
    const [step, setStep] = useState(1); // 1: Plans, 2: Payment, 3: UTR, 4: Confirmation

    if (!isOpen) return null;

    const upiId = 'ptyagi1444-1@oksbi';
    const amount = 299;
    const upiUri = `upi://pay?pa=${upiId}&pn=Lume&am=${amount}&cu=INR&tn=Lume%20Pro%20Subscription`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiUri)}`;

    const handleSubmitUTR = async (e) => {
        e.preventDefault();
        if (!currentUser || !utr.trim()) return;
        setIsSubmitting(true);
        try {
            const requestRef = doc(db, 'paymentRequests', currentUser.uid);
            await setDoc(requestRef, {
                userId: currentUser.uid,
                email: currentUser.email,
                name: userProfile?.name || currentUser.displayName,
                amount: amount,
                utr: utr.trim(),
                timestamp: serverTimestamp(),
                status: 'pending',
                upiIdUsed: upiId
            });
            setStep(4);
        } catch (error) {
            console.error("Error fetching payment requests:", error);
            if (error.code === 'resource-exhausted') {
                alert("Firebase Quota Exceeded! Please upgrade your Firebase plan or wait 24 hours for the free limit to reset.");
            } else {
                alert("Error loading requests. Check console for details.");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const benefits = [
        { icon: ShieldCheck, text: "Unlimited Notes & Notebooks" },
        { icon: Zap, text: "Unlimited AI Assistant usage" },
        { icon: FileText, text: "Unlimited Mock Tests" },
        { icon: BarChart2, text: "Advanced Performance Analytics" },
        { icon: Clock, text: "Priority AI Response Time" },
        { icon: AlertCircle, text: "Full History of Tests & Progress" }
    ];

    return (
        <div className="upgrade-modal-overlay" onClick={onClose}>
            <div className="upgrade-modal-content" onClick={e => e.stopPropagation()}>
                <button className="upgrade-modal-close" onClick={onClose}>
                    <X size={20} />
                </button>

                {step === 1 && (
                    <div className="plans-step">
                        <div className="upgrade-header">
                            <h2 className="upgrade-title">Level Up with <span className="pro-gradient">Lume Pro</span></h2>
                            <p className="upgrade-subtitle">Everything you need to master your studies.</p>
                        </div>

                        <div className="benefits-list">
                            {benefits.map((b, i) => (
                                <div key={i} className="benefit-item">
                                    <div className="benefit-icon">
                                        <b.icon size={18} />
                                    </div>
                                    <span className="benefit-text">{b.text}</span>
                                </div>
                            ))}
                        </div>

                        <div className="price-tag">
                            <span className="currency">₹</span>
                            <span className="amount">299</span>
                            <span className="period">/month</span>
                        </div>

                        <button className="upgrade-btn-primary" onClick={() => setStep(2)}>
                            Upgrade Now
                        </button>
                    </div>
                )}

                {step === 2 && (
                    <div className="payment-step">
                        <div className="upgrade-header">
                            <h2 className="upgrade-title">Scan to Pay</h2>
                            <p className="upgrade-subtitle">Pay using any UPI app (GPay, PhonePe, Paytm, etc.)</p>
                        </div>

                        <div className="qr-container">
                            <img src={qrUrl} alt="UPI QR Code" className="payment-qr" />
                        </div>

                        <div className="payment-details">
                            <div className="upi-id-box">
                                <span className="label">UPI ID:</span>
                                <span className="upi-value">{upiId}</span>
                            </div>
                            <div className="amount-box">
                                <span className="label">Amount:</span>
                                <span className="amount-value">₹{amount}</span>
                            </div>
                        </div>

                        <div className="payment-instructions">
                            <p>1. Open your UPI app</p>
                            <p>2. Scan the QR code or enter UPI ID</p>
                            <p>3. Complete the payment of ₹{amount}</p>
                            <p>4. Once successful, click below</p>
                        </div>

                        <button 
                            className="upgrade-btn-primary" 
                            onClick={() => setStep(3)}
                        >
                            I have paid
                        </button>
                        
                        <button className="back-btn" onClick={() => setStep(1)}>
                            Back
                        </button>
                    </div>
                )}

                {step === 3 && (
                    <div className="utr-step">
                        <div className="upgrade-header">
                            <h2 className="upgrade-title">Verification Code</h2>
                            <p className="upgrade-subtitle">Please enter your 12-digit UTR/Reference number from your bank app.</p>
                        </div>

                        <form onSubmit={handleSubmitUTR} className="utr-form">
                            <div className="utr-input-container">
                                <FileText className="utr-icon" size={20} />
                                <input 
                                    type="text" 
                                    placeholder="Enter 12-digit UTR number" 
                                    required
                                    value={utr}
                                    onChange={(e) => setUtr(e.target.value.replace(/[^0-9]/g, '').slice(0, 12))}
                                    className="utr-input"
                                />
                            </div>
                            <p className="utr-hint">Must be exactly 12 digits (Numbers only).</p>

                            <button 
                                type="submit"
                                className="upgrade-btn-primary" 
                                disabled={isSubmitting || utr.length !== 12}
                            >
                                {isSubmitting ? 'Verifying...' : 'Submit Verification'}
                            </button>
                        </form>
                        
                        <button className="back-btn" onClick={() => setStep(2)}>
                            Back
                        </button>
                    </div>
                )}

                {step === 4 && (
                    <div className="confirmation-step">
                        <div className="success-icon-container">
                            <Check size={48} className="success-icon" />
                        </div>
                        <h2 className="upgrade-title">Request Received!</h2>
                        <p className="upgrade-subtitle">
                            We've received your payment request. Our team will verify it within 12-24 hours and upgrade your account to Pro.
                        </p>
                        <div className="pending-badge">Status: Verification Pending</div>
                        <button className="upgrade-btn-primary" onClick={onClose}>
                            Back to Dashboard
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default UpgradeModal;
