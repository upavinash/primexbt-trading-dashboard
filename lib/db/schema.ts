import { sql } from 'drizzle-orm';
import {
  integer,
  real,
  sqliteTable,
  text,
  unique,
} from 'drizzle-orm/sqlite-core';

// ─── Account Snapshots ────────────────────────────────────────────────────────
// One row per sync. Used to build the equity curve over time.
export const accountSnapshots = sqliteTable('account_snapshots', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  snapshotTime: integer('snapshot_time', { mode: 'timestamp_ms' }).notNull(),

  // Broker-reported fields from GET /v3/trading/metrics
  accountId: text('account_id').notNull(),
  balance: real('balance').notNull(),
  equity: real('equity').notNull(),
  realEquity: real('real_equity').notNull(),
  crossEquity: real('cross_equity').notNull(),
  isolatedEquity: real('isolated_equity').notNull(),
  upl: real('upl').notNull(),
  availableMargin: real('available_margin').notNull(),
  usedMargin: real('used_margin').notNull(),
  maintenanceMargin: real('maintenance_margin').notNull(),
  marginRatio: real('margin_ratio').notNull(),
  openPositions: integer('open_positions').notNull(),
  openOrders: integer('open_orders').notNull(),
  currency: text('currency').notNull(),
  positionMode: text('position_mode').notNull(),
  accountType: text('account_type').notNull(),
  rawJson: text('raw_json').notNull(),
});

// ─── Fills (Historical Executions) ───────────────────────────────────────────
// Primary P&L data source. Fill.rpl is broker-reported realized P&L.
// UNIQUE on broker fill id — idempotent sync.
export const fills = sqliteTable('fills', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fillId: integer('fill_id', { mode: 'number' }).notNull(),
  orderId: integer('order_id', { mode: 'number' }).notNull(),
  symbol: text('symbol').notNull(),
  side: text('side', { enum: ['BUY', 'SELL'] }).notNull(),
  liquidityType: text('liquidity_type', { enum: ['MAKER', 'TAKER'] }).notNull(),
  orderType: text('order_type'),
  qty: real('qty').notNull(),
  price: real('price'),
  fee: real('fee'),
  rpl: real('rpl'),
  currency: text('currency').notNull(),
  bboAsk: real('bbo_ask'),
  bboBid: real('bbo_bid'),
  executedAt: integer('executed_at', { mode: 'timestamp_ms' }).notNull(),
  syncedAt: integer('synced_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch('now') * 1000)`),
}, (t) => [
  unique('fills_fill_id_unique').on(t.fillId),
]);

// ─── Historical Orders ────────────────────────────────────────────────────────
// From POST /v3/trading/report/orders
export const ordersHistory = sqliteTable('orders_history', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderId: integer('order_id', { mode: 'number' }).notNull(),
  symbol: text('symbol').notNull(),
  side: text('side', { enum: ['BUY', 'SELL'] }).notNull(),
  type: text('type').notNull(),
  status: text('status').notNull(),
  qty: real('qty'),
  executedQty: real('executed_qty').notNull(),
  executedPrice: real('executed_price'),
  triggerPrice: real('trigger_price'),
  rpl: real('rpl'),
  roiPct: real('roi_pct'),
  fee: real('fee'),
  releasedMargin: real('released_margin'),
  currency: text('currency').notNull(),
  protective: integer('protective', { mode: 'boolean' }).notNull(),
  positionId: integer('position_id', { mode: 'number' }),
  originId: integer('origin_id', { mode: 'number' }),
  openReason: text('open_reason'),
  closeReason: text('close_reason'),
  closeResolution: text('close_resolution'),
  source: text('source'),
  placedAt: integer('placed_at', { mode: 'timestamp_ms' }).notNull(),
  executedAt: integer('executed_at', { mode: 'timestamp_ms' }),
  clientOrderId: text('client_order_id'),
  syncedAt: integer('synced_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch('now') * 1000)`),
}, (t) => [
  unique('orders_history_order_id_unique').on(t.orderId),
]);

// ─── Transfers ────────────────────────────────────────────────────────────────
// Deposits, withdrawals, financing charges, commissions, etc.
// From POST /v3/trading/report/transfers
export const transfers = sqliteTable('transfers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  transferId: integer('transfer_id', { mode: 'number' }).notNull(),
  type: text('type').notNull(), // DEPOSIT, WITHDRAWAL, COMMISSION, FINANCING, etc.
  fundsType: text('funds_type').notNull(), // BALANCE or BONUS
  qty: real('qty').notNull(),
  currency: text('currency').notNull(),
  amountAfter: real('amount_after').notNull(),
  equityAfter: real('equity_after'),
  totalFundsAfter: real('total_funds_after'),
  symbol: text('symbol'),
  fillId: integer('fill_id', { mode: 'number' }),
  comment: text('comment'),
  executedAt: integer('executed_at', { mode: 'timestamp_ms' }).notNull(),
  syncedAt: integer('synced_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch('now') * 1000)`),
}, (t) => [
  unique('transfers_transfer_id_unique').on(t.transferId),
]);

