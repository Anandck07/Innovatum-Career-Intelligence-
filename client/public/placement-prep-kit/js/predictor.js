import { db } from './firebase-config.js';
import { collection, getDocs, query } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getSubjects } from './syllabus-db.js';

export function initPredictor(uid) {
    const subjectContainer = document.getElementById('predictor-subjects');
    const addBtn = document.getElementById('add-subject-row');
    const calcBtn = document.getElementById('calculate-prediction');
    const resetBtn = document.getElementById('reset-predictor');
    const loadBtn = document.getElementById('load-syllabus-btn');
    const resultArea = document.getElementById('prediction-result');
    const placeholder = document.getElementById('prediction-placeholder');

    const gradePoints = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'F': 0 };

    function createRow(data = null) {
        const row = document.createElement('div');
        row.className = 'grid grid-cols-12 gap-4 items-center animate-slide-up bg-white/5 p-4 rounded-2xl border border-white/5';
        row.innerHTML = `
            <div class="col-span-6 lg:col-span-7">
                <div class="flex flex-col">
                    <input type="text" placeholder="Subject Name" class="settings-input" value="${data ? data.subject_name : ''}">
                    ${data ? `<span class="text-[8px] font-black text-indigo-400 mt-1 uppercase tracking-widest">${data.subject_code}</span>` : ''}
                </div>
            </div>
            <div class="col-span-3 lg:col-span-2">
                <input type="number" placeholder="Credits" class="settings-input text-center credit-input" value="${data ? data.credits : '3'}">
            </div>
            <div class="col-span-2 lg:col-span-2">
                <select class="settings-select grade-select">
                    <option value="O">O</option>
                    <option value="A+">A+</option>
                    <option value="A">A</option>
                    <option value="B+">B+</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="F" selected>F</option>
                </select>
            </div>
            <div class="col-span-1 text-right">
                <button class="remove-row text-red-400/40 hover:text-red-400 transition-all"><i class="fas fa-times"></i></button>
            </div>
        `;
        subjectContainer.appendChild(row);
        row.querySelector('.remove-row').onclick = () => row.remove();
    }

    async function loadFromSyllabus() {
        const sem = document.getElementById('predictor-sem')?.value || "1";
        const branch = document.getElementById('predictor-branch')?.value || "CSE";
        const scheme = "2022"; // Default for now

        const subjects = getSubjects(scheme, branch, sem);
        if (subjects.length === 0) {
            window.showToast("No academic data found for this selection.", "warning");
            return;
        }

        subjectContainer.innerHTML = '';
        subjects.forEach(s => createRow(s));
        window.showToast(`Loaded ${subjects.length} subjects from Master Syllabus.`, "success");
    }

    async function calculate() {
        const credits = Array.from(document.querySelectorAll('.credit-input')).map(i => Number(i.value));
        const grades = Array.from(document.querySelectorAll('.grade-select')).map(s => s.value);

        if (credits.length === 0) {
            window.showToast('Add subjects first', 'error');
            return;
        }

        let totalWeighted = 0;
        let totalCredits = 0;
        credits.forEach((c, i) => {
            totalWeighted += c * gradePoints[grades[i]];
            totalCredits += c;
        });

        const predictedSgpa = totalCredits > 0 ? totalWeighted / totalCredits : 0;
        placeholder.classList.add('hidden');
        resultArea.classList.remove('hidden');
        document.getElementById('pred-sgpa').innerText = predictedSgpa.toFixed(2);

        const percentage = Math.max(0, (predictedSgpa - 0.75) * 10);
        document.getElementById('pred-percent').innerText = `${percentage.toFixed(1)}%`;
        document.getElementById('pred-percent-bar').style.width = `${percentage}%`;
    }

    if (loadBtn) loadBtn.onclick = loadFromSyllabus;
    addBtn.onclick = () => createRow();
    calcBtn.onclick = calculate;
    resetBtn.onclick = () => {
        subjectContainer.innerHTML = '';
        createRow();
        placeholder.classList.remove('hidden');
        resultArea.classList.add('hidden');
    };

    // Initial state
    if (subjectContainer.innerHTML === '') {
        createRow();
    }
}
