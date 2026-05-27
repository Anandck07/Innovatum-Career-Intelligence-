/**
 * VTUNotes Result API Interface (V12.0)
 * High-fidelity integration with modular backend synchronization bridge.
 */

export async function initVtuCaptcha(config = {}) {
    const { sem = "7", scheme = "2022", usn = "" } = config;
    try {
        console.log(`[CAPTCHA-API] Initializing Session for Sem ${sem}, Scheme ${scheme}, USN ${usn}`);
        // Updated to modular endpoint: /api/vtu-result/init?sem=...&scheme=...&usn=...
        const response = await fetch(`/api/vtu-result/init?sem=${sem}&scheme=${scheme}&usn=${usn}`);

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            console.error('[CAPTCHA-API] Server returned error:', data);
            throw new Error(data.message || "University portal is currently slow. Please try again in 30 seconds.");
        }

        // Check if the response contains an error even with 200 status
        if (data.error) {
            console.error('[CAPTCHA-API] Error in response:', data.error);
            throw new Error(data.message || "University portal is currently unreachable. Please try again later.");
        }

        if (!data.captchaImage) {
            console.error('[CAPTCHA-API] No CAPTCHA image in response');
            throw new Error("Failed to load CAPTCHA image. The portal may be temporarily unavailable.");
        }

        console.log('[CAPTCHA-API] CAPTCHA loaded successfully');

        // Return mapping as per Requirement #1 { READY status, activePortal, etc }
        return {
            status: data.status,
            activePortal: data.activePortal,
            sessionCookie: data.sessionCookie,
            token: data.token,
            captchaImage: data.captchaImage
        };

    } catch (e) {
        console.error("[API INIT ERROR]", e);
        throw e;
    }
}

export async function submitCaptchaResult(payload = {}) {
    const { usn, captcha, sessionCookie, semester, token, portal, scheme } = payload;
    
    // Validate required parameters
    if (!usn || !captcha || !sessionCookie || !semester) {
        const missingParams = [];
        if (!usn) missingParams.push('USN');
        if (!captcha) missingParams.push('Captcha');
        if (!sessionCookie) missingParams.push('Session Cookie');
        if (!semester) missingParams.push('Semester');
        throw new Error(`Missing mandatory fetch parameters: ${missingParams.join(', ')}`);
    }
    
    try {
        // Updated to modular endpoint: /api/vtu-result/fetch
        const response = await fetch('/api/vtu-result/fetch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                usn,
                captcha,
                sessionCookie, // Requirement #2 mapping
                token,
                portal,
                semester,
                scheme
            })
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.error || "Verification Failed");
        }

        // Backend now returns JSON as per Requirement #8
        const resultData = await response.json();
        return resultData;
    } catch (e) {
        console.error("[API SUBMIT ERROR]", e);
        throw e;
    }
}
