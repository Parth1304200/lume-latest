import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import { db } from '../firebase';
import { collection, query, where, getDocs, doc, updateDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { Check, X, Clock, User, Mail, CreditCard, Hash, Loader2, AlertCircle } from 'lucide-react';
import './AdminPayments.css';

const AdminPayments = () => {
    const { userProfile, loading } = useAuth();
    const [requests, setRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);

    const isAdmin = userProfile?.role === 'admin' || userProfile?.email === 'ptyagi1443@gmail.com'; // User's preferred admin email

    const fetchRequests = async () => {
        setIsLoading(true);
        try {
            const q = query(
                collection(db, 'paymentRequests'),
                where('status', '==', 'pending')
            );
            const querySnapshot = await getDocs(q);
            const docs = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setRequests(docs);
        } catch (error) {
            console.error("Error fetching payment requests:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isAdmin) {
            fetchRequests();
        } else if (!loading) {
            setIsLoading(false);
        }
    }, [isAdmin, loading]);

    if (!loading && !isAdmin) {
        return (
            <div className="dashboard-layout">
                <Sidebar />
                <main className="main-content">
                    <Topbar />
                    <div className="admin-error-container">
                        <AlertCircle size={48} className="error-icon" />
                        <h1>Access Denied</h1>
                        <p>You do not have permission to view this page. If you are the admin, please ensure your role is set correctly in Firestore.</p>
                    </div>
                </main>
            </div>
        );
    }

    const handleApprove = async (requestId, userId) => {
        setProcessingId(requestId);
        try {
            // 1. Update payment request status
            await updateDoc(doc(db, 'paymentRequests', requestId), {
                status: 'approved',
                approvedAt: serverTimestamp()
            });

            // 2. Upgrade user to Pro
            await updateDoc(doc(db, 'users', userId), {
                subscriptionType: 'pro',
                upgradedAt: serverTimestamp()
            });

            // 3. Refresh list
            setRequests(prev => prev.filter(r => r.id !== requestId));
            alert("Payment approved and user upgraded to Pro!");
        } catch (error) {
            console.error("Approval failed:", error);
            alert("Failed to approve. Please try again.");
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (requestId) => {
        if (!window.confirm("Are you sure you want to reject this payment?")) return;
        setProcessingId(requestId);
        try {
            await updateDoc(doc(db, 'paymentRequests', requestId), {
                status: 'rejected',
                rejectedAt: serverTimestamp()
            });
            setRequests(prev => prev.filter(r => r.id !== requestId));
        } catch (error) {
            console.error("Rejection failed:", error);
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="main-content">
                <Topbar />
                <div className="admin-payments-container">
                    <div className="admin-header">
                        <h1>Payment Verifications</h1>
                        <p>Review and approve Lume Pro subscription requests.</p>
                    </div>

                    {isLoading ? (
                        <div className="admin-loader">
                            <Loader2 className="animate-spin" size={48} />
                            <p>Loading pending requests...</p>
                        </div>
                    ) : requests.length === 0 ? (
                        <div className="no-requests">
                            <div className="empty-icon-bg">
                                <Check size={40} className="text-secondary" />
                            </div>
                            <h3>All Caught Up!</h3>
                            <p>No pending payment verifications at the moment.</p>
                            <button className="refresh-btn" onClick={fetchRequests}>Refresh</button>
                        </div>
                    ) : (
                        <div className="requests-grid">
                            {requests.map((request) => (
                                <div key={request.id} className="request-card animate-fade-in">
                                    <div className="request-card-header">
                                        <div className="user-info">
                                            <div className="user-avatar">
                                                <User size={20} />
                                            </div>
                                            <div>
                                                <h3>{request.name || 'User'}</h3>
                                                <p><Mail size={12} /> {request.email}</p>
                                            </div>
                                        </div>
                                        <div className="pending-pill">
                                            <Clock size={14} /> Pending
                                        </div>
                                    </div>

                                    <div className="request-details">
                                        <div className="detail-item">
                                            <span className="label">Amount Paid</span>
                                            <span className="value text-secondary">₹{request.amount}</span>
                                        </div>
                                        <div className="detail-item">
                                            <span className="label">UTR / Reference No.</span>
                                            <span className="value utr-highlight">{request.utr}</span>
                                        </div>
                                        <div className="detail-item">
                                            <span className="label">Timestamp</span>
                                            <span className="value">{request.timestamp?.toDate().toLocaleString()}</span>
                                        </div>
                                    </div>

                                    <div className="request-actions">
                                        <button 
                                            className="approve-btn"
                                            onClick={() => handleApprove(request.id, request.userId)}
                                            disabled={processingId === request.id}
                                        >
                                            {processingId === request.id ? <Loader2 className="animate-spin" size={18} /> : <Check size={18} />}
                                            Approve
                                        </button>
                                        <button 
                                            className="reject-btn"
                                            onClick={() => handleReject(request.id)}
                                            disabled={processingId === request.id}
                                        >
                                            <X size={18} />
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default AdminPayments;
