import { db } from '@/lib/db';
import { openPositions } from '@/lib/db/schema';

export default async function PositionsPage() {
  let positions: any[] = [];
  try {
    positions = await db.select().from(openPositions);
  } catch {
    // DB newly initialized
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Open Positions</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Live open positions, unrealized P&amp;L, stop loss, and take profit levels.
          </p>
        </div>
        <span className="badge badge-blue">{positions.length} Active</span>
      </div>

      <div className="card">
        <div className="card-body">
          {positions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">⊞</div>
              <div className="empty-state-title">No Active Positions</div>
              <div className="empty-state-desc">
                There are no open positions currently active on your PrimeXBT trading account.
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.75rem' }}>Symbol</th>
                    <th style={{ padding: '0.75rem' }}>Side</th>
                    <th style={{ padding: '0.75rem' }}>Qty</th>
                    <th style={{ padding: '0.75rem' }}>Open Price</th>
                    <th style={{ padding: '0.75rem' }}>Mark Price</th>
                    <th style={{ padding: '0.75rem' }}>UPL ($)</th>
                    <th style={{ padding: '0.75rem' }}>SL / TP</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((pos) => (
                    <tr key={pos.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.75rem', fontWeight: '600' }}>{pos.symbol}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span className={`badge ${pos.side === 'BUY' ? 'badge-green' : 'badge-red'}`}>{pos.side}</span>
                      </td>
                      <td style={{ padding: '0.75rem' }}>{pos.qty}</td>
                      <td style={{ padding: '0.75rem' }}>${pos.openPrice.toFixed(2)}</td>
                      <td style={{ padding: '0.75rem' }}>${pos.markPrice.toFixed(2)}</td>
                      <td style={{ padding: '0.75rem' }} className={pos.upl >= 0 ? 'num-positive' : 'num-negative'}>
                        {pos.upl >= 0 ? `+$${pos.upl.toFixed(2)}` : `-$${Math.abs(pos.upl).toFixed(2)}`}
                      </td>
                      <td style={{ padding: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        SL: {pos.stopLossPrice ?? 'None'} | TP: {pos.takeProfitPrice ?? 'None'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
