const Database = require('better-sqlite3');
const db = new Database('reports.db');

db.exec(`
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT,
  description TEXT,
  latitude REAL,
  longitude REAL,
  image_path TEXT,
  status TEXT DEFAULT 'new',
  category TEXT,
  invalid_reason TEXT,
  created_at DATETIME DEFAULT (datetime('now'))
);
`);

console.log('Initialized reports.db');
