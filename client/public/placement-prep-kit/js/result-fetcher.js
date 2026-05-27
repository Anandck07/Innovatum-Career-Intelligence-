/**
 * Institutional Status Manager (V12.2 Sync Engine)
 * High-fidelity synchronization between student identification and verified academic results.
 */
import { db } from './firebase-config.js';
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { submitCaptchaResult } from './result-api.js';
import { refreshCaptcha } from './captcha-handler.js';
import { initMarksCardSystem, renderMarksCard, renderSemesterAnalytics } from './marks-card-ui.js?v=20260313b';
import { initGpaEngine } from './gpa-engine.js';
import { downloadMarksCardPDF } from './pdf-export.js';
import './report-navigation.js';

function normalizeUsn(value) {
    return String(value || '').trim().toUpperCase();
}

export function initResultFetcher(uid, initialOwnerUsn = null, options = {}) {
    const fetchForm = document.getElementById('fetch-form');
    const fetchBtn = document.getElementById('fetch-btn');
    const captchaImg = document.getElementById('captcha-img');
    const captchaLoader = document.getElementById('captcha-loader');
    const refreshBtn = document.getElementById('refresh-captcha');
    const fetchStatus = document.getElementById('fetch-status');
    const statusText = fetchStatus?.querySelector('p');
    const resultView = document.getElementById('active-marks-card-ui');
    const semSelect = document.getElementById('fetch-semester');

    let currentSession = null;
    let ownerUsnPromise = null;

    async function getOwnerUsn() {
        if (initialOwnerUsn) return normalizeUsn(initialOwnerUsn);
        if (!uid || uid === 'public_session') return '';
        if (!ownerUsnPromise) {
            ownerUsnPromise = getDoc(doc(db, 'users', uid))
                .then((userDoc) => normalizeUsn(userDoc.exists() ? userDoc.data()?.usn : ''))
                .catch((error) => {
                    console.warn('[RESULT FETCHER] Failed to resolve owner USN:', error);
                    return '';
                });
        }
        return ownerUsnPromise;
    }

    async function handleRefresh(silent = false) {
        const sem = semSelect ? semSelect.value : "7";
        const usn = document.getElementById('fetch-usn')?.value.trim().toUpperCase() || "";
        const scheme = document.getElementById('fetch-scheme')?.value || "2022";
        
        await refreshCaptcha({
            imgEl: captchaImg,
            loaderEl: captchaLoader,
            onSessionReady: (sessionData) => {
                currentSession = sessionData;
            },
            silent: silent,
            sem: sem,
            scheme: scheme,
            usn: usn
        });
    }

    const shouldAutoInitRefresh = options.autoInitRefresh !== false;
    if (shouldAutoInitRefresh) {
        handleRefresh(true);
    }
    if (refreshBtn) refreshBtn.onclick = () => handleRefresh(false);
    if (semSelect) semSelect.onchange = () => handleRefresh(false);

    if (fetchForm) {
        fetchForm.onsubmit = async (e) => {
            e.preventDefault();
            const usn = document.getElementById('fetch-usn').value.trim().toUpperCase();
            const semesterInput = document.getElementById('fetch-semester').value;
            const captcha = document.getElementById('captcha-input').value.trim();
            const scheme = document.getElementById('fetch-scheme')?.value || "2022";
            const syncAll = document.getElementById('sync-all-sems')?.checked;

            if (!usn || !captcha || !currentSession) {
                window.showToast("Verification Error: Missing Usn or Captcha", "error");
                return;
            }

            fetchBtn.disabled = true;
            fetchBtn.innerHTML = `<i class="fas fa-satellite-dish fa-spin mr-2"></i> VERIFYING...`;

            try {
                const semsToSync = syncAll ? ["1", "2", "3", "4", "5", "6", "7", "8"] : [semesterInput];
                let successCount = 0;
                let dashboardSaveCount = 0;
                const ownerUsn = await getOwnerUsn();

                for (const sem of semsToSync) {
                    if (fetchStatus) {
                        fetchStatus.classList.remove('hidden');
                        statusText.innerHTML = `<i class="fas fa-satellite fa-spin mr-2"></i> Analyzing Sem ${sem} records...`;
                    }

                    try {
                        const parsedData = await submitCaptchaResult({
                            usn: usn,
                            captcha: captcha,
                            sessionCookie: currentSession?.sessionCookie,
                            semester: sem,
                            token: currentSession?.token,
                            portal: currentSession?.activePortal,
                            scheme: scheme
                        });

                        // Requirement #1 & #4: Tolerant handling (Warning instead of crash)
                        const actualSem = parsedData.semester?.toString() || sem.toString();
                        if (actualSem !== sem.toString()) {
                            console.warn(`[VTU-SYNC WARNING] Requested Sem ${sem} but portal returned Sem ${actualSem}`);
                        }

                        if (parsedData && parsedData.status === 'RESULT_NOT_AVAILABLE') {
                            if (!syncAll) {
                                window.showToast(parsedData.message || `Provisional records not found for Sem ${sem}.`, "warning");
                                break;
                            } else {
                                continue;
                            }
                        }

                        if (parsedData && parsedData.subject_code && parsedData.subject_code.length > 0) {
                            const resolvedResultUsn = normalizeUsn(parsedData.usn || usn);
                            const isOwnerResult = Boolean(ownerUsn) && ownerUsn === resolvedResultUsn;

                            // Requirement #3: Store using detected semester
                            const academicVaultRecord = {
                                semester: parseInt(actualSem),
                                usn: resolvedResultUsn,
                                student_name: parsedData.studentName || parsedData.student_name || "PROVISIONAL RECORD",
                                subject_code: parsedData.subject_code || [],
                                subject_name: parsedData.subject_name || [],
                                credits: parsedData.credits || [], // NEW: Store credits from VTU
                                internals: parsedData.internals || [],
                                externals: parsedData.externals || [],
                                total: parsedData.total || [],
                                result: parsedData.result || [],
                                announced_on: parsedData.announced_on || [],
                                subjects: parsedData.subjects || [],
                                lastSynced: serverTimestamp()
                            };

                            if (isOwnerResult) {
                                await setDoc(doc(db, "users", uid, "results", actualSem.toString()), academicVaultRecord);
                                dashboardSaveCount++;
                            } else {
                                console.log(`[RESULT FETCHER] Skipping dashboard save for ${resolvedResultUsn}; owner USN is ${ownerUsn || 'N/A'}.`);
                            }

                            successCount++;
                            window.showToast(
                                isOwnerResult
                                    ? `Verified Academic Success for Sem ${actualSem}.`
                                    : `Verified Sem ${actualSem}. Stored in public ranking only.`,
                                'success'
                            );

                            if (!syncAll && resultView) {
                                renderMarksCard(resultView, academicVaultRecord);

                                // Render analytics on public results page
                                const analyticsContainer = document.getElementById('global-analytics-container');
                                if (analyticsContainer) {
                                    await renderSemesterAnalytics(analyticsContainer, academicVaultRecord, usn);
                                }

                                const downloadBtn = document.getElementById('download-pdf-btn');
                                if (downloadBtn) {
                                    downloadBtn.onclick = () => downloadMarksCardPDF(resultView, usn, actualSem);
                                }
                            }

                        } else {
                            const errorMsg = parsedData.message || `Portal exhaustion for Sem ${sem}.`;
                            if (parsedData.error === 'CAPTCHA_INVALID' || parsedData.status === 'CAPTCHA_INVALID') {
                                throw new Error("Verification code mismatch.");
                            }
                            throw new Error(errorMsg);
                        }
                    } catch (err) {
                        console.warn(`[INSTITUTIONAL SYNC LOOP ERROR] Sem ${sem}:`, err.message);
                        if (!syncAll) throw err;
                    }
                }

                if (successCount > 0) {
                    if (dashboardSaveCount > 0) {
                        window.showToast(`Verified ${successCount} Academic Cycles. Saved ${dashboardSaveCount} to your dashboard.`, 'success');
                        const ownerDoc = await getDoc(doc(db, 'users', uid));
                        const ownerData = ownerDoc.exists() ? ownerDoc.data() : {};
                        initMarksCardSystem(uid, ownerData);
                        initGpaEngine(uid, ownerUsn || usn, ownerData);
                        if (syncAll) setTimeout(() => window.location.reload(), 2000);
                    } else {
                        window.showToast(`Verified ${successCount} Academic Cycles. No dashboard save because the USN does not match your account.`, 'success');
                    }
                }

            } catch (err) {
                console.error("[VTU-SYNC ENGINE FAIL]", err);
                const msg = err.message || "Institutional Bridge Error: University Portal Slow.";
                window.showToast(msg, "error");
                handleRefresh(false);
                document.getElementById('captcha-input').value = "";
            } finally {
                fetchBtn.disabled = false;
                fetchBtn.innerHTML = `<span>Synchronize Result</span> <i class="fas fa-bolt text-amber-400"></i>`;
                if (fetchStatus) fetchStatus.classList.add('hidden');
            }
        };
    }
}
