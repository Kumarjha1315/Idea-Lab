/* ============================================================
   routes/vendor.js — All /api/vendor/* endpoints
   Connects to vendors.db (SQLite) — separate from residents.db
   ============================================================ */

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const Database = require('better-sqlite3');
const { requireAuth, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// ──────────────────────────────────────────────
// Database Setup (vendors.db)
// ──────────────────────────────────────────────
const DB_PATH = path.join(__dirname, '..', 'db', 'vendors.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');

db.exec(`
    CREATE TABLE IF NOT EXISTS vendors (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name    TEXT    NOT NULL,
        last_name     TEXT    NOT NULL,
        email         TEXT    NOT NULL UNIQUE,
        mobile        TEXT    NOT NULL,
        company       TEXT    NOT NULL,
        tanker_count  TEXT    NOT NULL,
        password      TEXT    NOT NULL,
        rating        REAL    DEFAULT 4.5,
        created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tankers (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        vendor_id   INTEGER NOT NULL REFERENCES vendors(id),
        vehicle_id  TEXT    NOT NULL,
        capacity    TEXT    NOT NULL,
        fuel_type   TEXT    NOT NULL DEFAULT 'Diesel',
        driver_name TEXT    NOT NULL,
        driver_phone TEXT   NOT NULL,
        status      TEXT    DEFAULT 'Active',
        fill_level  INTEGER DEFAULT 100,
        created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS schedules (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        vendor_id     INTEGER NOT NULL REFERENCES vendors(id),
        tanker_id     INTEGER REFERENCES tankers(id),
        delivery_num  INTEGER NOT NULL,
        time_slot     TEXT    NOT NULL,
        area          TEXT    NOT NULL,
        customer_name TEXT    NOT NULL,
        volume        TEXT    NOT NULL,
        status        TEXT    DEFAULT 'Upcoming',
        booking_token TEXT,
        delivery_date TEXT    NOT NULL,
        created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`);

// ──────────────────────────────────────────────
// Helper: seed demo tankers for new vendor
// ──────────────────────────────────────────────
function seedVendorTankers(vendorId) {
    const tankerData = [
        { vehicle_id: 'MB-047', capacity: '10,000 L', fuel_type: 'Diesel', driver_name: 'Suresh Kumar', driver_phone: '+91 98700 12345', status: 'Active', fill_level: 72 },
        { vehicle_id: 'MB-023', capacity: '10,000 L', fuel_type: 'Diesel', driver_name: 'Anil Patil', driver_phone: '+91 99200 34567', status: 'Active', fill_level: 100 },
        { vehicle_id: 'MB-031', capacity: '20,000 L', fuel_type: 'CNG', driver_name: 'Raju Yadav', driver_phone: '+91 87654 32100', status: 'Active', fill_level: 55 },
        { vehicle_id: 'MB-009', capacity: '5,000 L', fuel_type: 'Diesel', driver_name: 'TBD', driver_phone: 'N/A', status: 'Inactive', fill_level: 0 },
    ];

    const insert = db.prepare(`
        INSERT INTO tankers (vendor_id, vehicle_id, capacity, fuel_type, driver_name, driver_phone, status, fill_level)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const t of tankerData) {
        insert.run(vendorId, t.vehicle_id, t.capacity, t.fuel_type, t.driver_name, t.driver_phone, t.status, t.fill_level);
    }
}

function seedVendorSchedule(vendorId) {
    const today = new Date().toISOString().split('T')[0];
    const scheduleData = [
        { delivery_num: 1, time_slot: '06:30', area: 'Mira Road East', customer_name: 'Ramesh Sharma', volume: '10,000 L', status: 'Completed', booking_token: '#001' },
        { delivery_num: 2, time_slot: '08:00', area: 'Shanti Nagar', customer_name: 'Priya Desai', volume: '5,000 L', status: 'Completed', booking_token: '#002' },
        { delivery_num: 3, time_slot: '10:00', area: 'Bhayandar East', customer_name: 'Token #042', volume: '10,000 L', status: 'In Progress', booking_token: '#042' },
        { delivery_num: 4, time_slot: '12:30', area: 'Navghar', customer_name: 'Society Complex', volume: '20,000 L', status: 'Upcoming', booking_token: '#012' },
        { delivery_num: 5, time_slot: '14:00', area: 'Kashimira', customer_name: 'Vikas Nair', volume: '10,000 L', status: 'Upcoming', booking_token: '#015' },
        { delivery_num: 6, time_slot: '16:30', area: 'Mira Road West', customer_name: 'Residential Complex', volume: '20,000 L', status: 'Upcoming', booking_token: '#018' },
        { delivery_num: 7, time_slot: '18:00', area: 'Bhayandar West', customer_name: 'Kavita Mehta', volume: '10,000 L', status: 'Upcoming', booking_token: '#021' },
    ];

    const insert = db.prepare(`
        INSERT INTO schedules (vendor_id, delivery_num, time_slot, area, customer_name, volume, status, booking_token, delivery_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const s of scheduleData) {
        insert.run(vendorId, s.delivery_num, s.time_slot, s.area, s.customer_name, s.volume, s.status, s.booking_token, today);
    }
}

// ──────────────────────────────────────────────
// POST /api/vendor/register
// ──────────────────────────────────────────────
router.post('/register', async (req, res) => {
    try {
        const { firstName, lastName, email, mobile, company, tankerCount, password } = req.body;

        if (!firstName || !lastName || !email || !mobile || !company || !tankerCount || !password) {
            return res.status(400).json({ error: 'All fields are required.' });
        }
        if (!email.includes('@')) {
            return res.status(400).json({ error: 'Invalid email address.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        }

        const existing = db.prepare('SELECT id FROM vendors WHERE email = ?').get(email);
        if (existing) {
            return res.status(409).json({ error: 'A vendor account with this email already exists.' });
        }

        const hashedPwd = await bcrypt.hash(password, 10);
        const result = db.prepare(`
            INSERT INTO vendors (first_name, last_name, email, mobile, company, tanker_count, password)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(firstName, lastName, email, mobile, company, tankerCount, hashedPwd);

        const vendorId = result.lastInsertRowid;

        // Seed demo tankers and schedule for this new vendor
        seedVendorTankers(vendorId);
        seedVendorSchedule(vendorId);

        const fullName = `${firstName} ${lastName}`;
        const token = jwt.sign(
            { id: vendorId, email, name: fullName, company, role: 'vendor' },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        return res.status(201).json({
            message: 'Vendor account created successfully!',
            token,
            user: { id: vendorId, name: fullName, email, company, role: 'vendor' }
        });
    } catch (err) {
        console.error('[vendor/register]', err);
        return res.status(500).json({ error: 'Server error during registration.' });
    }
});

// ──────────────────────────────────────────────
// POST /api/vendor/login
// ──────────────────────────────────────────────
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        const vendor = db.prepare('SELECT * FROM vendors WHERE email = ?').get(email);
        if (!vendor) {
            return res.status(401).json({ error: 'No vendor account found with this email.' });
        }

        const match = await bcrypt.compare(password, vendor.password);
        if (!match) {
            return res.status(401).json({ error: 'Incorrect password.' });
        }

        const fullName = `${vendor.first_name} ${vendor.last_name}`;
        const token = jwt.sign(
            { id: vendor.id, email, name: fullName, company: vendor.company, role: 'vendor' },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        return res.json({
            message: 'Login successful!',
            token,
            user: { id: vendor.id, name: fullName, email, company: vendor.company, mobile: vendor.mobile, role: 'vendor' }
        });
    } catch (err) {
        console.error('[vendor/login]', err);
        return res.status(500).json({ error: 'Server error during login.' });
    }
});

// ──────────────────────────────────────────────
// GET /api/vendor/profile  [PROTECTED]
// ──────────────────────────────────────────────
router.get('/profile', requireAuth('vendor'), (req, res) => {
    try {
        const vendor = db.prepare(
            'SELECT id, first_name, last_name, email, mobile, company, tanker_count, rating, created_at FROM vendors WHERE id = ?'
        ).get(req.user.id);

        if (!vendor) return res.status(404).json({ error: 'Vendor not found.' });

        return res.json({
            id: vendor.id,
            name: `${vendor.first_name} ${vendor.last_name}`,
            email: vendor.email,
            mobile: vendor.mobile,
            company: vendor.company,
            tankerCount: vendor.tanker_count,
            rating: vendor.rating,
            memberSince: vendor.created_at,
            role: 'vendor'
        });
    } catch (err) {
        console.error('[vendor/profile]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

// ──────────────────────────────────────────────
// GET /api/vendor/tankers  [PROTECTED]
// ──────────────────────────────────────────────
router.get('/tankers', requireAuth('vendor'), (req, res) => {
    try {
        const tankers = db.prepare(
            'SELECT * FROM tankers WHERE vendor_id = ? ORDER BY id'
        ).all(req.user.id);

        return res.json({ tankers });
    } catch (err) {
        console.error('[vendor/tankers GET]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

// ──────────────────────────────────────────────
// PATCH /api/vendor/tankers/:id  [PROTECTED]
// ──────────────────────────────────────────────
router.patch('/tankers/:id', requireAuth('vendor'), (req, res) => {
    try {
        const tanker = db.prepare(
            'SELECT * FROM tankers WHERE id = ? AND vendor_id = ?'
        ).get(req.params.id, req.user.id);

        if (!tanker) return res.status(404).json({ error: 'Tanker not found.' });

        const { status, fillLevel } = req.body;
        const updates = [];
        const params = [];

        if (status !== undefined) { updates.push('status = ?'); params.push(status); }
        if (fillLevel !== undefined) { updates.push('fill_level = ?'); params.push(fillLevel); }

        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update.' });
        }

        params.push(req.params.id);
        db.prepare(`UPDATE tankers SET ${updates.join(', ')} WHERE id = ?`).run(...params);

        const updated = db.prepare('SELECT * FROM tankers WHERE id = ?').get(req.params.id);
        return res.json({ message: 'Tanker updated.', tanker: updated });
    } catch (err) {
        console.error('[vendor/tankers PATCH]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

// ──────────────────────────────────────────────
// GET /api/vendor/schedule  [PROTECTED]
// ──────────────────────────────────────────────
router.get('/schedule', requireAuth('vendor'), (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const schedule = db.prepare(
            'SELECT * FROM schedules WHERE vendor_id = ? AND delivery_date = ? ORDER BY delivery_num'
        ).all(req.user.id, today);

        return res.json({ schedule, date: today });
    } catch (err) {
        console.error('[vendor/schedule]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

// ──────────────────────────────────────────────
// GET /api/vendor/earnings  [PROTECTED]
// ──────────────────────────────────────────────
router.get('/earnings', requireAuth('vendor'), (req, res) => {
    try {
        // Return static mock earnings summary for now
        return res.json({
            today: { amount: 12400, change: '+18%' },
            thisWeek: { amount: 68000, change: '+12%' },
            thisMonth: { amount: 210000, change: '+7%' },
            totalDeliveries: 847,
            weekly: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                data: [8200, 9500, 7800, 11200, 10400, 13800, 12400]
            },
            byTanker: {
                labels: ['MB-047', 'MB-023', 'MB-031', 'MB-009'],
                data: [38, 31, 24, 7]
            }
        });
    } catch (err) {
        console.error('[vendor/earnings]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
