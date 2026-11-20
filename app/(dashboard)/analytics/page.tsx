import { db } from '@/lib/db';
import { fills, transfers } from '@/lib/db/schema';
import { desc, eq } from 'drizzle-orm';
import TradingCalendar from '@/components/dashboard/TradingCalendar';

export default async function AnalyticsPage() {
  let grossProfit = 0;
  let grossLoss = 0;
  let winCount = 0;
  let lossCount = 0;
  let totalSettlementPnl = 0;
  let totalCommission = 0;
  let totalFinancing = 0;
  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let totalFills = 0;
  let recentSettlements: any[] = [];
  let calendarSettlements: { executedAt: number; qty: number; symbol: string | null }[] = [];
  const symbolStatsMap: Record<
    string,
    {
      trades: number;
      fills: number;
      grossProfit: number;
      grossLoss: number;
      netPnl: number;
      wins: number;
      losses: number;
    }
  > = {};

  try {
    const allTransfers = await db.select().from(transfers);
    const allFills = await db.select().from(fills);
    totalFills = allFills.length;

    // Fill counts by symbol
    for (const f of allFills) {
      const sym = f.symbol || 'OTHER';
      if (!symbolStatsMap[sym]) {
        symbolStatsMap[sym] = {
          trades: 0,
          fills: 0,
          grossProfit: 0,
          grossLoss: 0,
          netPnl: 0,
          wins: 0,
          losses: 0,
        };
      }
      symbolStatsMap[sym].fills += 1;
    }

    for (const t of allTransfers) {
      if (t.type === 'SETTLEMENT') {
        totalSettlementPnl += t.qty;
        const sym = t.symbol || 'OTHER';

        if (!symbolStatsMap[sym]) {
          symbolStatsMap[sym] = {
            trades: 0,
            fills: 0,
            grossProfit: 0,
            grossLoss: 0,
            netPnl: 0,
            wins: 0,
            losses: 0,
          };
        }

        symbolStatsMap[sym].trades += 1;
        symbolStatsMap[sym].netPnl += t.qty;

        if (t.qty > 0) {
          winCount++;
          grossProfit += t.qty;
          symbolStatsMap[sym].wins += 1;
          symbolStatsMap[sym].grossProfit += t.qty;
        } else if (t.qty < 0) {
          lossCount++;
          grossLoss += t.qty;
          symbolStatsMap[sym].losses += 1;
          symbolStatsMap[sym].grossLoss += t.qty;
        }

        calendarSettlements.push({
          executedAt: new Date(t.executedAt).getTime(),
          qty: t.qty,
          symbol: t.symbol,
        });
      } else if (t.type === 'COMMISSION') {
        totalCommission += t.qty;
      } else if (t.type === 'FINANCING') {
        totalFinancing += t.qty;
      } else if (t.type === 'DEPOSIT') {
        totalDeposits += t.qty;
      } else if (t.type === 'WITHDRAWAL') {
        totalWithdrawals += t.qty;
      }
    }

    recentSettlements = await db
      .select()
      .from(transfers)
      .where(eq(transfers.type, 'SETTLEMENT'))
      .orderBy(desc(transfers.executedAt))
      .limit(10);
  } catch (err) {
    console.error('Analytics query error:', err);
  }

  const closedTrades = winCount + lossCount;
  const winRate = closedTrades > 0 ? (winCount / closedTrades) * 100 : 0;
  const profitFactor = Math.abs(grossLoss) > 0 ? grossProfit / Math.abs(grossLoss) : 0;
  const netTradingPnl = totalSettlementPnl + totalCommission + totalFinancing;

  // List of all unique symbols
  const allSymbols = Object.keys(symbolStatsMap).sort((a, b) => symbolStatsMap[b].fills - symbolStatsMap[a].fills);

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* ─── Header ────────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Trading Calendar &amp; Performance</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Daily P&amp;L calendar and multi-pair performance analytics across your entire PrimeXBT portfolio.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="badge badge-blue">ALL PAIRS ({allSymbols.length})</span>
          <span className="badge badge-gray">{totalFills} Total Fills</span>
        </div>
      </div>

      {/* ─── The Calendar Journal (Matching Reference Image) ──────────────── */}
      <TradingCalendar
        settlementData={calendarSettlements}
        allSymbols={allSymbols}
      />

      {/* ─── Primary KPI Cards ────────────────────────────────────────────── */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">All-Pairs Realized P&amp;L</div>
          <div className={`metric-value ${totalSettlementPnl >= 0 ? 'text-positive' : 'text-negative'}`}>
            {totalSettlementPnl >= 0 ? `+$${totalSettlementPnl.toFixed(2)}` : `-$${Math.abs(totalSettlementPnl).toFixed(2)}`}
          </div>
          <div className="metric-subtext">
            {closedTrades} closed settlements
          </div>
          <div className="metric-icon" style={{ background: totalSettlementPnl >= 0 ? 'var(--green-muted)' : 'var(--red-muted)', color: totalSettlementPnl >= 0 ? 'var(--green)' : 'var(--red)' }}>
            $
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Overall Win Rate</div>
          <div className="metric-value text-positive">{winRate.toFixed(1)}%</div>
          <div className="metric-subtext">
            {winCount} Wins / {lossCount} Losses
          </div>
          <div className="metric-icon" style={{ background: 'var(--green-muted)', color: 'var(--green)' }}>
            ✓
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Profit Factor</div>
          <div className="metric-value">{profitFactor.toFixed(2)}</div>
          <div className="metric-subtext">
            ${grossProfit.toFixed(0)} won / ${Math.abs(grossLoss).toFixed(0)} lost
          </div>
          <div className="metric-icon" style={{ background: 'var(--accent-muted)', color: 'var(--accent-primary)' }}>
            ⚖
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Net Trading P&amp;L</div>
          <div className={`metric-value ${netTradingPnl >= 0 ? 'text-positive' : 'text-negative'}`}>
            {netTradingPnl >= 0 ? `+$${netTradingPnl.toFixed(2)}` : `-$${Math.abs(netTradingPnl).toFixed(2)}`}
          </div>
          <div className="metric-subtext">
            Commissions: -${Math.abs(totalCommission).toFixed(0)}
          </div>
          <div className="metric-icon" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
            Σ
          </div>
        </div>
      </div>

      {/* ─── Performance Breakdown by Pair (ALL PAIRS) ────────────────────── */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Performance Breakdown by Trading Pair</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Individual calculations for every instrument traded on your account
            </p>
          </div>
          <span className="badge badge-gold">MULTI-ASSET</span>
        </div>
        <div className="card-body">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.75rem' }}>Pair / Asset</th>
                  <th style={{ padding: '0.75rem' }}>Fills</th>
                  <th style={{ padding: '0.75rem' }}>Closed Rounds</th>
                  <th style={{ padding: '0.75rem' }}>Win Rate</th>
                  <th style={{ padding: '0.75rem' }}>Gross Profit</th>
                  <th style={{ padding: '0.75rem' }}>Gross Loss</th>
                  <th style={{ padding: '0.75rem' }}>Net Realized P&amp;L</th>
                  <th style={{ padding: '0.75rem' }}>Profit Factor</th>
                </tr>
              </thead>
              <tbody>
                {allSymbols.map((sym) => {
                  const s = symbolStatsMap[sym];
                  const pairTotal = s.wins + s.losses;
                  const pairWinRate = pairTotal > 0 ? (s.wins / pairTotal) * 100 : 0;
                  const pairPf = Math.abs(s.grossLoss) > 0 ? s.grossProfit / Math.abs(s.grossLoss) : s.grossProfit > 0 ? 99 : 0;

                  return (
                    <tr key={sym} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.75rem', fontWeight: '700', color: sym.includes('XAU') ? 'var(--gold)' : '#38bdf8' }}>
                        {sym}
                      </td>
                      <td style={{ padding: '0.75rem' }}>{s.fills}</td>
                      <td style={{ padding: '0.75rem' }}>
                        {pairTotal} ({s.wins}W / {s.losses}L)
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <span className={`badge ${pairWinRate >= 50 ? 'badge-green' : 'badge-red'}`}>
                          {pairWinRate.toFixed(1)}%
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--green)' }}>
                        +${s.grossProfit.toFixed(2)}
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--red)' }}>
                        -${Math.abs(s.grossLoss).toFixed(2)}
                      </td>
                      <td style={{ padding: '0.75rem', fontWeight: '700' }} className={s.netPnl >= 0 ? 'num-positive' : 'num-negative'}>
                        {s.netPnl >= 0 ? `+$${s.netPnl.toFixed(2)}` : `-$${Math.abs(s.netPnl).toFixed(2)}`}
                      </td>
                      <td style={{ padding: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                        {pairPf >= 99 ? '∞' : pairPf.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ─── Financial Breakdown & Capital Flow ────────────────────────────── */}
      <div className="content-grid">
        <div className="card">
          <div className="card-header">
            <h3>Fee &amp; Cost Breakdown</h3>
            <span className="badge badge-gray">Hedge Mode</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Gross Trading Profit</span>
              <span className="num-positive">+${grossProfit.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Gross Trading Loss</span>
              <span className="num-negative">-${Math.abs(grossLoss).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Total Broker Commission</span>
              <span className="num-negative">-${Math.abs(totalCommission).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Overnight Financing Fees</span>
              <span className={totalFinancing >= 0 ? 'num-positive' : 'num-negative'}>
                {totalFinancing >= 0 ? `+$${totalFinancing.toFixed(2)}` : `-$${Math.abs(totalFinancing).toFixed(2)}`}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0 0.25rem', fontWeight: '700' }}>
              <span>Net Trading Result</span>
              <span className={netTradingPnl >= 0 ? 'num-positive' : 'num-negative'} style={{ fontSize: '1.05rem' }}>
                {netTradingPnl >= 0 ? `+$${netTradingPnl.toFixed(2)}` : `-$${Math.abs(netTradingPnl).toFixed(2)}`}
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Account Capital Flow</h3>
            <span className="badge badge-blue">USD</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Total Deposited</span>
              <span className="num-positive">+${totalDeposits.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Total Withdrawn</span>
              <span className="num-negative">-${Math.abs(totalWithdrawals).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Total Executions (Fills)</span>
              <span style={{ fontWeight: '600' }}>{totalFills}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Active Instruments</span>
              <span style={{ fontWeight: '600', color: '#38bdf8' }}>{allSymbols.join(', ')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0 0.25rem', fontWeight: '700' }}>
              <span>Net Cash Flow</span>
              <span className="num-positive" style={{ fontSize: '1.05rem' }}>
                +${(totalDeposits + totalWithdrawals).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
