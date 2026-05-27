/**
 * VTUNotes Saved Items Module
 * Manages bookmarking and retrieval of study resources
 */
import { db } from './firebase-config.js';
import { collection, query, where, getDocs, deleteDoc, doc, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

export async function initSavedItems(uid) {
    const grid = document.getElementById('saved-items-grid');
    const countEl = document.getElementById('notes-count');

    async function loadSaved() {
        grid.innerHTML = '<div class="skeleton h-48 rounded-[32px]"></div>'.repeat(3);
        try {
            const q = query(collection(db, "users", uid, "saved_items"));
            const snapshot = await getDocs(q);

            countEl.innerText = snapshot.size;
            grid.innerHTML = '';

            if (snapshot.empty) {
                grid.innerHTML = `
                    <div class="col-span-full py-20 text-center">
                        <div class="w-16 h-16 rounded-3xl bg-white/5 mx-auto mb-4 flex items-center justify-center text-slate-600">
                            <i class="fas fa-bookmark text-2xl"></i>
                        </div>
                        <p class="text-slate-500">No saved items found. Start bookmarking notes to see them here!</p>
                    </div>
                `;
                return;
            }

            snapshot.forEach(docSnap => {
                const item = docSnap.data();
                const card = document.createElement('div');
                card.className = 'card-glass p-6 rounded-[32px] flex flex-col justify-between group';
                card.innerHTML = `
                    <div>
                        <div class="flex items-center justify-between mb-4">
                            <span class="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/10">${item.type || 'PDF'}</span>
                        </div>
                        <h3 class="font-bold text-lg mb-1 group-hover:text-indigo-400 transition-colors">${item.title}</h3>
                        <p class="text-xs text-slate-500 uppercase font-bold tracking-widest">${item.subject}</p>
                    </div>
                    <div class="mt-6 flex gap-3">
                        <a href="${item.url}" target="_blank" class="flex-1 bg-white/5 hover:bg-white/10 py-3 rounded-xl text-xs font-bold text-center transition-all">Open Resource</a>
                        <button class="remove-btn w-12 h-12 rounded-xl bg-red-500/5 hover:bg-red-500/20 text-red-400/50 hover:text-red-400 border border-red-500/10 transition-all flex items-center justify-center" data-id="${docSnap.id}">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                `;
                grid.appendChild(card);
            });

            // Handle removal
            grid.querySelectorAll('.remove-btn').forEach(btn => {
                btn.onclick = async () => {
                    if (confirm('Remove this item from your saved list?')) {
                        const id = btn.dataset.id;
                        await deleteDoc(doc(db, `users/${uid}/saved_items`, id));
                        loadSaved();
                        window.showToast('Item removed', 'success');
                    }
                };
            });

        } catch (e) {
            console.error("Saved items load error:", e);
            grid.innerHTML = '<p class="text-red-400">Failed to load saved items.</p>';
        }
    }

    loadSaved();
}

// Global function to save items from any page
window.saveResource = async (uid, data) => {
    try {
        await addDoc(collection(db, `users/${uid}/saved_items`), {
            ...data,
            savedAt: serverTimestamp()
        });
        return true;
    } catch (e) {
        console.error("Save resource error:", e);
        return false;
    }
};
