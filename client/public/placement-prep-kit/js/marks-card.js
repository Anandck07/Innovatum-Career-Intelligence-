/**
 * VTUNotes Marks Card Official Rendering System
 * High-fidelity academic result sheets and PDF management
 */
import { db } from './firebase-config.js';
import { doc, getDoc, collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { generateMarksCardPdf } from './pdf-generator.js';

export async function initMarksCardSystem(uid, userData) {
    const semTabs = document.querySelectorAll('.sem-tab');
    const displayArea = document.getElementById('active-marks-card');
    const downloadBtn = document.getElementById('download-marks-card');

    // Result Map for O(1) tab switching
    let resultMap = new Map();
    let currentActiveSem = null;

    async function loadAllResults() {
        try {
            const resultsRef = collection(db, "users", uid, "results");
            const q = query(resultsRef, orderBy("semester", "asc"));
            const snapshot = await getDocs(q);

            snapshot.forEach(docSnap => {
                const res = docSnap.data();
                resultMap.set(res.semester.toString(), res);
            });

            // If empty, show instructions
            if (resultMap.size === 0) {
                displayArea.innerHTML = `
                    <div class="text-center py-20 text-slate-400">
                        <i class="fas fa-database mb-4 text-4xl block opacity-20"></i>
                        <p class="font-bold uppercase tracking-widest text-[10px]">No results synced. Please use the fetcher to load your records.</p>
                    </div>
                 `;
                return;
            }

            // Click the first available semester
            const availableSems = [...resultMap.keys()].sort((a, b) => a - b);
            const firstSem = availableSems[0];
            const activeBtn = document.querySelector(`.sem-tab[data-sem="${firstSem}"]`);
            if (activeBtn) activeBtn.click();

        } catch (e) {
            console.error("Vault UI Sync Error:", e);
        }
    }

    semTabs.forEach(tab => {
        tab.onclick = () => {
            const sem = tab.dataset.sem;

            // UI Toggle
            semTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const data = resultMap.get(sem);
            if (data) {
                currentActiveSem = sem;
                renderOfficialTranscript(data, userData);
            } else {
                currentActiveSem = null;
                displayArea.innerHTML = `
                   <div class="text-center py-20">
                        <div class="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-300 mx-auto mb-4 border border-slate-100">
                             <i class="fas fa-lock text-2xl"></i>
                        </div>
                        <p class="text-slate-400 font-bold uppercase tracking-widest text-[10px]">No result data fetched for Sem ${sem}</p>
                   </div>
                `;
            }
        };
    });

    if (downloadBtn) {
        downloadBtn.onclick = async () => {
            if (!currentActiveSem) {
                window.showToast("Select a semester first", "error");
                return;
            }
            const filename = `${userData.usn}_SEM${currentActiveSem}_RESULT.pdf`;
            await generateMarksCardPdf('pdf-export-area', filename);
        };
    }

    function renderOfficialTranscript(data, user) {
        displayArea.innerHTML = `
            <div class="animate-fade-in p-2">
                <!-- Header: Official University Style -->
                <div class="flex items-center justify-between border-b-4 border-indigo-600 pb-10 mb-10">
                    <div class="flex items-center gap-6">
                         <div class="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center text-white shadow-xl">
                              <i class="fas fa-university text-3xl"></i>
                         </div>
                         <div>
                              <h2 class="text-3xl font-black text-slate-900 leading-none mb-2">Visvesvaraya Technological University</h2>
                              <p class="text-[10px] font-black text-indigo-600 uppercase tracking-[0.3em]">Official Provisional Result Sheet</p>
                         </div>
                    </div>
                </div>

                <!-- Info Grid -->
                <div class="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12 bg-slate-50 p-8 rounded-[32px] border border-slate-100">
                    <div>
                        <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Student Name</p>
                        <p class="text-sm font-black text-slate-900">${user.name || user.fullname || 'VERIFIED STUDENT'}</p>
                    </div>
                    <div>
                        <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">University USN</p>
                        <p class="text-sm font-black text-slate-900 uppercase font-mono tracking-widest">${user.usn}</p>
                    </div>
                    <div>
                        <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Academic Semester</p>
                        <p class="text-sm font-black text-indigo-600 uppercase">Semester ${data.semester}</p>
                    </div>
                     <div>
                        <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Result Status</p>
                        <p class="text-sm font-black ${data.grade.includes('F') ? 'text-red-500' : 'text-emerald-500'} uppercase">
                             ${data.grade.includes('F') ? 'FAILED' : 'PASS'}
                        </p>
                    </div>
                </div>

                <!-- Subjects Table -->
                <div class="overflow-hidden rounded-[32px] border border-slate-200 mb-12 shadow-sm">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="bg-indigo-600 text-white text-[10px] uppercase font-black tracking-widest">
                                <th class="p-5">Subject Code</th>
                                <th class="p-5">Subject Description</th>
                                <th class="p-5 text-center">Credits</th>
                                <th class="p-5 text-center">Grade</th>
                                <th class="p-5 text-right">Status</th>
                            </tr>
                        </thead>
                        <tbody class="text-slate-900">
                            ${data.subjects.map((s, idx) => `
                                <tr class="${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'} border-b border-slate-100 last:border-0 hover:bg-indigo-50/50 transition-all">
                                    <td class="p-5 font-mono text-xs font-black text-indigo-600">${s.code}</td>
                                    <td class="p-5 font-black text-sm">${s.name}</td>
                                    <td class="p-5 text-center font-black text-slate-500">${s.credits}</td>
                                    <td class="p-5 text-center font-black">${s.grade}</td>
                                    <td class="p-5 text-right font-black text-[10px] ${s.grade === 'F' ? 'text-red-500' : 'text-emerald-500'}">
                                        ${s.status}
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>

                <!-- Footer Stats -->
                <div class="flex flex-col md:flex-row justify-between items-end gap-10">
                    <div class="flex gap-10">
                        <div class="text-center p-6 bg-slate-50 rounded-[32px] border border-slate-100 min-w-[120px]">
                            <p class="text-[9px] font-black text-slate-400 uppercase tracking-tighter mb-1">TOTAL CREDITS</p>
                            <p class="text-2xl font-black text-slate-900">${data.totalCredits || 0}</p>
                        </div>
                        <div class="text-center p-6 bg-emerald-500/5 rounded-[32px] border border-emerald-500/10 min-w-[120px]">
                            <p class="text-[9px] font-black text-emerald-600 uppercase tracking-tighter mb-1">MARKS %</p>
                            <p class="text-2xl font-black text-emerald-600">${data.percentage.toFixed(1)}%</p>
                        </div>
                    </div>
                    
                    <div class="text-right">
                        <div class="text-7xl font-black italic text-indigo-600 tabular-nums leading-none tracking-tighter mb-2">${data.sgpa.toFixed(2)}</div>
                        <p class="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Official Semester SGPA</p>
                    </div>
                </div>
                
                <div class="mt-16 pt-8 border-t border-slate-100 text-center">
                    <p class="text-[8px] font-black text-slate-300 uppercase tracking-[0.8em] mb-4">Digitally Generated by VTUNotes Intelligence Engine</p>
                    <div class="inline-block px-4 py-1 bg-slate-50 rounded-full border border-slate-100 text-[8px] font-black text-slate-400 uppercase tracking-widest">
                         Timestamp ID: ${new Date(data.createdAt).getTime()}
                    </div>
                </div>
            </div>
        `;
    }

    loadAllResults();
}
