/* === resident.js — Resident Panel Logic === */

// Section switcher
window.switchSection = function (name, linkEl) {
    document.querySelectorAll('.dashboard-section').forEach(s => s.style.display = 'none');
    const sec = document.getElementById('sec-' + name);
    if (sec) sec.style.display = 'block';
    // update sidebar active state
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    const sl = document.getElementById('sl-' + name);
    if (sl) sl.classList.add('active');
    // init map if tracking section
    if (name === 'tracking') initTrackingMap();
};

function clearNotifs() {
    document.querySelectorAll('.notif-item').forEach(n => n.style.opacity = '0.4');
    const badge = document.getElementById('notif-badge');
    if (badge) badge.style.display = 'none';
}
window.clearNotifs = clearNotifs;

// ---- Booking Form ----
const bookingForm = document.getElementById('bookingForm');
if (bookingForm) {
    // Set min date to today
    const dateInput = bookingForm.querySelector('input[type="date"]');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.setAttribute('min', today);
        dateInput.value = today;
    }

    bookingForm.addEventListener('submit', function (e) {
        e.preventDefault();
        // Generate random token
        const token = String(Math.floor(Math.random() * 50) + 43).padStart(3, '0');
        const eta = Math.floor(Math.random() * 30) + 20;

        // Update token display
        const tNum = document.getElementById('tokenNum');
        const tEta = document.getElementById('tokenEta');
        const qPos = document.getElementById('queuePos');

        if (tNum) tNum.textContent = token;
        if (tEta) tEta.textContent = `⏱ Estimated Arrival: ~${eta} min`;
        if (qPos) {
            const pos = Math.floor(Math.random() * 5) + 1;
            const sfx = pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th';
            qPos.textContent = pos + sfx;
        }

        window.showToast(`🎫 Token #${token} issued! Your booking is confirmed.`, 'success');

        // Auto-navigate to queue tab
        setTimeout(() => switchSection('queue'), 600);
    });
}

// ---- Live Tracking Map ----
let trackingMapInitialized = false;
let tankerMarker = null;
let liveInterval = null;

function initTrackingMap() {
    if (trackingMapInitialized) return;
    trackingMapInitialized = true;

    const mapEl = document.getElementById('trackingMap');
    if (!mapEl || typeof L === 'undefined') return;

    // Mira Road, Bhayandar area center
    const destination = [19.2813, 72.8540]; // resident location (Mira Road East)
    const origin = [19.2975, 72.8441]; // depot (Bhayandar)

    const map = L.map('trackingMap', {
        center: [19.289, 72.849],
        zoom: 14,
        zoomControl: true,
        attributionControl: true
    });

    // Dark tile layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '© OpenStreetMap contributors, © CARTO',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(map);

    // Destination marker (resident)
    const destIcon = L.divIcon({
        html: '<div style="background:#f6a623;width:22px;height:22px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:10px;box-shadow:0 2px 8px rgba(0,0,0,.5)">🏠</div>',
        iconSize: [22, 22], iconAnchor: [11, 11], className: ''
    });
    L.marker(destination, { icon: destIcon }).addTo(map).bindPopup('<b>Your Location</b><br>Delivery Address').openPopup();

    // Tanker marker
    const tankerIcon = L.divIcon({
        html: '<div style="background:var(--accent-cyan,#00c6ff);width:30px;height:30px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 0 15px rgba(0,198,255,.6)">🚛</div>',
        iconSize: [30, 30], iconAnchor: [15, 15], className: ''
    });

    // Start tanker between origin and destination (68% along route)
    const startLat = origin[0] + (destination[0] - origin[0]) * 0.68;
    const startLng = origin[1] + (destination[1] - origin[1]) * 0.68;
    tankerMarker = L.marker([startLat, startLng], { icon: tankerIcon }).addTo(map).bindPopup('<b>Tanker MB-047</b><br>En Route to you');

    // Route polyline
    L.polyline([origin, destination], {
        color: '#00c6ff',
        weight: 3,
        opacity: 0.6,
        dashArray: '8, 6'
    }).addTo(map);

    // Animate tanker towards destination
    let progress = 0.68;
    liveInterval = setInterval(() => {
        progress = Math.min(progress + 0.005, 1);
        const lat = origin[0] + (destination[0] - origin[0]) * progress;
        const lng = origin[1] + (destination[1] - origin[1]) * progress;
        tankerMarker.setLatLng([lat, lng]);

        const remaining = (1 - progress);
        const km = (remaining * 4.7).toFixed(1);
        const mins = Math.round(remaining * 45);

        const distEl = document.getElementById('liveDistance');
        const etaEl = document.getElementById('liveEta');
        const progEl = document.getElementById('routeProgress');

        if (distEl) distEl.textContent = km + ' km';
        if (etaEl) etaEl.textContent = mins + ' min';
        if (progEl) progEl.style.width = (progress * 100).toFixed(0) + '%';

        if (progress >= 1) {
            clearInterval(liveInterval);
            window.showToast('🚛 Tanker MB-047 has arrived at your location!', 'success');
        }
    }, 1500);
}

// Init on page load — default section is "book"
document.addEventListener('DOMContentLoaded', () => {
    switchSection('book');
});
