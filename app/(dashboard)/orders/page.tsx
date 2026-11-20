import { db } from '@/lib/db';
import { ordersHistory } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';

export default async function OrdersPage() {
  let orders: any[] = [];
  try {
    orders = await db
      .select()
      .from(ordersHistory)
      .orderBy(desc(ordersHistory.placedAt))
      .limit(50);
  } catch {
    // DB newly initialized
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Orders History</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Historical working orders, limits, stops, executions, and cancel statuses.
          </p>
        </div>
        <span className="badge badge-gray">{orders.length} Synced</span>
      </div>

      <div className="card">
        <div className="card-body">
          {orders.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">≡</div>
              <div className="empty-state-title">No Orders Synced</div>
              <div className="empty-state-desc">
                Sync your account from Settings or Header to pull historical orders from PrimeXBT.
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.75rem' }}>Time</th>
                    <th style={{ padding: '0.75rem' }}>Symbol</th>
                    <th style={{ padding: '0.75rem' }}>Side</th>
                    <th style={{ padding: '0.75rem' }}>Type</th>
                    <th style={{ padding: '0.75rem' }}>Status</th>
                    <th style={{ padding: '0.75rem' }}>Qty</th>
                    <th style={{ padding: '0.75rem' }}>Executed Price</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((ord) => (
                    <tr key={ord.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(ord.placedAt).toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding: '0.75rem', fontWeight: '600' }}>{ord.symbol}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span className={`badge ${ord.side === 'BUY' ? 'badge-green' : 'badge-red'}`}>
                          {ord.side}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem' }}>{ord.type}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span className={`badge ${ord.status === 'FILLED' || ord.status === 'EXECUTED' ? 'badge-green' : ord.status === 'REJECTED' ? 'badge-red' : 'badge-gray'}`}>
                          {ord.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem' }}>{ord.qty ?? ord.executedQty}</td>
                      <td style={{ padding: '0.75rem' }}>${ord.executedPrice?.toFixed(2) ?? '—'}</td>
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
