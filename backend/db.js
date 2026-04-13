const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'soyagaci.db');

let db = null;

function saveDb() {
  const data = db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

async function initDb() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS persons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      birth_year INTEGER,
      death_year INTEGER,
      gender TEXT DEFAULT 'male',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS relationships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      person1_id INTEGER NOT NULL,
      person2_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      UNIQUE(person1_id, person2_id, type)
    )
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_rel_p1 ON relationships(person1_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_rel_p2 ON relationships(person2_id)`);

  saveDb();
  return db;
}

function getDb() {
  return db;
}

// sql.js için yardımcı fonksiyonlar
function all(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function get(sql, params = []) {
  const rows = all(sql, params);
  return rows[0] || null;
}

function run(sql, params = []) {
  db.run(sql, params);
  const lastId = db.exec('SELECT last_insert_rowid() as id')[0];
  const changes = db.exec('SELECT changes() as c')[0];
  saveDb();
  return {
    lastInsertRowid: lastId ? lastId.values[0][0] : null,
    changes: changes ? changes.values[0][0] : 0
  };
}

module.exports = { initDb, getDb, all, get, run, saveDb };
