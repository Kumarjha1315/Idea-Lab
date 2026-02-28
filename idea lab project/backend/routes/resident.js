/* ============================================================
   routes/resident.js — All /api/resident/* endpoints
   Connects to residents.db (SQLite) — isolated from vendor DB
   ============================================================ */

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const Database = require('better-sqlite3');
const { requireAuth, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// ──────────────────────────────────────────────
// Database Setup (residents.db)
// ──────────────────────────────────────────────
const DB_PATH = path.join(__dirname, '..', 'db', 'residents.db');
const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent performance
db.pragma('journal_mode = WAL');

// Create tables if they don't exist
db.exec(`
    CREATE TABLE IF NOT EXISTS residents (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name  TEXT    NOT NULL,
        last_name   TEXT    NOT NULL,
        email       TEXT    NOT NULL UNIQUE,
        mobile      TEXT    NOT NULL,
        password    TEXT    NOT NULL,
        created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bookings (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        resident_id   INTEGER NOT NULL REFERENCES residents(id),
        token_number  TEXT    NOT NULL,
        full_name     TEXT    NOT NULL,
        mobile        TEXT    NOT NULL,
        address       TEXT    NOT NULL,
        area          TEXT    NOT NULL,
        delivery_date TEXT    NOT NULL,
        time_slot     TEXT    NOT NULL,
        tanker_size   TEXT    NOT NULL,
        amount        INTEGER NOT NULL,
        instructions  TEXT,
        status        TEXT    DEFAULT 'Pending',
        tanker_id     TEXT,
        driver_name   TEXT,
        created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`);

// ──────────────────────────────────────────────
// POST /api/resident/register
// ──────────────────────────────────────────────
router.post('/register', async (req, res) => {
    try {
        const { firstName, lastName, email, mobile, password } = req.body;

        if (!firstName || !lastName || !email || !mobile || !password) {
            return res.status(400).json({ error: 'All fields are required.' });
        }
        if (!email.includes('@')) {
            return res.status(400).json({ error: 'Invalid email address.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        }

        // Check duplicate email
        const existing = db.prepare('SELECT id FROM residents WHERE email = ?').get(email);
        if (existing) {
            return res.status(409).json({ error: 'An account with this email already exists.' });
        }

        const hashedPwd = await bcrypt.hash(password, 10);
        const result = db.prepare(
            'INSERT INTO residents (first_name, last_name, email, mobile, password) VALUES (?, ?, ?, ?, ?)'
        ).run(firstName, lastName, email, mobile, hashedPwd);

        const fullName = `${firstName} ${lastName}`;
        const token = jwt.sign(
            { id: result.lastInsertRowid, email, name: fullName, role: 'resident' },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        return res.status(201).json({
            message: 'Account created successfully!',
            token,
            user: { id: result.lastInsertRowid, name: fullName, email, role: 'resident' }
        });
    } catch (err) {
        console.error('[resident/register]', err);
        return res.status(500).json({ error: 'Server error during registration.' });
    }
});

// ──────────────────────────────────────────────
// POST /api/resident/login
// ──────────────────────────────────────────────
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        const resident = db.prepare('SELECT * FROM residents WHERE email = ?').get(email);
        if (!resident) {
            return res.status(401).json({ error: 'No resident account found with this email.' });
        }

        const match = await bcrypt.compare(password, resident.password);
        if (!match) {
            return res.status(401).json({ error: 'Incorrect password.' });
        }

        const fullName = `${resident.first_name} ${resident.last_name}`;
        const token = jwt.sign(
            { id: resident.id, email, name: fullName, role: 'resident' },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        return res.json({
            message: 'Login successful!',
            token,
            user: { id: resident.id, name: fullName, email, mobile: resident.mobile, role: 'resident' }
        });
    } catch (err) {
        console.error('[resident/login]', err);
        return res.status(500).json({ error: 'Server error during login.' });
    }
});

// ──────────────────────────────────────────────
// GET /api/resident/profile  [PROTECTED]
// ──────────────────────────────────────────────
router.get('/profile', requireAuth('resident'), (req, res) => {
    try {
        const resident = db.prepare(
            'SELECT id, first_name, last_name, email, mobile, created_at FROM residents WHERE id = ?'
        ).get(req.user.id);

        if (!resident) return res.status(404).json({ error: 'Resident not found.' });

        return res.json({
            id: resident.id,
            name: `${resident.first_name} ${resident.last_name}`,
            email: resident.email,
            mobile: resident.mobile,
            memberSince: resident.created_at,
            role: 'resident'
        });
    } catch (err) {
        console.error('[resident/profile]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

// ──────────────────────────────────────────────
// POST /api/resident/bookings  [PROTECTED]
// ──────────────────────────────────────────────
router.post('/bookings', requireAuth('resident'), (req, res) => {
    try {
        const {
            fullName, mobile, address, area,
            deliveryDate, timeSlot, tankerSize, instructions
        } = req.body;

        if (!fullName || !mobile || !address || !area || !deliveryDate || !timeSlot || !tankerSize) {
            return res.status(400).json({ error: 'All booking fields are required.' });
        }

        // Generate token number and calculate amount
        const tokenNum = String(Math.floor(Math.random() * 900) + 100);
        const amountMap = { '5000': 800, '10000': 1400, '20000': 2500 };
        const sizeKey = tankerSize.replace(/[^0-9]/g, '').substring(0, 5);
        const amount = amountMap[sizeKey] || 1400;

        // Assign random tanker (mock)
        const tankers = ['MB-047', 'MB-023', 'MB-031'];
        const tankerAssigned = tankers[Math.floor(Math.random() * tankers.length)];
        const drivers = { 'MB-047': 'Suresh Kumar', 'MB-023': 'Anil Patil', 'MB-031': 'Raju Yadav' };

        const result = db.prepare(`
            INSERT INTO bookings
              (resident_id, token_number, full_name, mobile, address, area,
               delivery_date, time_slot, tanker_size, amount, instructions, status, tanker_id, driver_name)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?, ?)
        `).run(
            req.user.id, tokenNum, fullName, mobile, address, area,
            deliveryDate, timeSlot, tankerSize, amount, instructions || '',
            tankerAssigned, drivers[tankerAssigned]
        );

        return res.status(201).json({
            message: 'Booking confirmed!',
            booking: {
                id: result.lastInsertRowid,
                tokenNumber: tokenNum,
                tanker: tankerAssigned,
                driver: drivers[tankerAssigned],
                amount,
                status: 'Confirmed'
            }
        });
    } catch (err) {
        console.error('[resident/bookings POST]', err);
        return res.status(500).json({ error: 'Server error creating booking.' });
    }
});

// ──────────────────────────────────────────────
// GET /api/resident/bookings  [PROTECTED]
// ──────────────────────────────────────────────
router.get('/bookings', requireAuth('resident'), (req, res) => {
    try {
        const bookings = db.prepare(
            'SELECT * FROM bookings WHERE resident_id = ? ORDER BY created_at DESC'
        ).all(req.user.id);

        return res.json({ bookings });
    } catch (err) {
        console.error('[resident/bookings GET]', err);
        return res.status(500).json({ error: 'Server error fetching bookings.' });
    }
});

// ──────────────────────────────────────────────
// PATCH /api/resident/bookings/:id/cancel  [PROTECTED]
// ──────────────────────────────────────────────
router.patch('/bookings/:id/cancel', requireAuth('resident'), (req, res) => {
    try {
        const booking = db.prepare(
            'SELECT * FROM bookings WHERE id = ? AND resident_id = ?'
        ).get(req.params.id, req.user.id);

        if (!booking) return res.status(404).json({ error: 'Booking not found.' });
        if (booking.status === 'Delivered') {
            return res.status(400).json({ error: 'Cannot cancel a completed delivery.' });
        }

        db.prepare("UPDATE bookings SET status = 'Cancelled' WHERE id = ?").run(req.params.id);
        return res.json({ message: 'Booking cancelled.' });
    } catch (err) {
        console.error('[resident/bookings CANCEL]', err);
        return res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
