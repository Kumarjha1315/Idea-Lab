/* ============================================================
   middleware/auth.js — JWT verification for protected routes
   ============================================================ */

const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'aquaroute-super-secret-2026';

/**
 * Middleware factory. Pass the role ('resident' | 'vendor' | 'admin').
 * Verifies the Bearer token and checks the role matches.
 */
function requireAuth(role) {
    return function (req, res, next) {
        const header = req.headers['authorization'] || '';
        const token = header.startsWith('Bearer ') ? header.slice(7) : null;

        if (!token) {
            return res.status(401).json({ error: 'No token provided. Please log in.' });
        }

        try {
            const payload = jwt.verify(token, JWT_SECRET);
            if (payload.role !== role) {
                return res.status(403).json({ error: `Access denied. Expected role: ${role}` });
            }
            req.user = payload;  // { id, email, name, role }
            next();
        } catch (err) {
            return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
        }
    };
}

module.exports = { requireAuth, JWT_SECRET };
