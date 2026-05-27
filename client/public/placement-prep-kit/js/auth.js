/**
 * VTUNotes Authentication Module (v2 - Integrated Flow)
 * Manages Login, Registration, and Google Sign-In with Firestore Profile Logic
 */
import { auth, db } from './firebase-config.js';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const googleProvider = new GoogleAuthProvider();

// Google Sign-In Handler
export const handleGoogleLogin = async () => {
    try {
        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;

        // Initial user creation check
        const userDoc = await getDoc(doc(db, "users", user.uid));

        if (!userDoc.exists()) {
            // New user, create initial record with basic info from Google
            await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                name: user.displayName,
                email: user.email,
                photoURL: user.photoURL,
                createdAt: serverTimestamp(),
                profileComplete: false
            });
            window.location.href = '/auth/profile.html';
        } else {
            const data = userDoc.data();
            // Check if mandatory academic fields exist
            if (!data.usn || !data.branch || !data.semester) {
                window.location.href = '/auth/profile.html';
            } else {
                window.location.href = '/dashboard/';
            }
        }
    } catch (error) {
        console.error("Google login error:", error);
        throw error;
    }
};

// Email/Password Login
export const handleEmailLogin = async (email, password) => {
    try {
        const result = await signInWithEmailAndPassword(auth, email, password);
        const user = result.user;

        // Check profile status
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (!userDoc.exists() || !userDoc.data().profileComplete) {
            window.location.href = '/auth/profile.html';
        } else {
            window.location.href = '/dashboard/';
        }
    } catch (error) {
        console.error("Email login error:", error);
        throw error;
    }
};

// Account Status Observer (Optional: Global Redirects)
onAuthStateChanged(auth, (user) => {
    if (user && window.location.pathname.includes('/auth/login.html')) {
        window.location.href = '/dashboard/';
    }
});
