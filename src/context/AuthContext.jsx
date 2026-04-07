import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged,
    signInWithPopup,
    updateProfile,
    updateEmail,
    setPersistence,
    browserLocalPersistence
} from 'firebase/auth';
import { doc, setDoc, getDoc, onSnapshot, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    // Track User Activity (Non-blocking)
    const logActivity = (uid, action) => {
        try {
            const activityRef = doc(db, 'users', uid, 'activity', Date.now().toString());
            setDoc(activityRef, {
                action,
                timestamp: serverTimestamp()
            }).catch(e => console.error("Activity logging failed", e));
        } catch (e) {
            console.error("Activity logging failed", e);
        }
    };

    // Initialize Auth Persistence (Fast login)
    useEffect(() => {
        setPersistence(auth, browserLocalPersistence)
            .catch(err => console.error("Persistence error", err));
    }, []);

    // Sign up with Email/Password
    const signup = async (email, password, name) => {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Update profile in Firebase Auth
        await updateProfile(user, { displayName: name });

        const profileData = {
            uid: user.uid,
            name: name,
            email: email,
            bio: '',
            provider: 'email',
            createdAt: serverTimestamp(),
            subscriptionType: 'free',
            role: email === 'ptyagi1443@gmail.com' ? 'admin' : 'user', // Set admin role for specified email
            paymentStatus: 'none',
            aiUsageCount: 0,
            mockTestCount: 0,
            notesCount: 0,
            lastAiUsageReset: serverTimestamp()
        };

        // Save metadata to Firestore (Non-critical, don't block login if possible)
        try {
            await setDoc(doc(db, 'users', user.uid), profileData);
            logActivity(user.uid, 'Account created with email');
        } catch (e) {
            console.error("Profile creation error", e);
        }

        return user;
    };

    // Login with Email/Password
    const login = async (email, password) => {
        const result = await signInWithEmailAndPassword(auth, email, password);
        logActivity(result.user.uid, 'Logged in with email');
        return result;
    };

    // Sign in with Google
    const googleSignIn = async () => {
        try {
            const result = await signInWithPopup(auth, googleProvider);
            const user = result.user;

            // Non-blocking Firestore check/update
            const handleGoogleProfile = async () => {
                try {
                    const userRef = doc(db, 'users', user.uid);
                    const userSnap = await getDoc(userRef);

                    if (!userSnap.exists()) {
                        await setDoc(userRef, {
                            uid: user.uid,
                            name: user.displayName,
                            email: user.email,
                            bio: '',
                            provider: 'google',
                            createdAt: serverTimestamp(),
                            photoURL: user.photoURL,
                            subscriptionType: 'free',
                            paymentStatus: 'none',
                            aiUsageCount: 0,
                            mockTestCount: 0,
                            notesCount: 0,
                            lastAiUsageReset: serverTimestamp()
                        });
                        logActivity(user.uid, 'Account created with Google');
                    } else {
                        logActivity(user.uid, 'Logged in with Google');
                    }
                } catch (e) {
                    console.error("Google profile handling failed", e);
                }
            };

            handleGoogleProfile();
            return user;
        } catch (error) {
            console.error("Google Sign-in Error:", error.code, error.message);
            throw error;
        }
    };

    // Update User Profile
    const updateUserProfile = async (data) => {
        if (!currentUser) return;
        
        const userRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userRef, data);

        // Also update Firebase Auth profile if name changed
        if (data.name) {
            await updateProfile(auth.currentUser, { displayName: data.name });
        }
    };

    // Logout
    const logout = async () => {
        if (currentUser) {
            logActivity(currentUser.uid, 'Logged out');
        }
        return signOut(auth);
    };

    // Monitor Auth State
    useEffect(() => {
        let unsubscribeProfile = null;

        const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
            setCurrentUser(user);
            setLoading(false); // Resolve loading as fast as possible
            
            if (user) {
                // Listen to profile changes in background
                unsubscribeProfile = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        setUserProfile(data);
                        
                        // Check if AI usage needs reset (daily)
                        const now = new Date();
                        const lastReset = data.lastAiUsageReset?.toDate?.() || new Date(0);
                        if (now.toDateString() !== lastReset.toDateString()) {
                            updateDoc(doc(db, 'users', user.uid), {
                                aiUsageCount: 0,
                                lastAiUsageReset: serverTimestamp()
                            }).catch(err => console.error("Reset AI usage failed", err));
                        }
                    }
                });
            } else {
                setUserProfile(null);
                if (unsubscribeProfile) unsubscribeProfile();
            }
        });

        return () => {
            unsubscribeAuth();
            if (unsubscribeProfile) unsubscribeProfile();
        };
    }, []);

    const value = {
        currentUser,
        userProfile,
        signup,
        login,
        googleSignIn,
        logout,
        updateUserProfile,
        logActivity,
        loading
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};


