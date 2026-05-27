/**
 * VTUCrack Captcha Infrastructure (V10.0)
 * High-fidelity university session management
 */
import { initVtuCaptcha } from './result-api.js';

export async function refreshCaptcha(config = {}) {
    const { imgEl, loaderEl, onSessionReady, silent = false, sem = "7", scheme = "2022", usn = "" } = config;
    if (!imgEl || !loaderEl) return;

    loaderEl.classList.remove('hidden');
    try {
        const data = await initVtuCaptcha({ sem, scheme, usn });
        if (data && data.captchaImage) {
            imgEl.src = data.captchaImage;
            if (onSessionReady) onSessionReady(data);
        }
    } catch (e) {
        console.error("[CAPTCHA ERROR]", e);
        document.getElementById('manual-sync-box')?.classList.remove('hidden');
        if (!silent) {
            window.showToast("Portal Gated: Site is slow. Use Manual Sync below.", "error");
        }
    } finally {
        loaderEl.classList.add('hidden');
    }
}
