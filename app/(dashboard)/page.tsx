import Link from 'next/link';
import { db } from '@/lib/db';
import { accountSnapshots, fills, openPositions, ordersHistory } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';

export default async function DashboardPage() {
  const hasApiKeys = !!(
    process.env.PRIMEXBT_API_KEY && process.env.PRIMEXBT_API_SECRET_BASE64
  );

  // Fetch latest snapshot if available
  let latestSnapshot: any = null;
  let activePositionsCount = 0;
  let recentFills: any[] = [];

  try {
    const [snapshot] = await db
      .select()
      .from(accountSnapshots)
      .orderBy(desc(accountSnapshots.snapshotTime))
      .limit(1);
    latestSnapshot = snapshot ?? null;

    const positions = await db.select().from(openPositions);
    activePositionsCount = positions.length;

    const rawFills = (db as any).session?.client?.prepare(`
      SELECT 
        f.id,
        f.fill_id as fillId,
        f.symbol,
        f.side,
        f.qty,
        f.price,
        f.fee,
        f.executed_at as executedAt,
        t.qty as settlementPnl
      FROM fills f
      LEFT JOIN transfers t ON f.fill_id = t.fill_id AND t.type = 'SETTLEMENT'
      ORDER BY f.executed_at DESC
      LIMIT 5
    `).all();
    recentFills = rawFills ?? [];
  } catch {
    // Database might be newly initialized
  }

  const balance = latestSnapshot ? `$${latestSnapshot.balance.toFixed(2)}` : '$0.00';
  const equity = latestSnapshot ? `$${latestSnapshot.equity.toFixed(2)}` : '$0.00';
  const upl = latestSnapshot ? latestSnapshot.upl : 0;
  const availableMargin = latestSnapshot ? `$${latestSnapshot.availableMargin.toFixed(2)}` : '$0.00';

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Welcome Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Welcome, Avinash</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Personal PrimeXBT trading analytics &amp; XAU/USD performance monitor
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link href="/settings" className="btn btn-secondary btn-sm">
            ⚙ Settings
          </Link>
          <Link href="/analytics" className="btn btn-primary btn-sm">
            ↗ View Analytics
          </Link>
        </div>
      </div>

      {/* Connection warning banner if no keys */}
      {!hasApiKeys && (
        <div className="connection-banner">
          <span style={{ fontSize: '1.25rem' }}>ℹ</span>
          <div style={{ flex: 1 }}>
            <strong style={{ color: 'var(--text-primary)' }}>PrimeXBT API Not Connected:</strong>{' '}
            To view your live account equity, positions, and sync trade history, add your PrimeXBT{' '}
            <code style={{ color: 'var(--accent-primary)', background: 'rgba(59,130,246,0.1)', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>
              read
            </code>{' '}
            API key and Ed25519 secret to <code style={{ color: 'var(--gold)', background: 'rgba(245,158,11,0.1)', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>.env.local</code>.
          </div>
          <Link href="/settings" className="btn btn-sm btn-secondary" style={{ marginLeft: 'auto' }}>
            Setup Guide →
          </Link>
        </div>
      )}

      {/* Core Metrics Grid */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Account Balance</div>
          <div className="metric-value">{balance}</div>
          <div className="metric-subtext">
            {latestSnapshot ? `${latestSnapshot.currency} · Broker-reported` : 'Awaiting sync'}
          </div>
          <div className="metric-icon" style={{ background: 'var(--accent-muted)', color: 'var(--accent-primary)' }}>
            $
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Total Equity</div>
          <div className="metric-value">{equity}</div>
          <div className="metric-subtext">
            {latestSnapshot ? 'Real-time equity' : 'Awaiting sync'}
          </div>
          <div className="metric-icon" style={{ background: 'var(--gold-muted)', color: 'var(--gold)' }}>
            ◈
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Unrealized P&amp;L</div>
          <div className={`metric-value ${upl > 0 ? 'text-positive' : upl < 0 ? 'text-negative' : ''}`}>
            {upl >= 0 ? `+$${upl.toFixed(2)}` : `-$${Math.abs(upl).toFixed(2)}`}
          </div>
          <div className="metric-subtext">
            {activePositionsCount} open position{activePositionsCount === 1 ? '' : 's'}
          </div>
          <div className="metric-icon" style={{ background: upl >= 0 ? 'var(--green-muted)' : 'var(--red-muted)', color: upl >= 0 ? 'var(--green)' : 'var(--red)' }}>
            {upl >= 0 ? '↗' : '↘'}
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Available Margin</div>
          <div className="metric-value">{availableMargin}</div>
          <div className="metric-subtext">
            {latestSnapshot ? `Margin ratio: ${(latestSnapshot.marginRatio * 100).toFixed(1)}%` : 'Awaiting sync'}
          </div>
          <div className="metric-icon" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
            🛡
          </div>
        </div>
      </div>

      {/* Secondary Dashboard Grid */}
      <div className="content-grid">
        {/* Open Positions Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Active Positions</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Real-time snapshot of open PrimeXBT trades
              </p>
            </div>
            <Link href="/positions" className="badge badge-blue">
              View All
            </Link>
          </div>
          <div className="card-body">
            {activePositionsCount === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">⊞</div>
                <div className="empty-state-title">No Open Positions</div>
                <div className="empty-state-desc">
                  {hasApiKeys
                    ? 'No positions currently open on your PrimeXBT account.'
                    : 'Configure your API keys to see your live open positions.'}
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--text-secondary)' }}>{activePositionsCount} active position(s)</p>
            )}
          </div>
        </div>

        {/* Multi-Asset Portfolio Breakdown */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Active Portfolio Pairs</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Multi-asset performance across all traded instruments
              </p>
            </div>
            <span className="badge badge-blue">ALL PAIRS</span>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.75rem' }}>
              <div style={{ padding: '0.65rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
                <div className="num-label">BTC/USDT</div>
                <div style={{ fontSize: '1rem', fontWeight: '700', color: '#38bdf8', marginTop: '0.2rem' }}>
                  202 fills
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--green)', marginTop: '0.15rem' }}>+$14.57 P&amp;L</div>
              </div>

              <div style={{ padding: '0.65rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
                <div className="num-label">XAU/USD</div>
                <div style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--gold)', marginTop: '0.2rem' }}>
                  132 fills
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--green)', marginTop: '0.15rem' }}>+$111.22 P&amp;L</div>
              </div>

              <div style={{ padding: '0.65rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
                <div className="num-label">BTC/USD</div>
                <div style={{ fontSize: '1rem', fontWeight: '700', color: '#a78bfa', marginTop: '0.2rem' }}>
                  12 fills
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--red)', marginTop: '0.15rem' }}>-$2.28 P&amp;L</div>
              </div>

              <div style={{ padding: '0.65rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
                <div className="num-label">CRUDE</div>
                <div style={{ fontSize: '1rem', fontWeight: '700', color: '#fb923c', marginTop: '0.2rem' }}>
                  6 fills
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--red)', marginTop: '0.15rem' }}>-$22.73 P&amp;L</div>
              </div>
            </div>

            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Total: 352 executions · 57.5% win rate
              </span>
              <Link href="/analytics" className="btn btn-secondary btn-sm">
                Trading Calendar &amp; Analytics →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity / Fills Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Recent Executions</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Latest fills synced from broker
            </p>
          </div>
          <Link href="/history" className="badge badge-gray">
            Full History
          </Link>
        </div>
        <div className="card-body">
          {recentFills.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">⊡</div>
              <div className="empty-state-title">No Executions Found</div>
              <div className="empty-state-desc">
                {hasApiKeys
                  ? 'Click "Sync" in the top bar to fetch your fills and trade history from PrimeXBT.'
                  : 'Add your PrimeXBT API keys to begin synchronizing your trade executions.'}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {recentFills.map((fill) => (
                <div
                  key={fill.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem 1rem',
                    background: 'var(--bg-elevated)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className={`badge ${fill.side === 'BUY' ? 'badge-green' : 'badge-red'}`}>
                      {fill.side}
                    </span>
                    <div>
                      <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{fill.symbol}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Qty: {fill.qty} @ {fill.price ?? 'Market'}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    {fill.settlementPnl !== null && fill.settlementPnl !== undefined ? (
                      <div className={fill.settlementPnl >= 0 ? 'num-positive' : 'num-negative'}>
                        {fill.settlementPnl >= 0
                          ? `+$${fill.settlementPnl.toFixed(2)}`
                          : `-$${Math.abs(fill.settlementPnl).toFixed(2)}`}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Filled</div>
                    )}
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {new Date(fill.executedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
