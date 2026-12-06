'use client';

import { useState, useMemo } from 'react';

export interface CalendarTrade {
  date: string; // YYYY-MM-DD
  pnl: number;
  trades: number;
  symbol?: string;
}

interface TradingCalendarProps {
  settlementData: {
    executedAt: number;
    qty: number;
    symbol: string | null;
  }[];
  allSymbols: string[];
}

export default function TradingCalendar({ settlementData, allSymbols }: TradingCalendarProps) {
  // Navigation & filter state
  const [activeTab, setActiveTab] = useState<'week' | 'month' | 'year' | 'all'>('month');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('ALL');
  const [monthlyGoal, setMonthlyGoal] = useState<number>(500);
  const [isEditingGoal, setIsEditingGoal] = useState<boolean>(false);
  const [goalInput, setGoalInput] = useState<string>('500');

  // Month navigation: default to the latest trade month (e.g. October 2026)
  const [currentDate, setCurrentDate] = useState(() => {
    if (settlementData.length > 0) {
      const maxTimestamp = Math.max(...settlementData.map((s) => s.executedAt));
      const d = new Date(maxTimestamp);
      return new Date(d.getFullYear(), d.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Filter settlements by selected symbol
  const filteredData = useMemo(() => {
    if (selectedSymbol === 'ALL') return settlementData;
    return settlementData.filter((s) => s.symbol === selectedSymbol);
  }, [settlementData, selectedSymbol]);

  // Group by date (YYYY-MM-DD)
  const dailyPnlMap = useMemo(() => {
    const map: Record<string, { pnl: number; trades: number }> = {};
    for (const item of filteredData) {
      const d = new Date(item.executedAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!map[key]) {
        map[key] = { pnl: 0, trades: 0 };
      }
      map[key].pnl += item.qty;
      map[key].trades += 1;
    }
    return map;
  }, [filteredData]);

  // Month calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthName = currentDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  // Get total days in month
  const totalDays = new Date(year, month + 1, 0).getDate();

  // Calculate monthly stats
  const monthlyStats = useMemo(() => {
    let totalPnl = 0;
    let totalTrades = 0;
    let winDays = 0;
    let lossDays = 0;

    for (let day = 1; day <= totalDays; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayData = dailyPnlMap[dateKey];
      if (dayData) {
        totalPnl += dayData.pnl;
        totalTrades += dayData.trades;
        if (dayData.pnl > 0) winDays++;
        else if (dayData.pnl < 0) lossDays++;
      }
    }
    return { totalPnl, totalTrades, winDays, lossDays };
  }, [dailyPnlMap, year, month, totalDays]);

  // Calendar cells generation (Mon to Sun)
  const calendarCells = useMemo(() => {
    const cells: {
      day: number | null;
      dateKey: string | null;
      pnl: number;
      trades: number;
    }[] = [];

    // First day of month (0 = Sun, 1 = Mon... convert so Mon is 0)
    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;

    // Blank cells before first day
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push({ day: null, dateKey: null, pnl: 0, trades: 0 });
    }

    // Days of month
    for (let day = 1; day <= totalDays; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayData = dailyPnlMap[dateKey];
      cells.push({
        day,
        dateKey,
        pnl: dayData ? dayData.pnl : 0,
        trades: dayData ? dayData.trades : 0,
      });
    }

    return cells;
  }, [year, month, totalDays, dailyPnlMap]);

  function prevMonth() {
    setCurrentDate(new Date(year, month - 1, 1));
  }

  function nextMonth() {
    setCurrentDate(new Date(year, month + 1, 1));
  }

  function saveGoal() {
    const val = parseFloat(goalInput);
    if (!isNaN(val) && val > 0) {
      setMonthlyGoal(val);
    }
    setIsEditingGoal(false);
  }

  const goalProgress = Math.min(100, Math.max(0, (monthlyStats.totalPnl / monthlyGoal) * 100));

  return (
    <div
      className="trading-calendar"
      style={{
        background: '#070b14',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '20px',
        color: '#f1f5f9',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
      }}
    >
      {/* ─── Top Filter Bar ─────────────────────────────────────────── */}
      <div
        className="trading-calendar-filters"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.25rem',
        }}
      >
        {/* Time Tabs */}
        <div
          className="calendar-time-tabs no-scrollbar"
          style={{
            display: 'inline-flex',
            background: 'rgba(255, 255, 255, 0.05)',
            padding: '4px',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
          }}
        >
          {(['week', 'month', 'year', 'all'] as const).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '0.45rem 1.1rem',
                  borderRadius: '9px',
                  border: 'none',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  background: isActive ? '#00dc82' : 'transparent',
                  color: isActive ? '#050a14' : '#94a3b8',
                }}
              >
                {tab === 'week' ? 'Week' : tab === 'month' ? 'Month' : tab === 'year' ? 'Year' : 'All time'}
              </button>
            );
          })}
        </div>

        {/* Pair Filter Pills */}
        <div className="calendar-pair-filters no-scrollbar" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Pair:
          </span>
          <button
            onClick={() => setSelectedSymbol('ALL')}
            style={{
              padding: '0.35rem 0.85rem',
              borderRadius: '999px',
              border: selectedSymbol === 'ALL' ? '1px solid #00dc82' : '1px solid rgba(255, 255, 255, 0.1)',
              background: selectedSymbol === 'ALL' ? 'rgba(0, 220, 130, 0.15)' : 'rgba(255, 255, 255, 0.03)',
              color: selectedSymbol === 'ALL' ? '#00dc82' : '#cbd5e1',
              fontSize: '0.8rem',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            All Pairs ({settlementData.length})
          </button>
          {allSymbols.map((sym) => {
            const count = settlementData.filter((s) => s.symbol === sym).length;
            const isSelected = selectedSymbol === sym;
            return (
              <button
                key={sym}
                onClick={() => setSelectedSymbol(sym)}
                style={{
                  padding: '0.35rem 0.85rem',
                  borderRadius: '999px',
                  border: isSelected ? '1px solid #3b82f6' : '1px solid rgba(255, 255, 255, 0.08)',
                  background: isSelected ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                  color: isSelected ? '#60a5fa' : '#94a3b8',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                {sym} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Month Navigator ────────────────────────────────────────── */}
      <div
        className="calendar-month-nav"
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '1.5rem',
          marginBottom: '1.25rem',
        }}
      >
        <button
          onClick={prevMonth}
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            color: '#cbd5e1',
            borderRadius: '50%',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '1rem',
          }}
          title="Previous Month"
        >
          ‹
        </button>
        <h2 className="calendar-month-title" style={{ fontSize: '1.25rem', fontWeight: '700', letterSpacing: '-0.01em', margin: 0 }}>
          {monthName}
        </h2>
        <button
          onClick={nextMonth}
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            color: '#cbd5e1',
            borderRadius: '50%',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '1rem',
          }}
          title="Next Month"
        >
          ›
        </button>
      </div>

      {/* ─── Top Cards (Total P&L and Monthly Goal) ──────────────────── */}
      <div
        className="calendar-summary-grid"
        style={{
          display: 'grid',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        {/* Total P&L Card */}
        <div
          style={{
            background: '#0d1322',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '16px',
            padding: '1.25rem 1.5rem',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: '500', marginBottom: '0.4rem' }}>
            Total P&amp;L ({selectedSymbol === 'ALL' ? 'All Pairs' : selectedSymbol})
          </div>
          <div
            className="calendar-total-pnl"
            style={{
              fontWeight: '800',
              fontFamily: 'var(--font-mono)',
              color: monthlyStats.totalPnl >= 0 ? '#00dc82' : '#f43f5e',
              letterSpacing: '-0.02em',
            }}
          >
            {monthlyStats.totalPnl >= 0 ? `+$${monthlyStats.totalPnl.toFixed(2)}` : `-$${Math.abs(monthlyStats.totalPnl).toFixed(2)}`}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
            {monthlyStats.totalTrades} closed settlements in {monthName}
          </div>
        </div>

        {/* Monthly Goal Card */}
          <div
          style={{
            background: '#0d1322',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '16px',
            padding: '1.25rem 1.5rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: '500' }}>Monthly goal</span>
            <button
              onClick={() => setIsEditingGoal(!isEditingGoal)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#38bdf8',
                cursor: 'pointer',
                fontSize: '0.9rem',
              }}
              title="Edit monthly goal"
            >
              ✎
            </button>
          </div>

          {isEditingGoal ? (
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input
                type="number"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                style={{
                  background: '#070b14',
                  border: '1px solid #38bdf8',
                  borderRadius: '6px',
                  color: 'white',
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.85rem',
                  width: '100px',
                }}
              />
              <button
                onClick={saveGoal}
                style={{
                  background: '#00dc82',
                  border: 'none',
                  color: '#050a14',
                  borderRadius: '6px',
                  padding: '0.25rem 0.65rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Save
              </button>
            </div>
          ) : (
            <>
              {/* Progress Bar */}
              <div
                style={{
                  width: '100%',
                  height: '8px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  marginBottom: '0.75rem',
                }}
              >
                <div
                  style={{
                    width: `${goalProgress}%`,
                    height: '100%',
                    background: '#00dc82',
                    borderRadius: '999px',
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: '700' }}>
                <span style={{ color: '#00dc82' }}>${Math.max(0, monthlyStats.totalPnl).toFixed(0)}</span>
                <span style={{ color: '#00dc82' }}>${monthlyGoal.toFixed(0)}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ─── Days of Week Header ────────────────────────────────────── */}
      <div
        className="calendar-weekdays"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          textAlign: 'center',
          fontWeight: '700',
          color: '#64748b',
          marginBottom: '0.6rem',
        }}
      >
        <div>MON</div>
        <div>TUE</div>
        <div>WED</div>
        <div>THU</div>
        <div>FRI</div>
        <div>SAT</div>
        <div>SUN</div>
      </div>

      {/* ─── Calendar Grid ──────────────────────────────────────────── */}
      <div
        className="calendar-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
        }}
      >
        {calendarCells.map((cell, idx) => {
          if (cell.day === null) {
            return (
              <div
                key={`empty-${idx}`}
                className="calendar-day-cell calendar-day-empty"
                style={{
                  opacity: 0.15,
                }}
              />
            );
          }

          const hasTrades = cell.trades > 0;
          const isProfitable = cell.pnl > 0;
          const isLoss = cell.pnl < 0;

          // Card Backgrounds matching reference image
          let bg = '#0d1322';
          let borderColor = 'rgba(255, 255, 255, 0.05)';
          let textColor = '#64748b';

          if (hasTrades) {
            if (isProfitable) {
              bg = 'linear-gradient(145deg, #064e3b 0%, #065f46 100%)';
              borderColor = 'rgba(16, 185, 129, 0.4)';
              textColor = '#a7f3d0';
            } else if (isLoss) {
              bg = 'linear-gradient(145deg, #7f1d1d 0%, #991b1b 100%)';
              borderColor = 'rgba(239, 68, 68, 0.4)';
              textColor = '#fecaca';
            } else {
              bg = '#1e293b';
              borderColor = 'rgba(255, 255, 255, 0.1)';
              textColor = '#cbd5e1';
            }
          }

          return (
            <div
              key={cell.dateKey}
              className="calendar-day-cell"
              style={{
                background: bg,
                border: `1px solid ${borderColor}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'transform 0.15s, box-shadow 0.15s',
                cursor: hasTrades ? 'pointer' : 'default',
              }}
              title={
                hasTrades
                  ? `${cell.dateKey}: ${cell.pnl >= 0 ? '+' : ''}$${cell.pnl.toFixed(2)} (${cell.trades} trades)`
                  : undefined
              }
            >
              {/* Day Number Header */}
              <div className="calendar-day-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: textColor }}>
                <span style={{ fontWeight: '700' }}>{cell.day}</span>
              </div>

              {/* Day P&L or Dash */}
              <div style={{ textAlign: 'center', margin: 'auto 0' }}>
                {hasTrades ? (
                  <div
                    className="calendar-day-pnl"
                    style={{
                      fontWeight: '800',
                      fontFamily: 'var(--font-mono)',
                      color: isProfitable ? '#34d399' : isLoss ? '#f87171' : '#f1f5f9',
                      lineHeight: 1.1,
                    }}
                  >
                    {isProfitable ? `+${cell.pnl.toFixed(2)}` : cell.pnl.toFixed(2)}
                  </div>
                ) : (
                  <div style={{ fontSize: '1rem', color: '#334155' }}>—</div>
                )}
              </div>

              {/* Trade Count Footer */}
              <div className="calendar-day-trades" style={{ textAlign: 'center', color: hasTrades ? textColor : '#334155', fontWeight: '500' }}>
                {hasTrades ? <><span className="calendar-trade-count">{cell.trades}</span><span className="calendar-trade-label"> trade{cell.trades > 1 ? 's' : ''}</span></> : ''}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
