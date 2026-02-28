/* ============================================================
   routes/admin.js — All /api/admin/* endpoints
   Uses both residents.db and vendors.db for stats
   ============================================================ */

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const Database = require('better-sqlite3');
const { requireAuth, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// Open both databases for cross-database stats
const residentsDb = new Database(path.join(__dirname, '..', 'db', 'residents.db'));
const vendorsDb = new Database(path.join(__dirname, '..', 'db', 'vendors.db'));

// Hardcoded admin credentials (in production: use env vars or a separate admin table)
const ADMIN_EMAIL = 'admin@aquaroute.in';
const ADMIN_PASSWORD = 'aquaadmin2026';  // stored as bcrypt hash would be best

// ──────────────────────────────────────────────
// POST /api/admin/login
// ──────────────────────────────────────────────
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
            return res.status(401).json({ error: 'Invalid admin credentials.' });
        }

        const token = jwt.sign(
            { id: 0, email, name: 'Administrator', role: 'admin' },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        return res.json({
            message: 'Admin login successful!',
            token,
            user: { name: 'Administrator', email, role: 'admin' }
        });
    } catch (err) {
        console.error('[admin/login]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

// ──────────────────────────────────────────────
// GET /api/admin/stats  [PROTECTED]
// ──────────────────────────────────────────────
router.get('/stats', requireAuth('admin'), (req, res) => {
    try {
        // Residents stats
        const totalResidents = residentsDb.prepare('SELECT COUNT(*) as cnt FROM residents').get().cnt;
        const totalBookings = residentsDb.prepare('SELECT COUNT(*) as cnt FROM bookings').get().cnt;
        const activeBookings = residentsDb.prepare(
            "SELECT COUNT(*) as cnt FROM bookings WHERE status IN ('Confirmed','En Route','In Progress')"
        ).get().cnt;

        // Vendors stats
        const totalVendors = vendorsDb.prepare('SELECT COUNT(*) as cnt FROM vendors').get().cnt;
        const totalTankers = vendorsDb.prepare('SELECT COUNT(*) as cnt FROM tankers').get().cnt;
        const activeTankers = vendorsDb.prepare("SELECT COUNT(*) as cnt FROM tankers WHERE status = 'Active'").get().cnt;

        return res.json({
            residents: {
                total: totalResidents,
                bookings: totalBookings,
                activeBookings
            },
            vendors: {
                total: totalVendors,
                totalTankers,
                activeTankers
            },
            system: {
                uptime: process.uptime(),
                timestamp: new Date().toISOString()
            }
        });
    } catch (err) {
        console.error('[admin/stats]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

// ──────────────────────────────────────────────
// GET /api/admin/residents  [PROTECTED]
// ──────────────────────────────────────────────
router.get('/residents', requireAuth('admin'), (req, res) => {
    try {
        const residents = residentsDb.prepare(
            'SELECT id, first_name, last_name, email, mobile, created_at FROM residents ORDER BY created_at DESC'
        ).all();

        return res.json({ residents });
    } catch (err) {
        console.error('[admin/residents]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

// ──────────────────────────────────────────────
// GET /api/admin/vendors  [PROTECTED]
// ──────────────────────────────────────────────
router.get('/vendors', requireAuth('admin'), (req, res) => {
    try {
        const vendors = vendorsDb.prepare(
            'SELECT id, first_name, last_name, email, mobile, company, tanker_count, rating, created_at FROM vendors ORDER BY created_at DESC'
        ).all();

        return res.json({ vendors });
    } catch (err) {
        console.error('[admin/vendors]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

// ──────────────────────────────────────────────
// GET /api/admin/bookings  [PROTECTED]
// ──────────────────────────────────────────────
router.get('/bookings', requireAuth('admin'), (req, res) => {
    try {
        const bookings = residentsDb.prepare(
            'SELECT * FROM bookings ORDER BY created_at DESC LIMIT 100'
        ).all();

        return res.json({ bookings });
    } catch (err) {
        console.error('[admin/bookings]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
