/* ============================================================
   api.js — AquaRoute Shared API Helper
   Wraps fetch() with base URL, auth headers, and JSON handling
   ============================================================ */

const API_BASE = 'http://localhost:3001/api';
const TOKEN_KEY = 'aquaroute_token';
const USER_KEY = 'aquaroute_user';

// ── Token Storage ─────────────────────────────

function apiSaveSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function apiGetToken() {
    return localStorage.getItem(TOKEN_KEY);
}

function apiGetUser() {
    try {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch { return null; }
}

function apiClearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

// ── Core Fetch Wrapper ────────────────────────

async function apiFetch(path, options = {}) {
    const token = apiGetToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(options.headers || {})
    };

    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers
    });

    let data;
    try {
        data = await response.json();
    } catch {
        data = { error: 'Server returned invalid response.' };
    }

    if (!response.ok) {
        throw new Error(data.error || `Request failed (${response.status})`);
    }

    return data;
}

// ── Convenience Methods ───────────────────────

const API = {
    get: (path) => apiFetch(path, { method: 'GET' }),
    post: (path, body) => apiFetch(path, { method: 'POST', body: JSON.stringify(body) }),
    patch: (path, body) => apiFetch(path, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: (path) => apiFetch(path, { method: 'DELETE' }),

    // ── Resident Auth
    residentRegister: (data) => API.post('/resident/register', data),
    residentLogin: (data) => API.post('/resident/login', data),
    residentProfile: () => API.get('/resident/profile'),

    // ── Resident Bookings
    getBookings: () => API.get('/resident/bookings'),
    createBooking: (data) => API.post('/resident/bookings', data),
    cancelBooking: (id) => API.patch(`/resident/bookings/${id}/cancel`, {}),

    // ── Vendor Auth
    vendorRegister: (data) => API.post('/vendor/register', data),
    vendorLogin: (data) => API.post('/vendor/login', data),
    vendorProfile: () => API.get('/vendor/profile'),

    // ── Vendor Fleet
    getTankers: () => API.get('/vendor/tankers'),
    updateTanker: (id, data) => API.patch(`/vendor/tankers/${id}`, data),
    getSchedule: () => API.get('/vendor/schedule'),
    getEarnings: () => API.get('/vendor/earnings'),

    // ── Admin
    adminLogin: (data) => API.post('/admin/login', data),
    adminStats: () => API.get('/admin/stats'),
};

// Expose globally
window.API = API;
window.apiSaveSession = apiSaveSession;
window.apiGetToken = apiGetToken;
window.apiGetUser = apiGetUser;
window.apiClearSession = apiClearSession;
