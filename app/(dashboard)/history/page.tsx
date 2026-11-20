import { db } from '@/lib/db';
import { fills, transfers } from '@/lib/db/schema';
import { desc, eq, and, sql } from 'drizzle-orm';

export default async function HistoryPage() {
  let fillRecords: any[] = [];
  try {
    const rawRows = (db as any).session?.client?.prepare(`
      SELECT 
        f.id,
        f.fill_id as fillId,
        f.order_id as orderId,
        f.symbol,
        f.side,
        f.qty,
        f.price,
        f.fee,
        f.liquidity_type as liquidityType,
        f.executed_at as executedAt,
        t.qty as settlementPnl,
        t.amount_after as balanceAfter
      FROM fills f
      LEFT JOIN transfers t ON f.fill_id = t.fill_id AND t.type = 'SETTLEMENT'
      ORDER BY f.executed_at DESC
      LIMIT 100
    `).all();

    fillRecords = rawRows ?? [];
  } catch (err) {
    console.error('History query error:', err);
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Trade Execution History</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Historical PrimeXBT fills joined with realized settlement P&amp;L and account balance.
          </p>
        </div>
        <span className="badge badge-gold">{fillRecords.length} Executions Shown</span>
      </div>

      <div className="card">
        <div className="card-body">
          {fillRecords.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">⊡</div>
              <div className="empty-state-title">No Trade History Found</div>
              <div className="empty-state-desc">
                Your execution history will automatically appear here once synchronized from PrimeXBT.
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.75rem' }}>Execution Time</th>
                    <th style={{ padding: '0.75rem' }}>Instrument</th>
                    <th style={{ padding: '0.75rem' }}>Side</th>
                    <th style={{ padding: '0.75rem' }}>Qty</th>
                    <th style={{ padding: '0.75rem' }}>Execution Price</th>
                    <th style={{ padding: '0.75rem' }}>Realized P&amp;L</th>
                    <th style={{ padding: '0.75rem' }}>Balance After</th>
                    <th style={{ padding: '0.75rem' }}>Liquidity</th>
                  </tr>
                </thead>
                <tbody>
                  {fillRecords.map((fill) => {
                    const hasSettlement = fill.settlementPnl !== null && fill.settlementPnl !== undefined;
                    return (
                      <tr key={fill.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>
                          {new Date(fill.executedAt).toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '0.75rem', fontWeight: '600', color: 'var(--gold)' }}>
                          {fill.symbol}
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <span className={`badge ${fill.side === 'BUY' ? 'badge-green' : 'badge-red'}`}>
                            {fill.side}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem' }}>{fill.qty}</td>
                        <td style={{ padding: '0.75rem' }}>${fill.price?.toFixed(2) ?? 'Market'}</td>
                        <td style={{ padding: '0.75rem' }}>
                          {hasSettlement ? (
                            <span className={fill.settlementPnl >= 0 ? 'num-positive' : 'num-negative'}>
                              {fill.settlementPnl >= 0
                                ? `+$${fill.settlementPnl.toFixed(2)}`
                                : `-$${Math.abs(fill.settlementPnl).toFixed(2)}`}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>Open / Fill</span>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          {fill.balanceAfter ? `$${fill.balanceAfter.toFixed(2)}` : '—'}
                        </td>
                        <td style={{ padding: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {fill.liquidityType}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
