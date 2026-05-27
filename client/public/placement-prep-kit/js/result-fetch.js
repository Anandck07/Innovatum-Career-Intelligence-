/**
 * VTUNotes Result Fetch System
 * Handles automated result syncing and manual subject-wise entry fallback
 */
import { db } from './firebase-config.js';
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

function normalizeUsn(value) {
    return String(value || '').trim().toUpperCase();
}

export function initResultFetch(uid, initialOwnerUsn = null) {
    const fetchForm = document.getElementById('fetch-form');
    const fetchStatus = document.getElementById('fetch-status');
    const fetchBtn = document.getElementById('fetch-btn');
    let ownerUsnPromise = null;

    async function getOwnerUsn() {
        if (initialOwnerUsn) return normalizeUsn(initialOwnerUsn);
        if (!uid || uid === 'public_session') return '';
        if (!ownerUsnPromise) {
            ownerUsnPromise = getDoc(doc(db, 'users', uid))
                .then((userDoc) => normalizeUsn(userDoc.exists() ? userDoc.data()?.usn : ''))
                .catch(() => '');
        }
        return ownerUsnPromise;
    }

    fetchForm.onsubmit = async (e) => {
        e.preventDefault();
        const usn = normalizeUsn(document.getElementById('fetch-usn').value);
        const sem = document.getElementById('fetch-sem').value;

        // Visual Feedback
        fetchBtn.disabled = true;
        fetchStatus.classList.remove('hidden');

        // Simulating VTU Scraper Connection
        // NOTE: Production scraping requires a backend proxy due to VTU site Captchas/CORS.
        // For this demo, we simulate a 2-second extraction process.

        setTimeout(async () => {
            try {
                const ownerUsn = await getOwnerUsn();
                const isOwnerResult = Boolean(ownerUsn) && ownerUsn === usn;

                // Mock extracted data for demonstration
                // In a real production environment, this would be a fetch() call to a serverless function
                const mockResult = {
                    semester: Number(sem),
                    sgpa: (Math.random() * (9 - 7) + 7).toFixed(2), // Random SGPA between 7-9
                    totalCredits: 20,
                    subjects: ["Subject 1", "Subject 2", "Subject 3"],
                    createdAt: new Date().toISOString()
                };

                if (isOwnerResult) {
                    await setDoc(doc(db, "users", uid, "results", sem), mockResult);
                }

                window.showToast(
                    isOwnerResult
                        ? `Results for Sem ${sem} synced!`
                        : `Results for Sem ${sem} loaded without dashboard save.`,
                    'success'
                );
                window.toggleModal('fetch-modal');
                fetchStatus.classList.add('hidden');
                fetchBtn.disabled = false;

                // Refresh the vault
                if (window.location.hash === '#gpa') {
                    window.location.reload();
                }

            } catch (e) {
                window.showToast('Sync error. Try manual entry.', 'error');
                fetchStatus.classList.add('hidden');
                fetchBtn.disabled = false;
            }
        }, 2000);
    };
}
