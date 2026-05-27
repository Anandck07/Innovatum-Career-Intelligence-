/**
 * VTUNotes Profile Completion Logic
 * Handles user metadata collection and sync with Firestore
 */
import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const profileForm = document.getElementById('profile-form');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

function showToast(message, isError = true) {
    toastMessage.innerText = message;
    toast.classList.remove('hidden', 'text-red-400', 'text-green-400');
    toast.classList.add(isError ? 'text-red-400' : 'text-green-400');
    toast.style.display = 'flex';
    setTimeout(() => toast.style.display = 'none', 3000);
}

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = '/auth/login.html';
        return;
    }

    // Auto-fill available data
    document.getElementById('fullname').value = user.displayName || '';
    document.getElementById('email').value = user.email || '';

    // Check if profile already complete
    try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
            const data = userDoc.data();
            // CONSISTENT CHECK: Only USN is strictly required for entry.
            if (data.usn) {
                window.location.href = '/dashboard/';
            }
        }
    } catch (e) {
        console.error("Profile check error:", e);
    }
});

profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById('submit-btn');
    const originalText = submitBtn.innerHTML;

    // Set loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

    const user = auth.currentUser;
    if (!user) return;

    const profileData = {
        uid: user.uid,
        name: document.getElementById('fullname').value,
        email: user.email,
        usn: document.getElementById('usn').value.toUpperCase(),
        course: document.getElementById('course').value,
        branch: document.getElementById('branch').value,
        semester: document.getElementById('semester').value,
        photoURL: user.photoURL || `https://ui-avatars.com/api/?name=${document.getElementById('fullname').value}&background=6366f1&color=fff`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        profileComplete: true
    };

    try {
        await setDoc(doc(db, "users", user.uid), profileData, { merge: true });
        showToast("Profile updated successfully!", false);

        // Brief delay for user to see success
        setTimeout(() => {
            window.location.href = '/dashboard/';
        }, 1000);
    } catch (e) {
        console.error("Profile save error:", e);
        showToast("Failed to save profile. Please try again.");
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
});
