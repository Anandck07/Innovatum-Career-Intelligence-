/**
 * VTUNotes Account Settings Module
 * Profile updates and credential management
 */
import { auth, db } from './firebase-config.js';
import { updateProfile, updatePassword } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

export async function initSettings(uid, userData) {
    const form = document.getElementById('settings-profile-form');
    const avatarImg = document.getElementById('settings-view-avatar');
    const avatarName = document.getElementById('settings-view-name');
    const avatarEmail = document.getElementById('settings-view-email');
    const passBtn = document.getElementById('change-pass-btn');

    // Populate current data
    document.getElementById('settings-name').value = userData.name || '';
    document.getElementById('settings-usn').value = userData.usn || '';
    document.getElementById('settings-branch').value = userData.branch || 'CSE';
    document.getElementById('settings-semester').value = userData.semester || '1';

    avatarImg.src = userData.photoURL || `https://ui-avatars.com/api/?name=${userData.name}&background=6366f1&color=fff`;
    avatarName.innerText = userData.name || 'Student';
    avatarEmail.innerText = userData.email || 'email@vtunotes.org';

    form.onsubmit = async (e) => {
        e.preventDefault();
        const submitBtn = form.querySelector('button[type=submit]');
        const originalText = submitBtn.innerText;

        submitBtn.disabled = true;
        submitBtn.innerText = 'Updating Profile...';

        const updatedData = {
            name: document.getElementById('settings-name').value,
            usn: document.getElementById('settings-usn').value.toUpperCase(),
            branch: document.getElementById('settings-branch').value,
            semester: document.getElementById('settings-semester').value,
            updatedAt: serverTimestamp()
        };

        try {
            // Update Firestore Profile
            await setDoc(doc(db, "users", uid), updatedData, { merge: true });

            // Sync with Firebase Auth
            await updateProfile(auth.currentUser, { displayName: updatedData.name });

            window.showToast('Profile updated successfully!', 'success');

            // Refresh local UI elements
            avatarName.innerText = updatedData.name;
            document.getElementById('user-name').innerText = updatedData.name;
        } catch (err) {
            console.error("Profile update error:", err);
            window.showToast('Failed to update profile', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerText = originalText;
        }
    };

    // Change Password
    passBtn.onclick = async () => {
        const newPass = prompt("Enter new password (min 6 chars):");
        if (newPass && newPass.length >= 6) {
            try {
                await updatePassword(auth.currentUser, newPass);
                window.showToast('Password updated!', 'success');
            } catch (err) {
                console.error("Password change error:", err);
                window.showToast('Password update failed. Security requires recent login.', 'error');
            }
        }
    };

    // Avatar Upload Placeholder (Requires Firebase Storage for real use)
    document.getElementById('avatar-upload').onchange = (e) => {
        window.showToast('Image server sync coming soon. For now, use Gravatar.', 'info');
    };
}
