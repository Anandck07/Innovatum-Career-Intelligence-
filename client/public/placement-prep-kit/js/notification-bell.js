/**
 * Institutional Notification Bell (V12.13 UI Component)
 * High-fidelity real-time alert dropdown. 
 * Standalone CSS Injection for non-Tailwind environments.
 */

export async function initNotificationBell(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Standardized CSS Resonance
    const dropdownStyles = `
        #noti-bell-btn {
            width: 40px;
            height: 40px;
            border-radius: 12px;
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.3s;
            position: relative;
        }
        #noti-bell-btn:hover { background: rgba(255, 255, 255, 0.1); }
        #noti-bell-btn i { color: #94a3b8; font-size: 16px; }
        
        #noti-count {
            position: absolute;
            top: -4px;
            right: -4px;
            width: 16px;
            height: 16px;
            background: #6366f1;
            border-radius: 50%;
            font-size: 8px;
            font-weight: 900;
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 2px solid #0b0b0f;
        }

        #noti-dropdown {
            position: absolute;
            right: 0;
            top: 50px;
            width: 320px;
            background: #111118;
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 24px;
            padding: 24px;
            box-shadow: 0 32px 64px -16px rgba(0,0,0,0.8);
            opacity: 0;
            transform: translateY(16px);
            pointer-events: none;
            transition: all 0.3s;
            z-index: 9999;
        }
        #noti-dropdown.active {
            opacity: 1;
            transform: translateY(0);
            pointer-events: auto;
        }

        .noti-item {
            display: block;
            padding: 16px;
            border-radius: 16px;
            border: 1px solid transparent;
            transition: all 0.2s;
            text-decoration: none;
            margin-bottom: 8px;
        }
        .noti-item:hover {
            background: rgba(255, 255, 255, 0.05);
            border-color: rgba(255, 255, 255, 0.05);
        }
        .noti-item-cat {
            font-size: 8px;
            font-weight: 900;
            color: #818cf8;
            text-transform: uppercase;
            letter-spacing: 1px;
            display: block;
            margin-bottom: 4px;
        }
        .noti-item-time {
            float: right;
            font-size: 8px;
            font-weight: 700;
            color: #475569;
        }
        .noti-item-title {
            font-size: 10px;
            font-weight: 800;
            color: white;
            line-height: 1.4;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            text-transform: uppercase;
        }

        #noti-list {
            max-height: 350px;
            overflow-y: auto;
        }
        #noti-list::-webkit-scrollbar { width: 4px; }
        #noti-list::-webkit-scrollbar-thumb { background: rgba(99, 102, 241, 0.2); border-radius: 10px; }

        #mark-read-btn {
            width: 100%;
            padding: 12px;
            border-radius: 12px;
            background: rgba(255, 255, 255, 0.05);
            border: none;
            color: #94a3b8;
            font-size: 9px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 1px;
            cursor: pointer;
            transition: 0.3s;
            margin-top: 16px;
        }
        #mark-read-btn:hover { background: rgba(255, 255, 255, 0.1); color: white; }
    `;

    // UI Injection
    container.innerHTML = `
        <style>${dropdownStyles}</style>
        <div style="position: relative;">
            <button id="noti-bell-btn">
                <i class="fas fa-bell"></i>
                <span id="noti-count" style="display: none;">0</span>
            </button>
            
            <div id="noti-dropdown">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                    <h3 style="font-size: 10px; font-weight: 900; color: white; text-transform: uppercase; letter-spacing: 1.5px; margin: 0;">Latest Notifications</h3>
                    <a href="/notifications" style="font-size: 9px; font-weight: 700; color: #6366f1; text-decoration: none; text-transform: uppercase;">View All</a>
                </div>
                
                <div id="noti-list">
                    <div style="height: 60px; background: rgba(255,255,255,0.02); border-radius: 12px; animate: pulse 2s infinite;"></div>
                </div>
                
                <button id="mark-read-btn">Mark all as read</button>
            </div>
        </div>
    `;

    const bellBtn = document.getElementById('noti-bell-btn');
    const dropdown = document.getElementById('noti-dropdown');
    const list = document.getElementById('noti-list');
    const count = document.getElementById('noti-count');
    const markReadBtn = document.getElementById('mark-read-btn');

    let isOpen = false;

    bellBtn.onclick = (e) => {
        e.stopPropagation();
        isOpen = !isOpen;
        dropdown.classList.toggle('active', isOpen);
        if (isOpen) loadNotiStream();
    };

    if (markReadBtn) {
        markReadBtn.onclick = (e) => {
            e.stopPropagation();
            count.style.display = 'none';
            const items = list.querySelectorAll('.noti-item');
            items.forEach(item => item.style.opacity = '0.5');
            if (window.showToast) window.showToast("Notifications marked as read");
        };
    }

    document.addEventListener('click', () => {
        isOpen = false;
        dropdown.classList.remove('active');
    });

    function getRelativeTime(ts) {
        if (!ts) return 'Recent';
        let date;
        if (typeof ts === 'number') date = new Date(ts);
        else if (ts._seconds) date = new Date(ts._seconds * 1000);
        else date = new Date(ts);

        if (isNaN(date.getTime())) return 'Recent';

        const diff = new Date() - date;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days}d ago`;
        if (hours > 0) return `${hours}h ago`;
        if (minutes > 0) return `${minutes}m ago`;
        return 'Now';
    }

    async function loadNotiStream() {
        try {
            const response = await fetch('/api/notifications?limit=5');
            const { notifications } = await response.json();

            if (!notifications || notifications.length === 0) {
                list.innerHTML = `<p style="font-size: 9px; color: #475569; text-align: center; padding: 20px 0; text-transform: uppercase; font-weight: 700;">No updates detected.</p>`;
                return;
            }

            const unread = notifications.length;
            if (unread > 0) {
                count.innerText = unread;
                count.style.display = 'flex';
            }

            list.innerHTML = notifications.map(n => `
                <a href="${n.url}" target="_blank" class="noti-item">
                    <span class="noti-item-time">${getRelativeTime(n.timestamp || n.publish_date)}</span>
                    <span class="noti-item-cat">${n.category}</span>
                    <p class="noti-item-title">${n.title}</p>
                </a>
            `).join('');

        } catch (e) {
            console.warn("[VTU-NOTIFY BELL ERROR]", e);
        }
    }

    loadNotiStream();
    setInterval(loadNotiStream, 600000);
}
