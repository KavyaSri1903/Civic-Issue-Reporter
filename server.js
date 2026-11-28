const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Create uploads directory if missing
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

// Multer config
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB

// SQLite DB
const db = new sqlite3.Database('./reports.db', (err) => {
    if (err) console.error(err);
    else initDatabase();
});

// Init tables
function initDatabase() {
    db.run(`CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        address TEXT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        severity TEXT DEFAULT 'moderate',
        latitude REAL,
        longitude REAL,
        image_path TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    console.log('Database initialized');
}

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'OK' }));

// Submit report
app.post('/api/reports', upload.single('image'), (req, res) => {
    const { name, phone, address, title, description, category, severity, latitude, longitude } = req.body;
    const imagePath = req.file ? req.file.filename : null;

    if (!name || !phone || !title || !description || !category) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const query = `INSERT INTO reports 
        (name, phone, address, title, description, category, severity, latitude, longitude, image_path) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    db.run(query, [name, phone, address, title, description, category, severity || 'moderate', latitude, longitude, imagePath],
        function(err) {
            if (err) return res.status(500).json({ error: 'Failed to submit report' });
            res.json({ message: 'Report submitted', reportId: this.lastID });
        });
});

// Get all reports
app.get('/api/reports', (req, res) => {
    db.all('SELECT * FROM reports ORDER BY created_at DESC', (err, rows) => {
        if (err) return res.status(500).json({ error: 'Failed to fetch reports' });
        res.json(rows);
    });
});

// Serve HTML
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// Start server
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
