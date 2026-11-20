import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { db } from './index';
import path from 'path';

/**
 * Runs all pending Drizzle migrations.
 * Call this on app startup (in layout.tsx server component or a startup script).
 */
export async function runMigrations() {
  try {
    migrate(db, {
      migrationsFolder: path.join(process.cwd(), 'drizzle'),
    });
    console.log('[DB] Migrations applied successfully');
  } catch (error) {
    console.error('[DB] Migration error:', error);
    throw error;
  }
}

/**
 * Initialise the database with CREATE TABLE IF NOT EXISTS statements.
 * Used as an alternative to migrations for initial setup.
 */
let isInitialized = false;

export function initDb() {
  if (isInitialized) return;
  const sqlite = (db as any).session?.client;
  if (!sqlite) return;
  
  try {
    sqlite.exec(`
    CREATE TABLE IF NOT EXISTS account_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      snapshot_time INTEGER NOT NULL,
      account_id TEXT NOT NULL,
      balance REAL NOT NULL,
      equity REAL NOT NULL,
      real_equity REAL NOT NULL,
      cross_equity REAL NOT NULL,
      isolated_equity REAL NOT NULL,
      upl REAL NOT NULL,
      available_margin REAL NOT NULL,
      used_margin REAL NOT NULL,
      maintenance_margin REAL NOT NULL,
      margin_ratio REAL NOT NULL,
      open_positions INTEGER NOT NULL,
      open_orders INTEGER NOT NULL,
      currency TEXT NOT NULL,
      position_mode TEXT NOT NULL,
      account_type TEXT NOT NULL,
      raw_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fill_id INTEGER NOT NULL,
      order_id INTEGER NOT NULL,
      symbol TEXT NOT NULL,
      side TEXT NOT NULL,
      liquidity_type TEXT NOT NULL,
      order_type TEXT,
      qty REAL NOT NULL,
      price REAL,
      fee REAL,
      rpl REAL,
      currency TEXT NOT NULL,
      bbo_ask REAL,
      bbo_bid REAL,
      executed_at INTEGER NOT NULL,
      synced_at INTEGER NOT NULL DEFAULT (unixepoch('now') * 1000),
      UNIQUE(fill_id)
    );

    CREATE TABLE IF NOT EXISTS orders_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      symbol TEXT NOT NULL,
      side TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL,
      qty REAL,
      executed_qty REAL NOT NULL,
      executed_price REAL,
      trigger_price REAL,
      rpl REAL,
      roi_pct REAL,
      fee REAL,
      released_margin REAL,
      currency TEXT NOT NULL,
      protective INTEGER NOT NULL,
      position_id INTEGER,
      origin_id INTEGER,
      open_reason TEXT,
      close_reason TEXT,
      close_resolution TEXT,
      source TEXT,
      placed_at INTEGER NOT NULL,
      executed_at INTEGER,
      client_order_id TEXT,
      synced_at INTEGER NOT NULL DEFAULT (unixepoch('now') * 1000),
      UNIQUE(order_id)
    );

    CREATE TABLE IF NOT EXISTS transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transfer_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      funds_type TEXT NOT NULL,
      qty REAL NOT NULL,
      currency TEXT NOT NULL,
      amount_after REAL NOT NULL,
      equity_after REAL,
      total_funds_after REAL,
      symbol TEXT,
      fill_id INTEGER,
      comment TEXT,
      executed_at INTEGER NOT NULL,
      synced_at INTEGER NOT NULL DEFAULT (unixepoch('now') * 1000),
      UNIQUE(transfer_id)
    );

    CREATE TABLE IF NOT EXISTS open_positions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      position_id INTEGER NOT NULL,
      symbol TEXT NOT NULL,
      side TEXT NOT NULL,
      qty REAL NOT NULL,
      qty_currency TEXT NOT NULL,
      exposure REAL,
      currency TEXT NOT NULL,
      open_price REAL NOT NULL,
      current_price REAL,
      mark_price REAL NOT NULL,
      upl REAL NOT NULL,
      upl_pct REAL NOT NULL,
      roe_pct REAL NOT NULL,
      liq_price REAL,
      margin REAL NOT NULL,
      used_margin REAL NOT NULL,
      margin_type TEXT NOT NULL,
      client_leverage REAL NOT NULL,
      real_leverage REAL NOT NULL,
      dynamic_leverage INTEGER NOT NULL,
      stop_loss_price REAL,
      take_profit_price REAL,
      close_fee REAL,
      next_financing_amount REAL,
      next_financing_time INTEGER,
      open_time INTEGER,
      snapshot_time INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at INTEGER NOT NULL,
      completed_at INTEGER,
      status TEXT NOT NULL,
      fills_synced INTEGER DEFAULT 0,
      orders_synced INTEGER DEFAULT 0,
      transfers_synced INTEGER DEFAULT 0,
      positions_synced INTEGER DEFAULT 0,
      error_message TEXT
    );

    CREATE TABLE IF NOT EXISTS journal_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      trade_date TEXT NOT NULL,
      trade_time TEXT,
      symbol TEXT,
      side TEXT,
      trade_status TEXT,
      entry_price REAL,
      exit_price REAL,
      size REAL,
      pnl REAL,
      notes TEXT,
      emotions TEXT,
      tags TEXT,
      mistakes TEXT,
      mistakes_notes TEXT,
      thinking_before TEXT,
      reason_why TEXT,
      feeling_during TEXT,
      reaction_pnl TEXT,
      what_did_right TEXT,
      what_did_wrong TEXT,
      what_learned TEXT,
      do_differently TEXT,
      rule_to_follow TEXT,
      fill_id INTEGER,
      created_at INTEGER NOT NULL DEFAULT (unixepoch('now') * 1000),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch('now') * 1000)
    );
    `);
    isInitialized = true;
  } catch (err: any) {
    if (err?.code !== 'SQLITE_BUSY') {
      console.error('[DB] initDb error:', err);
    }
  }
}
