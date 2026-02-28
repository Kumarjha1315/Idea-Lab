/* === vendor.js — Vendor Dashboard Logic === */

// Section switcher (shared pattern)
window.switchSection = function (name, linkEl) {
    document.querySelectorAll('.dashboard-section').forEach(s => s.style.display = 'none');
    const sec = document.getElementById('sec-' + name);
    if (sec) sec.style.display = 'block';
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    const sl = document.getElementById('sl-' + name);
    if (sl) sl.classList.add('active');
    // lazy init
    if (name === 'routes') initVendorMap();
    if (name === 'earnings') initEarningsCharts();
};

// Toggle tanker active/inactive
window.toggleTanker = function (id, checkbox) {
    const card = document.getElementById(id);
    if (!card) return;
    if (checkbox.checked) {
        card.classList.add('active-tanker');
        const badge = card.querySelector('.badge-danger');
        if (badge) { badge.className = 'badge badge-success'; badge.textContent = '● Active'; }
        const range = card.querySelector('input[type="range"]');
        if (range) range.disabled = false;
        window.showToast(`Tanker activated successfully!`, 'success');
    } else {
        card.classList.remove('active-tanker');
        const badge = card.querySelector('.badge-success');
        if (badge) { badge.className = 'badge badge-danger'; badge.textContent = '● Inactive'; }
        const range = card.querySelector('input[type="range"]');
        if (range) { range.disabled = true; range.value = 0; range.dispatchEvent(new Event('input')); }
        window.showToast(`Tanker deactivated`, 'warning');
    }
};

// ---- Vendor Route Map ----
let vendorMapInit = false;

function initVendorMap() {
    if (vendorMapInit) return;
    vendorMapInit = true;

    const mapEl = document.getElementById('vendorMap');
    if (!mapEl || typeof L === 'undefined') return;

    const map = L.map('vendorMap', {
        center: [19.285, 72.854],
        zoom: 13
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '© OpenStreetMap, © CARTO',
        subdomains: 'abcd', maxZoom: 19
    }).addTo(map);

    // Depot
    const depot = [19.298, 72.844];
    const depotIcon = L.divIcon({
        html: '<div style="background:#7c4dff;width:28px;height:28px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:13px;box-shadow:0 2px 10px rgba(0,0,0,.5)">🏭</div>',
        iconSize: [28, 28], iconAnchor: [14, 14], className: ''
    });
    L.marker(depot, { icon: depotIcon }).addTo(map).bindPopup('<b>Depot — Bhayandar</b>');

    // Delivery points
    const stops = [
        { latlng: [19.281, 72.854], label: 'Stop 1 — Mira Road East', done: true },
        { latlng: [19.276, 72.862], label: 'Stop 2 — Shanti Nagar', done: true },
        { latlng: [19.285, 72.849], label: 'Stop 3 — Bhayandar East', done: false, active: true },
        { latlng: [19.294, 72.857], label: 'Stop 4 — Navghar', done: false },
        { latlng: [19.270, 72.840], label: 'Stop 5 — Kashimira', done: false },
        { latlng: [19.280, 72.836], label: 'Stop 6 — Mira Road West', done: false },
        { latlng: [19.274, 72.862], label: 'Stop 7 — Bhayandar West', done: false },
    ];

    stops.forEach((stop, i) => {
        const color = stop.done ? '#00e676' : stop.active ? '#00c6ff' : '#f6a623';
        const size = stop.active ? 32 : 24;
        const icon = L.divIcon({
            html: `<div style="background:${color};width:${size}px;height:${size}px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#0a1628;box-shadow:0 2px 8px rgba(0,0,0,.5)${stop.active ? ';box-shadow:0 0 15px ' + color : ''}">${i + 1}</div>`,
            iconSize: [size, size], iconAnchor: [size / 2, size / 2], className: ''
        });
        L.marker(stop.latlng, { icon }).addTo(map).bindPopup(`<b>${stop.label}</b><br>${stop.done ? '✅ Completed' : stop.active ? '🔵 In Progress' : '⏳ Upcoming'}`);
    });

    // Route polyline through all stops
    const routePoints = [depot, ...stops.map(s => s.latlng)];
    L.polyline(routePoints, {
        color: '#00c6ff', weight: 3, opacity: 0.5, dashArray: '10, 8'
    }).addTo(map);

    // Moving tanker marker
    const tankerIcon = L.divIcon({
        html: '<div style="background:#00c6ff;width:34px;height:34px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 0 20px rgba(0,198,255,.7)">🚛</div>',
        iconSize: [34, 34], iconAnchor: [17, 17], className: ''
    });
    const tanker = L.marker(stops[2].latlng, { icon: tankerIcon }).addTo(map).bindPopup('<b>MB-047 — Live</b>').openPopup();
}

// ---- Earnings Charts ----
let earningsChartsInit = false;

function initEarningsCharts() {
    if (earningsChartsInit) return;
    earningsChartsInit = true;

    const chartDefaults = {
        responsive: true,
        plugins: {
            legend: { labels: { color: 'rgba(255,255,255,0.6)', font: { family: 'Inter' } } }
        }
    };

    // Bar chart — weekly earnings
    const earningsCtx = document.getElementById('earningsChart');
    if (earningsCtx) {
        new Chart(earningsCtx, {
            type: 'bar',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [{
                    label: 'Earnings (₹)',
                    data: [8200, 9500, 7800, 11200, 10400, 13800, 12400],
                    backgroundColor: [
                        'rgba(0,198,255,0.6)', 'rgba(0,198,255,0.6)', 'rgba(0,198,255,0.6)',
                        'rgba(0,198,255,0.6)', 'rgba(0,198,255,0.6)', 'rgba(0,198,255,0.6)',
                        'rgba(246,166,35,0.8)'
                    ],
                    borderRadius: 6,
                    borderSkipped: false
                }]
            },
            options: {
                ...chartDefaults,
                scales: {
                    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'rgba(255,255,255,0.5)' } },
                    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'rgba(255,255,255,0.5)', callback: v => '₹' + (v / 1000).toFixed(0) + 'K' } }
                }
            }
        });
    }

    // Doughnut — revenue by tanker
    const tankerCtx = document.getElementById('tankerRevenueChart');
    if (tankerCtx) {
        new Chart(tankerCtx, {
            type: 'doughnut',
            data: {
                labels: ['MB-047', 'MB-023', 'MB-031', 'MB-009'],
                datasets: [{
                    data: [38, 31, 24, 7],
                    backgroundColor: ['rgba(0,198,255,0.8)', 'rgba(0,114,255,0.8)', 'rgba(124,77,255,0.8)', 'rgba(246,166,35,0.8)'],
                    borderColor: 'rgba(5,13,26,0.8)',
                    borderWidth: 3
                }]
            },
            options: {
                ...chartDefaults,
                cutout: '65%'
            }
        });
    }
}

// Init default section
document.addEventListener('DOMContentLoaded', () => {
    switchSection('availability');
});
