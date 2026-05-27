/**
 * VTUNotes GPA Vault Module (v2 - Production Ready)
 * Data-driven academic performance tracking with Chart.js integration
 */
import { db } from './firebase-config.js';
import { collection, doc, getDocs, setDoc, deleteDoc, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

let performanceChart = null;

export async function initGpaVault(uid) {
    const tableBody = document.getElementById('gpa-table-body');
    const cgpaDisplay = document.getElementById('cgpa-display');
    const percentageDisplay = document.getElementById('percentage-display');
    const semCountVault = document.getElementById('sem-count-vault');
    const semCountWidget = document.getElementById('sem-count-widget');
    const gpaAverageWidget = document.getElementById('gpa-average');
    const progressRing = document.getElementById('cgpa-progress-ring');

    const gradePoints = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'F': 0 };

    async function loadResults() {
        tableBody.innerHTML = '<tr><td colspan="4" class="py-8 text-center text-slate-500 animate-pulse">Synchronizing academic data...</td></tr>';

        try {
            const resultRef = collection(db, "users", uid, "results");
            const q = query(resultRef, orderBy("semester", "asc"));
            const snapshot = await getDocs(q);

            tableBody.innerHTML = '';

            if (snapshot.empty) {
                tableBody.innerHTML = '<tr><td colspan="4" class="py-12 text-center text-slate-500 italic">No academic records found. Add your first semester result to start tracking.</td></tr>';
                updateUI(0, 0, []);
                return;
            }

            let totalWeightedPoints = 0;
            let totalCredits = 0;
            let resultsData = [];

            snapshot.forEach(docSnap => {
                const res = docSnap.data();
                resultsData.push(res);

                const tr = document.createElement('tr');
                tr.className = 'border-b border-white/5 hover:bg-white/5 transition-all group';
                tr.innerHTML = `
                    <td class="py-5 pr-4">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 text-xs font-bold border border-indigo-500/20">${res.semester}</div>
                            <span class="font-bold text-slate-200">Semester ${res.semester}</span>
                        </div>
                    </td>
                    <td class="py-5 pr-4 font-black text-indigo-400 text-lg">${Number(res.sgpa).toFixed(2)}</td>
                    <td class="py-5 pr-4 text-slate-400 font-bold">${res.totalCredits || 0} Credits</td>
                    <td class="py-5 text-right">
                        <button class="delete-res-btn w-10 h-10 rounded-xl bg-red-400/5 hover:bg-red-500/20 text-red-400/30 hover:text-red-400 transition-all" data-sem="${res.semester}">
                            <i class="fas fa-trash-alt text-xs"></i>
                        </button>
                    </td>
                `;
                tableBody.appendChild(tr);

                totalWeightedPoints += Number(res.sgpaRaw || res.sgpa) * Number(res.totalCredits);
                totalCredits += Number(res.totalCredits);
            });

            const cgpa = totalCredits > 0 ? totalWeightedPoints / totalCredits : 0;
            updateUI(cgpa, resultsData.length, resultsData);

            // Handle deletions
            tableBody.querySelectorAll('.delete-res-btn').forEach(btn => {
                btn.onclick = async () => {
                    const sem = btn.dataset.sem;
                    if (confirm(`Permanentely erase Semester ${sem} results?`)) {
                        await deleteDoc(doc(db, "users", uid, "results", sem));
                        window.showToast(`Semester ${sem} removed`, 'success');
                        loadResults();
                    }
                };
            });

        } catch (e) {
            console.error("Vault load error:", e);
            tableBody.innerHTML = '<tr><td colspan="4" class="py-4 text-red-400 font-bold">Sync Error: Check connection</td></tr>';
        }
    }

    function updateUI(cgpa, count, data) {
        const val = cgpa.toFixed(2);
        cgpaDisplay.innerText = val;
        gpaAverageWidget.innerText = val;
        semCountVault.innerText = count;
        semCountWidget.innerText = count;

        // Percentage Formula: CGPA * 10 (2021/22/25 Scheme)
        const percentage = cgpa > 0 ? cgpa * 10 : 0;
        percentageDisplay.innerText = `${percentage.toFixed(1)}%`;

        // Progress Ring Calculation
        const circleLen = 364.4;
        const offset = circleLen - (cgpa / 10) * circleLen;
        progressRing.style.strokeDashoffset = offset;

        renderTrendChart(data);
    }

    function renderTrendChart(data) {
        const ctx = document.getElementById('performanceChart');
        if (!ctx) return;

        if (performanceChart) performanceChart.destroy();

        const labels = data.map(d => `Sem ${d.semester}`);
        const sgpas = data.map(d => d.sgpa);

        performanceChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'SGPA Trend',
                    data: sgpas,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: '#6366f1',
                    pointRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: {
                        min: 0, max: 10,
                        grid: { color: 'rgba(255,255,255,0.05)' },
                        ticks: { color: '#94a3b8' }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: '#94a3b8' }
                    }
                }
            }
        });
    }

    // Modal Manual Entry Submission
    const manualForm = document.getElementById('gpa-form');
    manualForm.onsubmit = async (e) => {
        e.preventDefault();
        const sem = document.getElementById('gpa-sem').value;
        const sgpa = document.getElementById('gpa-val').value;
        const credits = document.getElementById('gpa-credits').value;

        try {
            await setDoc(doc(db, "users", uid, "results", sem), {
                semester: Number(sem),
                sgpa: Number(sgpa),
                totalCredits: Number(credits),
                createdAt: new Date().toISOString()
            });

            window.toggleModal('gpa-modal');
            manualForm.reset();
            window.showToast(`Sem ${sem} saved`, 'success');
            loadResults();
        } catch (e) {
            window.showToast('Save failed', 'error');
        }
    };

    loadResults();
}
