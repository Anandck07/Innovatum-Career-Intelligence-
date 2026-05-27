/**
 * VTUNotes Bookmark Page Module
 * Handles saving/removing current page from dashboard or local storage
 * Supports multiple sync-state buttons on the same page
 */
import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { collection, addDoc, query, where, getDocs, deleteDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { UI } from './ui-utils.js';

let currentUser = null;
const url = window.location.pathname;
const registeredButtons = new Set();
let currentPageData = {};

export function initBookmarking(buttonId, pageData = {}) {
    const saveBtn = document.getElementById(buttonId);
    if (!saveBtn) return;
    
    registeredButtons.add(saveBtn);
    currentPageData = { ...currentPageData, ...pageData };

    // Initialization (only once for the observer)
    if (registeredButtons.size === 1) {
        onAuthStateChanged(auth, (user) => {
            currentUser = user;
            checkAllButtons();
        });
    } else {
        // If already initialized, just check this button
        checkAllButtons();
    }

    saveBtn.addEventListener('click', async () => {
        const data = {
            title: currentPageData.title || document.title.split('|')[0].trim(),
            subject: currentPageData.subject || "General",
            url: url,
            type: "Page",
            savedAt: Date.now(),
            ...currentPageData
        };

        if (currentUser) {
            try {
                const q = query(collection(db, "users", currentUser.uid, "saved_items"), where("url", "==", url));
                const snap = await getDocs(q);
                if (!snap.empty) {
                    const deletePromises = [];
                    snap.forEach(d => deletePromises.push(deleteDoc(doc(db, "users", currentUser.uid, "saved_items", d.id))));
                    await Promise.all(deletePromises);
                    UI.showToast("Removed from dashboard", "info");
                    updateAllUIs(false);
                } else {
                    await addDoc(collection(db, "users", currentUser.uid, "saved_items"), {
                        ...data,
                        savedAt: serverTimestamp()
                    });
                    UI.showToast("Saved to dashboard", "success");
                    updateAllUIs(true);
                }
            } catch (e) {
                console.error("Save error:", e);
                UI.showToast("Sync error. Try again.", "error");
            }
        } else {
            let localSaved = JSON.parse(localStorage.getItem('vtunotes_saved_pages') || '[]');
            const exists = localSaved.findIndex(p => p.url === url);
            if (exists > -1) {
                localSaved.splice(exists, 1);
                UI.showToast("Removed from local storage", "info");
                updateAllUIs(false);
            } else {
                localSaved.push(data);
                UI.showToast("Saved locally (Login to sync)", "success");
                updateAllUIs(true);
            }
            localStorage.setItem('vtunotes_saved_pages', JSON.stringify(localSaved));
        }
    });
}

async function checkAllButtons() {
    let isSaved = false;
    if (currentUser) {
        try {
            const q = query(collection(db, "users", currentUser.uid, "saved_items"), where("url", "==", url));
            const snap = await getDocs(q);
            isSaved = !snap.empty;
        } catch (e) { console.error("Error checking cloud saved:", e); }
    } else {
        const localSaved = JSON.parse(localStorage.getItem('vtunotes_saved_pages') || '[]');
        isSaved = localSaved.some(p => p.url === url);
    }
    updateAllUIs(isSaved);
}

function updateAllUIs(isSaved) {
    registeredButtons.forEach(btn => {
        const isSmall = btn.id === 'savePageBtnTop';
        if (isSaved) {
            btn.innerHTML = `<i class="fas fa-bookmark"></i> ${isSmall ? 'Saved' : 'Saved Page'}`;
            btn.classList.add('saved');
        } else {
            btn.innerHTML = `<i class="far fa-bookmark"></i> ${isSmall ? 'Save' : 'Save Page'}`;
            btn.classList.remove('saved');
        }
    });
}