// ─── Open Positions (live snapshot) ──────────────────────────────────────────
// Overwritten on each sync from GET /v3/trading/positions
export const openPositions = sqliteTable('open_positions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  positionId: integer('position_id', { mode: 'number' }).notNull(),
  symbol: text('symbol').notNull(),
  side: text('side', { enum: ['BUY', 'SELL'] }).notNull(),
  qty: real('qty').notNull(),
  qtyCurrency: text('qty_currency').notNull(),
  exposure: real('exposure'),
  currency: text('currency').notNull(),
  openPrice: real('open_price').notNull(),
  currentPrice: real('current_price'),
  markPrice: real('mark_price').notNull(),
  upl: real('upl').notNull(),
  uplPct: real('upl_pct').notNull(),
  roePct: real('roe_pct').notNull(),
  liqPrice: real('liq_price'),
  margin: real('margin').notNull(),
  usedMargin: real('used_margin').notNull(),
  marginType: text('margin_type').notNull(),
  clientLeverage: real('client_leverage').notNull(),
  realLeverage: real('real_leverage').notNull(),
  dynamicLeverage: integer('dynamic_leverage', { mode: 'boolean' }).notNull(),
  stopLossPrice: real('stop_loss_price'),
  takeProfitPrice: real('take_profit_price'),
  closeFee: real('close_fee'),
  nextFinancingAmount: real('next_financing_amount'),
  nextFinancingTime: integer('next_financing_time', { mode: 'timestamp_ms' }),
  openTime: integer('open_time', { mode: 'timestamp_ms' }),
  snapshotTime: integer('snapshot_time', { mode: 'timestamp_ms' }).notNull(),
});

// ─── Sync Log ─────────────────────────────────────────────────────────────────
// Records every sync attempt — success, failure, counts.
export const syncLog = sqliteTable('sync_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  startedAt: integer('started_at', { mode: 'timestamp_ms' }).notNull(),
  completedAt: integer('completed_at', { mode: 'timestamp_ms' }),
  status: text('status', { enum: ['running', 'success', 'error'] }).notNull(),
  fillsSynced: integer('fills_synced').default(0),
  ordersSynced: integer('orders_synced').default(0),
  transfersSynced: integer('transfers_synced').default(0),
  positionsSynced: integer('positions_synced').default(0),
  errorMessage: text('error_message'),
});

// ─── Journal Entries ──────────────────────────────────────────────────────────
// User-authored trading journal entries.
export const journalEntries = sqliteTable('journal_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tradeDate: text('trade_date').notNull(), // ISO date string YYYY-MM-DD
  tradeTime: text('trade_time'), // e.g. "14:30"
  symbol: text('symbol'),
  side: text('side'), // BUY / SELL
  tradeStatus: text('trade_status'), // Win / Loss / Breakeven / Open
  entryPrice: real('entry_price'),
  exitPrice: real('exit_price'),
  size: real('size'),
  pnl: real('pnl'),
  notes: text('notes'), // Additional personal notes
  emotions: text('emotions'), // Calm, Confident, Patient, Fearful, Anxious, Greedy, FOMO, Frustrated, Angry
  tags: text('tags'), // JSON array of strategy tags
  mistakes: text('mistakes'), // JSON array of mistakes
  mistakesNotes: text('mistakes_notes'), // Multiline explanation of mistakes
  thinkingBefore: text('thinking_before'), // What was I thinking before entering?
  reasonWhy: text('reason_why'), // Why did I take this trade?
  feelingDuring: text('feeling_during'), // What was I feeling during the trade?
  reactionPnl: text('reaction_pnl'), // How did I react to profit or loss?
  whatDidRight: text('what_did_right'), // What did I do right?
  whatDidWrong: text('what_did_wrong'), // What did I do wrong?
  whatLearned: text('what_learned'), // What did I learn?
  doDifferently: text('do_differently'), // What will I do differently next time?
  ruleToFollow: text('rule_to_follow'), // What rule should I follow in my next trade?
  fillId: integer('fill_id', { mode: 'number' }), // optional link to a fill
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch('now') * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch('now') * 1000)`),
});

// Type exports for use throughout the app
export type AccountSnapshot = typeof accountSnapshots.$inferSelect;
export type Fill = typeof fills.$inferSelect;
export type OrderHistory = typeof ordersHistory.$inferSelect;
export type Transfer = typeof transfers.$inferSelect;
export type OpenPosition = typeof openPositions.$inferSelect;
export type SyncLog = typeof syncLog.$inferSelect;
export type JournalEntry = typeof journalEntries.$inferSelect;

export type NewFill = typeof fills.$inferInsert;
export type NewOrderHistory = typeof ordersHistory.$inferInsert;
export type NewTransfer = typeof transfers.$inferInsert;
export type NewOpenPosition = typeof openPositions.$inferInsert;
export type NewAccountSnapshot = typeof accountSnapshots.$inferInsert;
export type NewSyncLog = typeof syncLog.$inferInsert;
export type NewJournalEntry = typeof journalEntries.$inferInsert;
