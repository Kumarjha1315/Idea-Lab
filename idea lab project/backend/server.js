/* ============================================================
   server.js — AquaRoute Express API Server
   Port: 3001
   
   Databases:
     backend/db/residents.db  — resident accounts + bookings
     backend/db/vendors.db    — vendor accounts + tankers + schedules

   Routes:
     /api/resident/*  → routes/resident.js
     /api/vendor/*    → routes/vendor.js
     /api/admin/*     → routes/admin.js
   ============================================================ */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// ──────────────────────────────────────────────
// Ensure db/ directory exists before routes open DBs
// ──────────────────────────────────────────────
const dbDir = path.join(__dirname, 'db');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
    console.log('[server] Created db/ directory');
}

// ──────────────────────────────────────────────
// Middleware
// ──────────────────────────────────────────────
app.use(cors({
    origin: [
        'http://127.0.0.1:5500',
        'http://localhost:5500',
        'http://127.0.0.1:3000',
        'http://localhost:3000',
        'null'   // allow file:// origin during local dev
    ],
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logger (dev-friendly)
app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// ──────────────────────────────────────────────
// Routes
// ──────────────────────────────────────────────
const residentRoutes = require('./routes/resident');
const vendorRoutes = require('./routes/vendor');
const adminRoutes = require('./routes/admin');

app.use('/api/resident', residentRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (_req, res) => {
    res.json({
        status: 'ok',
        service: 'AquaRoute API',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        databases: {
            residents: 'backend/db/residents.db',
            vendors: 'backend/db/vendors.db'
        }
    });
});

// 404 fallback
app.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
});

// Global error handler
app.use((err, _req, res, _next) => {
    console.error('[server error]', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
});

// ──────────────────────────────────────────────
// Start
// ──────────────────────────────────────────────
app.listen(PORT, () => {
    console.log('');
    console.log('╔══════════════════════════════════════════════╗');
    console.log('║   AquaRoute API Server  ·  v1.0.0            ║');
    console.log(`║   http://localhost:${PORT}                     ║`);
    console.log('║                                              ║');
    console.log('║   Residents DB : backend/db/residents.db     ║');
    console.log('║   Vendors DB   : backend/db/vendors.db       ║');
    console.log('╚══════════════════════════════════════════════╝');
    console.log('');
});
