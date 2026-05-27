/**
 * VTUNotes Global Navbar Authentication System (v4 - Profile Gate)
 */
import { auth, db } from './firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

function initAuth() {
    // Check for elements frequently until found (robustness for slower loads)
    const checkInterval = setInterval(() => {
        const authBtn = document.getElementById('auth-nav-item');
        const profileNav = document.getElementById('user-profile-nav');
        if (authBtn || profileNav) {
            clearInterval(checkInterval);
            runAuthObserver();
            setupClickHandlers();
        }
    }, 100);

    function runAuthObserver() {
        onAuthStateChanged(auth, async (user) => {
            const authNavItem = document.getElementById('auth-nav-item');
            const userProfileNav = document.getElementById('user-profile-nav');

            if (user) {
                // User is logged in
                if (authNavItem) authNavItem.style.display = 'none';
                if (userProfileNav) {
                    userProfileNav.style.display = 'flex';

                    const navAvatar = document.getElementById('nav-avatar');
                    const navName = document.getElementById('nav-user-name');
                    const navEmail = document.getElementById('nav-user-email');

                    // Instant placeholder
                    if (navAvatar) navAvatar.src = user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName || 'User'}&background=6366f1&color=fff`;
                    if (navName) navName.innerText = user.displayName || 'Student';
                    if (navEmail) navEmail.innerText = user.email;

                    // Fetch Profile & Gate Check
                    try {
                        const userDoc = await getDoc(doc(db, "users", user.uid));
                        if (userDoc.exists()) {
                            const data = userDoc.data();
                            if (navName) navName.innerText = data.name || user.displayName;

                            // CONSISTENT CHECK: Only USN is strictly required for entry.
                            const isProfileComplete = !!data.usn;

                            // If user is on dashboard and profile is incomplete, redirect
                            if (!isProfileComplete && window.location.pathname.includes('/dashboard/')) {
                                window.location.href = '/auth/profile.html';
                            }
                        } else {
                            // Document missing entirely, redirect if on board
                            if (window.location.pathname.includes('/dashboard/')) {
                                window.location.href = '/auth/profile.html';
                            }
                        }
                    } catch (e) { console.error("Nav profile sync error:", e); }
                }
            } else {
                // User is logged out
                if (authNavItem) authNavItem.style.display = 'block';
                if (userProfileNav) {
                    userProfileNav.style.display = 'none';
                    userProfileNav.classList.remove('active');
                }

                // Protect dashboard
                if (window.location.pathname.includes('/dashboard/')) {
                    window.location.href = '/auth/login.html';
                }
            }
        });
    }

    function setupClickHandlers() {
        document.addEventListener('click', (e) => {
            const userProfileNav = document.getElementById('user-profile-nav');
            if (!userProfileNav) return;

            // Toggle dropdown
            if (e.target.closest('#user-profile-nav') && !e.target.closest('.profile-dropdown')) {
                userProfileNav.classList.toggle('active');
            } else if (!e.target.closest('#user-profile-nav')) {
                userProfileNav.classList.remove('active');
            }

            // Handle logout
            if (e.target.closest('#nav-logout')) {
                e.preventDefault();
                if (confirm('Are you sure you want to sign out?')) {
                    signOut(auth).then(() => window.location.href = '/');
                }
            }
        });
    }
}

initAuth();
