/**
 * VTUNotes UI Utilities
 * Handles Toasts, Loading States, and Smooth Animations
 */

export const UI = {
    /**
     * Show a toast notification
     * @param {string} message - Message to display
     * @param {string} type - 'success', 'error', 'info', 'warning'
     */
    showToast: (message, type = 'info') => {
        const toastContainer = document.getElementById('toast-container') || UI.createToastContainer();
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            info: 'fa-info-circle',
            warning: 'fa-exclamation-triangle'
        };

        toast.innerHTML = `
            <i class="fas ${icons[type]}"></i>
            <span>${message}</span>
        `;

        toastContainer.appendChild(toast);

        // Animate in
        setTimeout(() => toast.classList.add('show'), 10);

        // Remove after 4 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    },

    createToastContainer: () => {
        const container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
        return container;
    },

    setLoading: (btnElement, isLoading, originalText) => {
        if (isLoading) {
            btnElement.disabled = true;
            btnElement.dataset.original = btnElement.innerHTML;
            btnElement.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Processing...`;
        } else {
            btnElement.disabled = false;
            btnElement.innerHTML = originalText || btnElement.dataset.original;
        }
    }
};

// Add standard styles for toasts if not already in style.css
const style = document.createElement('style');
style.textContent = `
    #toast-container {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 99999;
        display: flex;
        flex-direction: column;
        gap: 10px;
    }
    .toast {
        background: rgba(13, 13, 18, 0.9);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.1);
        color: white;
        padding: 12px 20px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        gap: 12px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        transform: translateX(120%);
        transition: transform 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
        font-size: 0.9rem;
    }
    .toast.show { transform: translateX(0); }
    .toast-success { border-left: 4px solid #52c41a; }
    .toast-error { border-left: 4px solid #ff4d4f; }
    .toast-info { border-left: 4px solid #00e5ff; }
    .toast-warning { border-left: 4px solid #faad14; }
    .toast i { font-size: 1.1rem; }
`;
document.head.appendChild(style);
