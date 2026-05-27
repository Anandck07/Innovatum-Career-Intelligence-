/**
 * Institutional Notification UI Engine (V12.9)
 * High-fidelity rendering of verified academic updates with real-time date resonance.
 * Satisfying Requirements #1 through #8.
 */

export function initNotificationUI() {
    const grid = document.getElementById('notification-grid');
    const searchInput = document.getElementById('notify-search');
    const filterButtons = document.querySelectorAll('[data-cat]');
    const loadMoreBtn = document.getElementById('load-more-btn');

    let currentCategory = 'all';
    let searchQuery = '';
    let lastDocId = null;
    const limit = 15;
    let isLoading = false;

    async function loadNotifications(append = false) {
        if (isLoading) return;
        isLoading = true;

        try {
            if (!append) {
                grid.innerHTML = renderSkeletons();
                lastDocId = null;
            }

            const params = new URLSearchParams({
                limit: limit.toString(),
                category: currentCategory === 'all' ? '' : currentCategory
            });

            if (lastDocId) params.append('lastDocId', lastDocId);

            const response = await fetch(`/api/notifications?${params.toString()}`);
            const data = await response.json();

            if (!data.success) throw new Error(data.error || "Sync Failure");

            const { notifications } = data;

            if (!append) grid.innerHTML = '';

            if (notifications.length === 0 && !append) {
                grid.innerHTML = renderEmptyState(`No notifications found for ${currentCategory === 'all' ? 'any category' : currentCategory}.`);
                loadMoreBtn.classList.add('hidden');
                return;
            }

            notifications
                .sort((a, b) => {
                    const parseDate = n => {
                        if (n.publish_date && n.publish_date !== 'Recent') {
                            const d = new Date(n.publish_date);
                            if (!isNaN(d)) return d.getTime();
                        }
                        return (n.timestamp?._seconds || 0) * 1000;
                    };
                    return parseDate(b) - parseDate(a);
                })
                .forEach(notify => {
                    const card = createNotificationCard(notify);
                    grid.appendChild(card);
                });

            lastDocId = data.lastDocId;

            if (notifications.length < limit || !lastDocId) {
                loadMoreBtn.classList.add('hidden');
            } else {
                loadMoreBtn.classList.remove('hidden');
            }

        } catch (error) {
            console.error("[VTU-NOTIFY UI ERROR]", error);
            grid.innerHTML = renderErrorState();
        } finally {
            isLoading = false;
        }
    }

    // Event Resonance
    if (searchInput) {
        searchInput.oninput = (e) => {
            searchQuery = e.target.value;
            const cards = grid.querySelectorAll('div[data-title]');
            cards.forEach(card => {
                const title = card.getAttribute('data-title').toLowerCase();
                card.style.display = title.includes(searchQuery.toLowerCase()) ? 'flex' : 'none';
            });
        };
    }

    filterButtons.forEach(btn => {
        btn.onclick = () => {
            filterButtons.forEach(b => b.classList.remove('bg-indigo-600', 'text-white', 'shadow-lg', 'shadow-indigo-600/20'));
            filterButtons.forEach(b => b.classList.add('hover:bg-white/5', 'border', 'border-white/10'));

            btn.classList.remove('hover:bg-white/5', 'border', 'border-white/10');
            btn.classList.add('bg-indigo-600', 'text-white', 'shadow-lg', 'shadow-indigo-600/20');

            currentCategory = btn.dataset.cat;
            loadNotifications(false);
        };
    });

    if (loadMoreBtn) {
        loadMoreBtn.onclick = () => {
            loadNotifications(true);
        };
    }

    loadNotifications();
}

function formatNotificationDate(ts) {
    if (!ts) return { formatted: 'Unknown Date', relative: '' };

    let date;
    if (typeof ts === 'number') {
        date = new Date(ts);
    } else if (ts._seconds) {
        date = new Date(ts._seconds * 1000);
    } else if (typeof ts === 'string') {
        date = new Date(ts);
    } else {
        return { formatted: 'Unknown Date', relative: '' };
    }

    if (isNaN(date.getTime())) return { formatted: 'Unknown Date', relative: '' };

    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    let relative = '';
    if (days > 0) relative = `${days}d ago`;
    else if (hours > 0) relative = `${hours}h ago`;
    else if (minutes > 0) relative = `${minutes}m ago`;
    else relative = 'Just now';

    const formatted = date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();

    return { formatted, relative };
}

