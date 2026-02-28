/* ========================================================
   auth.js — AquaRoute Auth Helper (JWT + backend-aware)
   ======================================================== */

const TOKEN_KEY = 'aquaroute_token';
const USER_KEY = 'aquaroute_user';

// Save session after login/register (called by login pages after API success)
function authSave(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}

// Get current user object (or null)
function authGet() {
    try {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
}

// Get the JWT token string
function authToken() {
    return localStorage.getItem(TOKEN_KEY) || null;
}

// Clear session (logout)
function authLogout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

// Guard: call at top of each protected page
// role = 'resident' | 'vendor' | 'admin'
function authGuard(requiredRole) {
    const user = authGet();
    if (!user || !authToken()) {
        // Not logged in
        if (requiredRole === 'admin') {
            window.location.replace('admin-login.html');
        } else if (requiredRole === 'vendor') {
            window.location.replace('vendor-login.html');
        } else {
            window.location.replace('resident-login.html');
        }
        return false;
    }
    if (user.role !== requiredRole) {
        if (requiredRole === 'admin') {
            window.location.replace('admin-login.html');
        } else if (requiredRole === 'vendor') {
            window.location.replace('vendor-login.html');
        } else {
            window.location.replace('resident-login.html');
        }
        return false;
    }
    return true;
}

// Inject user info + logout button into navbar
function authInjectNavbar(role) {
    const user = authGet();
    if (!user) return;

    const cta = document.querySelector('.navbar-cta');
    if (!cta) return;

    // Show company name for vendors, personal name for residents
    const displayName = (role === 'vendor' && user.company)
        ? user.company
        : user.name;

    const pill = document.createElement('div');
    pill.className = 'user-pill';
    pill.innerHTML = `
    <span class="user-avatar">${user.name.charAt(0).toUpperCase()}</span>
    <span class="user-name">${displayName.split(' ')[0]}</span>
  `;

    const logoutBtn = document.createElement('button');
    logoutBtn.className = 'btn-nav-role logout-btn';
    logoutBtn.innerHTML = '🚪 Logout';
    logoutBtn.onclick = () => {
        authLogout();
        if (role === 'admin') {
            window.location.href = 'admin-login.html';
        } else if (role === 'vendor') {
            window.location.href = 'vendor-login.html';
        } else {
            window.location.href = 'resident-login.html';
        }
    };

    cta.insertBefore(logoutBtn, cta.firstChild);
    cta.insertBefore(pill, cta.firstChild);
}

// Expose globally
window.authSave = authSave;
window.authGet = authGet;
window.authToken = authToken;
window.authLogout = authLogout;
window.authGuard = authGuard;
window.authInjectNavbar = authInjectNavbar;
