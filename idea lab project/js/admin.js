/* === admin.js — Admin Panel Logic === */

// Section switcher
window.switchSection = function (name, linkEl) {
    document.querySelectorAll('.dashboard-section').forEach(s => s.style.display = 'none');
    const sec = document.getElementById('sec-' + name);
    if (sec) sec.style.display = 'block';
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    const sl = document.getElementById('sl-' + name);
    if (sl) sl.classList.add('active');
    // lazy init charts
    if (name === 'overview') initOverviewCharts();
    if (name === 'analytics') initAnalyticsCharts();
};

// ---- Counter Animation ----
document.querySelectorAll('[data-count]').forEach(el => {
    const target = +el.dataset.count;
    let val = 0;
    const step = target / 80;
    const timer = setInterval(() => {
        val = Math.min(val + step, target);
        el.textContent = Math.floor(val).toLocaleString();
        if (val >= target) clearInterval(timer);
    }, 20);
});

// ---- Bookings Table Search/Filter ----
window.filterBookings = function () {
    const search = (document.getElementById('bookingSearch')?.value || '').toLowerCase();
    const status = (document.getElementById('statusFilter')?.value || '').toLowerCase();
    const area = (document.getElementById('areaFilter')?.value || '').toLowerCase();

    document.querySelectorAll('#bookingsBody tr').forEach(row => {
        const text = row.textContent.toLowerCase();
        const rowSt = (row.dataset.status || '').toLowerCase();
        const rowAr = (row.dataset.area || '').toLowerCase();

        const matchSearch = !search || text.includes(search);
        const matchStatus = !status || rowSt === status.toLowerCase();
        const matchArea = !area || rowAr === area.toLowerCase();

        row.style.display = (matchSearch && matchStatus && matchArea) ? '' : 'none';
    });
};

// ---- Overview Charts ----
let overviewInit = false;
function initOverviewCharts() {
    if (overviewInit) return;
    overviewInit = true;

    const chartBase = {
        responsive: true,
        plugins: { legend: { labels: { color: 'rgba(255,255,255,0.55)', font: { family: 'Inter', size: 11 } } } }
    };

    // Delivery progress bar chart
    const dpCtx = document.getElementById('deliveryProgressChart');
    if (dpCtx) {
        new Chart(dpCtx, {
            type: 'bar',
            data: {
                labels: ['Completed', 'In Progress', 'Scheduled', 'Cancelled'],
                datasets: [{
                    label: 'Deliveries',
                    data: [142, 38, 92, 12],
                    backgroundColor: [
                        'rgba(0,230,118,0.7)',
                        'rgba(0,198,255,0.7)',
                        'rgba(246,166,35,0.7)',
                        'rgba(255,68,68,0.7)'
                    ],
                    borderRadius: 8, borderSkipped: false
                }]
            },
            options: {
                ...chartBase,
                indexAxis: 'y',
                scales: {
                    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'rgba(255,255,255,0.5)' }, max: 200 },
                    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'rgba(255,255,255,0.5)' } }
                }
            }
        });
    }

    // Area allocation doughnut
    const areaCtx = document.getElementById('areaChart');
    if (areaCtx) {
        new Chart(areaCtx, {
            type: 'doughnut',
            data: {
                labels: ['Mira Road East', 'Bhayandar East', 'Navghar', 'Kashimira', 'Mira Road West', 'Bhayandar West'],
                datasets: [{
                    data: [28, 21, 18, 14, 12, 7],
                    backgroundColor: [
                        'rgba(0,198,255,0.8)', 'rgba(0,114,255,0.8)', 'rgba(124,77,255,0.8)',
                        'rgba(0,230,118,0.8)', 'rgba(246,166,35,0.8)', 'rgba(255,68,68,0.8)'
                    ],
                    borderColor: 'rgba(5,13,26,0.9)',
                    borderWidth: 3
                }]
            },
            options: { ...chartBase, cutout: '60%' }
        });
    }
}

// ---- Analytics Charts ----
let analyticsInit = false;
function initAnalyticsCharts() {
    if (analyticsInit) return;
    analyticsInit = true;

    const chartBase = {
        responsive: true,
        plugins: { legend: { labels: { color: 'rgba(255,255,255,0.55)', font: { family: 'Inter', size: 11 } } } }
    };

    // 30-day trend line chart
    const trendCtx = document.getElementById('trendChart');
    if (trendCtx) {
        const labels = Array.from({ length: 30 }, (_, i) => {
            const d = new Date('2026-01-26');
            d.setDate(d.getDate() + i);
            return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        });

        const data = [5.2, 5.8, 6.1, 7.3, 6.9, 8.2, 9.1, 8.7, 7.4, 9.8, 10.2, 9.5, 11.0, 10.7, 12.1, 9.3, 10.8, 11.5, 10.1, 12.4, 11.9, 13.2, 12.8, 11.7, 13.5, 12.2, 14.1, 13.8, 12.4, 8.4];

        new Chart(trendCtx, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Water Distributed (ML)',
                    data,
                    borderColor: '#00c6ff',
                    backgroundColor: 'rgba(0,198,255,0.08)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3,
                    pointBackgroundColor: '#00c6ff'
                }]
            },
            options: {
                ...chartBase,
                scales: {
                    x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: 'rgba(255,255,255,0.4)', maxTicksLimit: 10 } },
                    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'rgba(255,255,255,0.5)', callback: v => v + ' ML' } }
                }
            }
        });
    }

    // Fairness doughnut
    const fairCtx = document.getElementById('fairnessChart');
    if (fairCtx) {
        new Chart(fairCtx, {
            type: 'doughnut',
            data: {
                labels: ['Mira Road East', 'Bhayandar East', 'Navghar', 'Kashimira', 'Mira Road West', 'Bhayandar West'],
                datasets: [{
                    data: [28, 21, 18, 14, 12, 7],
                    backgroundColor: [
                        'rgba(0,198,255,0.8)', 'rgba(0,114,255,0.8)', 'rgba(124,77,255,0.8)',
                        'rgba(0,230,118,0.8)', 'rgba(246,166,35,0.8)', 'rgba(255,68,68,0.8)'
                    ],
                    borderColor: 'rgba(5,13,26,0.9)', borderWidth: 3
                }]
            },
            options: { ...chartBase, cutout: '62%' }
        });
    }

    // Size bar chart
    const sizeCtx = document.getElementById('sizeChart');
    if (sizeCtx) {
        new Chart(sizeCtx, {
            type: 'bar',
            data: {
                labels: ['Jan', 'Feb (so far)'],
                datasets: [
                    { label: '5,000 L (Small)', data: [1240, 620], backgroundColor: 'rgba(0,198,255,0.7)', borderRadius: 4 },
                    { label: '10,000 L (Medium)', data: [3810, 1980], backgroundColor: 'rgba(0,114,255,0.7)', borderRadius: 4 },
                    { label: '20,000 L (Large)', data: [890, 412], backgroundColor: 'rgba(124,77,255,0.7)', borderRadius: 4 }
                ]
            },
            options: {
                ...chartBase,
                scales: {
                    x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: 'rgba(255,255,255,0.5)' } },
                    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'rgba(255,255,255,0.5)' } }
                }
            }
        });
    }
}

// Init default section
document.addEventListener('DOMContentLoaded', () => {
    switchSection('overview');
});
