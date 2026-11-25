import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'

let db: Database.Database | null = null

export function getDb() {
  if (db) return db
  const dir = join(app.getPath('userData'), 'autodocs')
  mkdirSync(dir, { recursive: true })
  db = new Database(join(dir, 'autodocs.db'))
  db.pragma('journal_mode = WAL')
  migrate(db)
  return db
}

function migrate(d: Database.Database) {
  d.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT,
      source TEXT,
      rootPath TEXT,
      createdAt TEXT,
      meta TEXT
    );
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      projectId TEXT,
      path TEXT,
      language TEXT,
      content TEXT,
      size INTEGER
    );
    CREATE TABLE IF NOT EXISTS symbols (
      id TEXT PRIMARY KEY,
      projectId TEXT,
      filePath TEXT,
      name TEXT,
      kind TEXT,
      signature TEXT,
      startLine INTEGER,
      endLine INTEGER,
      exported INTEGER
    );
    CREATE TABLE IF NOT EXISTS chunks (
      id TEXT PRIMARY KEY,
      projectId TEXT,
      filePath TEXT,
      startLine INTEGER,
      endLine INTEGER,
      text TEXT,
      embedding TEXT
    );
    CREATE TABLE IF NOT EXISTS docs (
      id TEXT PRIMARY KEY,
      projectId TEXT,
      type TEXT,
      title TEXT,
      content TEXT,
      confidence REAL,
      status TEXT,
      createdAt TEXT
    );
    CREATE TABLE IF NOT EXISTS review_items (
      id TEXT PRIMARY KEY,
      projectId TEXT,
      docId TEXT,
      section TEXT,
      reason TEXT,
      content TEXT,
      status TEXT
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `)
}