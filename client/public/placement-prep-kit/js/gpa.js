/**
 * VTUNotes GPA Vault Module
 * Automated semester performance tracking and CGPA analytics
 */
import { db } from './firebase-config.js';
import { collection, query, where, getDocs, deleteDoc, doc, addDoc, serverTimestamp, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

export async function initGpaVault(uid) {
    const tableBody = document.getElementById('gpa-table-body');
    const cgpaDisplay = document.getElementById('cgpa-display');
    const semCount = document.getElementById('sem-count');
    const progressRing = document.getElementById('cgpa-progress-ring');
    const globalGpaAverage = document.getElementById('gpa-average');

    async function loadGpa() {
        tableBody.innerHTML = '<tr><td colspan="4" class="py-8 text-center text-slate-500">Syncing vault records...</td></tr>';
        try {
            const q = query(collection(db, "users", uid, "gpa_records"));
            const snapshot = await getDocs(q);

            tableBody.innerHTML = '';

            if (snapshot.empty) {
                tableBody.innerHTML = '<tr><td colspan="4" class="py-8 text-center text-slate-500 italic">No semester records in the vault.</td></tr>';
                renderCgpa(0, 0);
                return;
            }

            let totalWeightedGpa = 0;
            let totalCredits = 0;
            let count = 0;

            // Collect records to sort correctly
            const records = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            records.sort((a, b) => a.semester - b.semester);

            records.forEach(item => {
                const tr = document.createElement('tr');
                tr.className = 'border-b border-white/5 hover:bg-white/5 transition-all';
                tr.innerHTML = `
                    <td class="py-4 pr-4"><span class="px-3 py-1 bg-white/5 rounded-lg text-indigo-400 font-bold border border-white/5">SEM ${item.semester}</span></td>
                    <td class="py-4 pr-4 font-black text-white">${Number(item.sgpa).toFixed(2)}</td>
                    <td class="py-4 pr-4 text-slate-400 font-bold">${item.credits} Units</td>
                    <td class="py-4 text-right">
                        <button class="remove-gpa-btn p-3 bg-red-400/5 hover:bg-red-400/20 text-red-400/50 hover:text-red-400 rounded-xl transition-all" data-id="${item.id}">
                            <i class="fas fa-trash-alt text-xs"></i>
                        </button>
                    </td>
                `;
                tableBody.appendChild(tr);

                totalWeightedGpa += Number(item.sgpa) * Number(item.credits);
                totalCredits += Number(item.credits);
                count++;
            });

            const finalCgpa = totalCredits > 0 ? totalWeightedGpa / totalCredits : 0;
            renderCgpa(finalCgpa, count);

            // Gpa Removal
            tableBody.querySelectorAll('.remove-gpa-btn').forEach(btn => {
                btn.onclick = async () => {
                    if (confirm('Erase this record from the vault?')) {
                        await deleteDoc(doc(db, `users/${uid}/gpa_records`, btn.dataset.id));
                        loadGpa();
                        window.showToast('Record erased', 'success');
                    }
                };
            });

        } catch (e) {
            console.error("GPA load error:", e);
            tableBody.innerHTML = '<tr><td colspan="4" class="text-red-400 py-4">Vault synchronization failure.</td></tr>';
        }
    }

    function renderCgpa(cgpa, count) {
        cgpaDisplay.innerText = cgpa.toFixed(2);
        semCount.innerText = count;
        globalGpaAverage.innerText = cgpa.toFixed(2);

        // Update progress ring: circumference = 2 * PI * R (R=58) => ~364.42
        const circleLen = 364.42;
        const dashOffset = circleLen - (cgpa / 10) * circleLen;
        progressRing.style.strokeDasharray = `${circleLen} ${circleLen}`;
        progressRing.style.strokeDashoffset = dashOffset;
    }

    // Modal save logic
    const gpaForm = document.getElementById('gpa-form');
    gpaForm.onsubmit = async (e) => {
        e.preventDefault();
        const saveBtn = gpaForm.querySelector('button[type=submit]');
        const originalText = saveBtn.innerHTML;

        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Syncing...';

        try {
            await addDoc(collection(db, `users/${uid}/gpa_records`), {
                semester: Number(document.getElementById('gpa-sem').value),
                sgpa: Number(document.getElementById('gpa-val').value),
                credits: Number(document.getElementById('gpa-credits').value),
                createdAt: serverTimestamp()
            });

            window.toggleModal('gpa-modal');
            gpaForm.reset();
            loadGpa();
            window.showToast('Result added to vault', 'success');
        } catch (e) {
            console.error("Save GPA error:", e);
            window.showToast('Vault sync error', 'error');
        } finally {
            saveBtn.disabled = false;
            saveBtn.innerHTML = originalText;
        }
    };

    loadGpa();
}