function createNotificationCard(data) {
    const div = document.createElement('a');
    div.href = data.pdfUrl || data.url;
    div.target = '_blank';
    div.rel = 'noopener noreferrer';
    div.className = 'card-glass p-8 rounded-[32px] hover:border-indigo-500/30 transition-all group animate-slide-up flex flex-col justify-between h-full cursor-pointer';
    div.setAttribute('data-title', data.title);

    let displayTs = data.publish_date;
    if (!displayTs || displayTs === 'Recent') {
        displayTs = data.timestamp;
    }
    const { formatted, relative } = formatNotificationDate(displayTs);

    const badgeColors = {
        'Exam Updates': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
        'Results Announcements': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
        'Circulars': 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
        'Academic Calendar': 'bg-rose-500/10 text-rose-400 border-rose-500/20',
        'General Notices': 'bg-slate-500/10 text-slate-400 border-slate-500/20'
    };
    const badgeClass = badgeColors[data.category] || 'bg-white/5 text-slate-400 border-white/10';

    div.innerHTML = `
        <div class="space-y-4">
            <div class="flex justify-between items-start">
                <span class="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${badgeClass}">
                    ${data.category}
                </span>
                <div class="flex flex-col items-end gap-1">
                    <span class="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 text-[8px] font-black uppercase tracking-tighter border border-indigo-500/20 shadow-[0_0_10px_rgba(99,102,241,0.1)]">
                        ${formatted}
                    </span>
                    <span class="text-[8px] font-bold text-slate-600 uppercase tracking-widest">${relative}</span>
                </div>
            </div>
            
            <h3 class="text-sm font-black text-white leading-relaxed group-hover:text-indigo-300 transition-colors uppercase tracking-tight">
                ${data.title}
            </h3>
            
            <p class="text-[10px] text-slate-400 font-bold leading-relaxed line-clamp-3">
                ${data.description || 'Verified academic update from the official VTU portal.'}
            </p>
        </div>

        <div class="mt-8 pt-6 border-t border-white/5 flex justify-between items-center">
            <div class="flex items-center gap-2">
                <div class="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                    <i class="fas fa-university text-[8px] text-slate-500"></i>
                </div>
                <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest">VTU.AC.IN</span>
            </div>
            <a href="${data.pdfUrl || data.url}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" class="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-indigo-600 hover:border-indigo-500 transition-all group-hover:shadow-lg group-hover:shadow-indigo-600/20">
                <i class="fas fa-external-link-alt text-[10px] text-white"></i>
            </a>
        </div>
    `;
    return div;
}

function renderSkeletons() {
    return Array(6).fill(0).map(() => `
        <div class="card-glass p-8 rounded-[32px] animate-pulse space-y-4">
            <div class="h-4 bg-white/10 rounded-full w-3/4"></div>
            <div class="h-3 bg-white/10 rounded-full w-full"></div>
            <div class="h-10 bg-white/10 rounded-xl w-full"></div>
        </div>
    `).join('');
}

function renderEmptyState(message) {
    return `
        <div class="col-span-full py-20 text-center space-y-4">
            <div class="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
                <i class="fas fa-satellite text-2xl text-slate-600"></i>
            </div>
            <h3 class="text-xs font-black text-slate-400 uppercase tracking-widest">Notification Void Detected</h3>
            <p class="text-[10px] text-slate-500 font-bold max-w-xs mx-auto">${message || 'No verified academic records matching your current filter resonance.'}</p>
        </div>
    `;
}

function renderErrorState() {
    return `
        <div class="col-span-full py-20 text-center text-rose-400 font-bold uppercase tracking-widest text-[10px]">
             Sync Error: Failed to established high-fidelity database resonance.
        </div>
    `;
}
