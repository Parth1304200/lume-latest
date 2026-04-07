// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDKwANDBpc9_T4CBFKEPHXWReBj4hGmeSM",
    authDomain: "lumeee-7b0b1.firebaseapp.com",
    projectId: "lumeee-7b0b1",
    storageBucket: "lumeee-7b0b1.firebasestorage.app",
    messagingSenderId: "4712105703",
    appId: "1:4712105703:web:07f14c8336467ea9f7c442",
    measurementId: "G-D14JTZEK62"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const googleProvider = new GoogleAuthProvider();

export { auth, db, storage, googleProvider };
export default app;