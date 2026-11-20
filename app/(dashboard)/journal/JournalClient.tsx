'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

export interface JournalItem {
  id: number;
  tradeDate: string;
  tradeTime?: string | null;
  symbol: string | null;
  side: string | null;
  tradeStatus?: string | null;
  entryPrice: number | null;
  exitPrice: number | null;
  size: number | null;
  pnl: number | null;
  notes: string | null;
  emotions: string | null;
  tags: string | null;
  mistakes?: string | null;
  mistakesNotes?: string | null;
  thinkingBefore?: string | null;
  reasonWhy?: string | null;
  feelingDuring?: string | null;
  reactionPnl?: string | null;
  whatDidRight?: string | null;
  whatDidWrong?: string | null;
  whatLearned?: string | null;
  doDifferently?: string | null;
  ruleToFollow?: string | null;
  fillId?: number | null;
  createdAt: Date | number;
  updatedAt?: Date | number;
}

interface JournalClientProps {
  initialEntries: JournalItem[];
  availableSymbols: string[];
}

// ─── Clean Line Icons (Lucide-Style) ──────────────────────────────────────────

function IconSearch({ size = 15, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function IconPlus({ size = 15, style = {} }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}

function IconPencil({ size = 14, style = {} }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
      <path d="m15 5 4 4" />
    </svg>
  );
}

function IconTrash({ size = 14, style = {} }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </svg>
  );
}

function IconX({ size = 16, style = {} }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function IconChevronLeft({ size = 16, style = {} }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function IconChevronRight({ size = 16, style = {} }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function IconCheck({ size = 12, style = {} }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

// ─── Constant Options ─────────────────────────────────────────────────────────

export const MISTAKE_OPTIONS = [
  'No mistake, followed plan',
  'Entered too early or too late',
  'FOMO trading',
  'Revenge trading',
  'Overtrading',
  'Oversized position',
  'Ignored stop-loss',
  'Exited too early or too late',
  'Broke trading rules',
  'Poor risk management',
  'Ignored strategy',
  'Other',
];

export const EMOTION_OPTIONS = [
  'Calm',
  'Confident',
  'Patient',
  'Fear',
  'FOMO',
  'Greedy',
  'Angry',
  'Anxious',
  'Frustrated',
];

export const STRATEGY_TAGS = [
  'Breakout',
  'Trend Following',
  'Support/Resistance',
  'Scalping',
  'Reversal',
  'Fibonacci',
  'Price Action',
  'News',
];

export const TRADE_STATUS_OPTIONS = ['Win', 'Loss', 'Breakeven', 'Open'];

const QUOTES = [
  "Focus on execution, not the outcome. A disciplined loss is a successful trade.",
  "The market rewards patience and punishes impulsive emotional action.",
  "Cut your losses quickly without hesitation and let your winning trades breathe.",
  "Consistent risk management creates the longevity required for edge to play out.",
  "Never turn a winning trade into a loss through unchecked greed.",
];

export default function JournalClient({ initialEntries, availableSymbols }: JournalClientProps) {
  const router = useRouter();
  const [entries, setEntries] = useState<JournalItem[]>(initialEntries);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<number, boolean>>({});

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSymbol, setFilterSymbol] = useState('ALL');
  const [filterMistake, setFilterMistake] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Calendar State
  const [calendarMonthDate, setCalendarMonthDate] = useState(() => {
    if (initialEntries.length > 0 && initialEntries[0].tradeDate) {
      const parts = initialEntries[0].tradeDate.split('-');
      if (parts.length >= 2) {
        return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, 1);
      }
    }
    return new Date();
  });

  // Drawer Form State
  const [tradeDate, setTradeDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [tradeTime, setTradeTime] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [symbol, setSymbol] = useState(availableSymbols[0] || 'XAU/USD');
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [tradeStatus, setTradeStatus] = useState<string>('Win');
  const [size, setSize] = useState('');
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [pnl, setPnl] = useState('');
  const [title, setTitle] = useState('');
  const [reflection, setReflection] = useState('');
  const [emotions, setEmotions] = useState('Calm');
  const [selectedMistakes, setSelectedMistakes] = useState<string[]>(['No mistake, followed plan']);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Breakout']);

  // Auto-grow textarea ref
  const reflectionTextareaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (reflectionTextareaRef.current) {
      reflectionTextareaRef.current.style.height = 'auto';
      reflectionTextareaRef.current.style.height = `${Math.max(100, reflectionTextareaRef.current.scrollHeight)}px`;
    }
  }, [reflection, isDrawerOpen]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isDrawerOpen]);

  // Dates with entries for calendar dots
  const datesWithEntries = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => {
      if (e.tradeDate) set.add(e.tradeDate);
    });
    return set;
  }, [entries]);

  // Calendar math
  const calendarYear = calendarMonthDate.getFullYear();
  const calendarMonth = calendarMonthDate.getMonth();
  const calendarMonthName = calendarMonthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(calendarYear, calendarMonth, 1).getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDayIndex; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dayNumber: d,
        dateString: dateStr,
        hasEntries: datesWithEntries.has(dateStr),
        isSelected: selectedDate === dateStr,
      });
    }
    return days;
  }, [calendarYear, calendarMonth, datesWithEntries, selectedDate]);

  function prevMonth() {
    setCalendarMonthDate(new Date(calendarYear, calendarMonth - 1, 1));
  }

  function nextMonth() {
    setCalendarMonthDate(new Date(calendarYear, calendarMonth + 1, 1));
  }

  // Open Drawer for Create
  function openCreateDrawer() {
    setEditingId(null);
    setTradeDate(selectedDate || new Date().toISOString().split('T')[0]);
    const d = new Date();
    setTradeTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    setSymbol(availableSymbols[0] || 'XAU/USD');
    setSide('BUY');
    setTradeStatus('Win');
    setSize('');
    setEntryPrice('');
    setExitPrice('');
    setPnl('');
    setTitle('');
    setReflection('');
    setEmotions('Calm');
    setSelectedMistakes(['No mistake, followed plan']);
    setSelectedTags(['Breakout']);
    setIsDrawerOpen(true);
  }

  // Open Drawer for Edit
  function openEditDrawer(item: JournalItem) {
    setEditingId(item.id);
    setTradeDate(item.tradeDate || new Date().toISOString().split('T')[0]);
    setTradeTime(item.tradeTime || '');
    setSymbol(item.symbol || availableSymbols[0] || 'XAU/USD');
    setSide((item.side as 'BUY' | 'SELL') || 'BUY');
    setTradeStatus(item.tradeStatus || (item.pnl !== null ? (item.pnl >= 0 ? 'Win' : 'Loss') : 'Win'));
    setSize(item.size !== null && item.size !== undefined ? String(item.size) : '');
    setEntryPrice(item.entryPrice !== null && item.entryPrice !== undefined ? String(item.entryPrice) : '');
    setExitPrice(item.exitPrice !== null && item.exitPrice !== undefined ? String(item.exitPrice) : '');
    setPnl(item.pnl !== null && item.pnl !== undefined ? String(item.pnl) : '');
    setTitle(item.whatLearned || item.notes || '');
    setReflection(item.notes || item.reasonWhy || '');
    setEmotions(item.emotions || 'Calm');

    let parsedMistakes: string[] = [];
    try {
      parsedMistakes = item.mistakes ? JSON.parse(item.mistakes) : [];
    } catch {
      parsedMistakes = item.mistakes ? [item.mistakes] : [];
    }
    setSelectedMistakes(parsedMistakes.length > 0 ? parsedMistakes : ['No mistake, followed plan']);

    let parsedTags: string[] = [];
    try {
      parsedTags = item.tags ? JSON.parse(item.tags) : [];
    } catch {
      parsedTags = item.tags ? [item.tags] : [];
    }
    setSelectedTags(parsedTags.length > 0 ? parsedTags : ['Breakout']);

    setIsDrawerOpen(true);
  }

  function toggleMistake(mistake: string) {
    if (mistake === 'No mistake, followed plan') {
      setSelectedMistakes(['No mistake, followed plan']);
      return;
    }
    let updated = selectedMistakes.filter((m) => m !== 'No mistake, followed plan');
    if (updated.includes(mistake)) {
      updated = updated.filter((m) => m !== mistake);
      if (updated.length === 0) updated = ['No mistake, followed plan'];
    } else {
      updated.push(mistake);
    }
    setSelectedMistakes(updated);
  }

  function toggleTag(tag: string) {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  }

  function toggleExpandCard(id: number) {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  // Save handler
  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      id: editingId ? Number(editingId) : undefined,
      tradeDate,
      tradeTime,
      symbol,
      side,
      tradeStatus,
      size,
      entryPrice,
      exitPrice,
      pnl,
      whatLearned: title,
      notes: reflection || title,
      emotions,
      mistakes: selectedMistakes,
      tags: selectedTags,
    };

    try {
      const isEdit = Boolean(editingId);
      const res = await fetch('/api/journal', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.entry) {
        if (isEdit) {
          setEntries(entries.map((item) => (item.id === editingId ? data.entry : item)));
        } else {
          setEntries([data.entry, ...entries]);
        }
        setIsDrawerOpen(false);
        router.refresh();
      } else {
        alert(data.error || 'Failed to save entry');
      }
    } catch (err: any) {
      alert(err.message || 'Error saving entry');
    } finally {
      setIsSubmitting(false);
    }
  }

  // Delete handler
  async function handleDelete(id: number) {
    if (!confirm('Delete this journal entry?')) return;
    try {
      const res = await fetch(`/api/journal?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setEntries(entries.filter((e) => e.id !== id));
        router.refresh();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete');
    }
  }

  // Filtered Entries
  const filteredEntries = useMemo(() => {
    return entries.filter((item) => {
      if (selectedDate && item.tradeDate !== selectedDate) return false;
      if (filterSymbol !== 'ALL' && item.symbol !== filterSymbol) return false;
      if (filterStatus !== 'ALL') {
        const s = item.tradeStatus || (item.pnl !== null ? (item.pnl >= 0 ? 'Win' : 'Loss') : 'Open');
        if (s !== filterStatus) return false;
      }
      if (filterMistake !== 'ALL') {
        let mList: string[] = [];
        try {
          mList = item.mistakes ? JSON.parse(item.mistakes) : [];
        } catch {
          mList = item.mistakes ? [item.mistakes] : [];
        }
        if (!mList.some((m) => m.toLowerCase().includes(filterMistake.toLowerCase()))) {
          return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const searchable = [
          item.symbol,
          item.side,
          item.tradeStatus,
          item.whatLearned,
          item.notes,
          item.emotions,
          item.tags,
          item.mistakes,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!searchable.includes(q)) return false;
      }
      return true;
    });
  }, [entries, selectedDate, filterSymbol, filterStatus, filterMistake, searchQuery]);

  // Grouped by Date (Newest first)
  const groupedEntries = useMemo(() => {
    const map = new Map<string, JournalItem[]>();
    filteredEntries.forEach((item) => {
      const d = item.tradeDate || 'Unknown Date';
      if (!map.has(d)) map.set(d, []);
      map.get(d)!.push(item);
    });

    const sortedDates = Array.from(map.keys()).sort((a, b) => b.localeCompare(a));
    return sortedDates.map((dateStr) => {
      let formatted = dateStr;
      try {
        const parts = dateStr.split('-');
        if (parts.length === 3) {
          const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
          formatted = d.toLocaleDateString('en-US', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
        }
      } catch {
        formatted = dateStr;
      }
      return {
        dateString: dateStr,
        heading: formatted,
        items: map.get(dateStr)!,
      };
    });
  }, [filteredEntries]);

  // Statistics
  const totalEntries = entries.length;
  const winCount = entries.filter((e) => e.tradeStatus === 'Win' || (e.pnl !== null && e.pnl > 0)).length;
  const lossCount = entries.filter((e) => e.tradeStatus === 'Loss' || (e.pnl !== null && e.pnl < 0)).length;

  const mostCommonMistake = useMemo(() => {
    const countMap: Record<string, number> = {};
    entries.forEach((e) => {
      let parsed: string[] = [];
      try {
        parsed = e.mistakes ? JSON.parse(e.mistakes) : [];
      } catch {
        parsed = e.mistakes ? [e.mistakes] : [];
      }
      parsed.forEach((m) => {
        if (!m.toLowerCase().includes('no mistake')) {
          countMap[m] = (countMap[m] || 0) + 1;
        }
      });
    });
    const entriesList = Object.entries(countMap).sort((a, b) => b[1] - a[1]);
    return entriesList.length > 0 ? entriesList[0][0] : 'None';
  }, [entries]);

  const activeFiltersCount = (searchQuery ? 1 : 0) + (filterSymbol !== 'ALL' ? 1 : 0) + (filterMistake !== 'ALL' ? 1 : 0) + (filterStatus !== 'ALL' ? 1 : 0) + (selectedDate ? 1 : 0);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem',
        maxWidth: '1280px',
        margin: '0 auto',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        color: '#F1F5F9',
      }}
    >
      {/* ── 1. HEADER (Simple & Clean) ───────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          paddingBottom: '0.25rem',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '1.5rem',
              fontWeight: 600,
              color: '#F1F5F9',
              margin: 0,
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
            }}
          >
            Journal
          </h1>
          <p
            style={{
              fontSize: '0.85rem',
              color: '#64748B',
              margin: '0.25rem 0 0 0',
              fontWeight: 400,
            }}
          >
            Personal trade reflection and rule discipline.
          </p>
        </div>

        <button
          id="btn-new-entry"
          onClick={openCreateDrawer}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            backgroundColor: '#6366F1',
            color: '#FFFFFF',
            fontSize: '0.825rem',
            fontWeight: 500,
            padding: '0.5rem 0.95rem',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#4F46E5')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#6366F1')}
        >
          <IconPlus size={15} />
          <span>New Entry</span>
        </button>
      </div>

      {/* ── 2. TOOLBAR (One Slim Row, No Big Box) ───────────────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.65rem',
          flexWrap: 'wrap',
        }}
      >
        {/* Search Input */}
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '320px' }}>
          <IconSearch
            size={14}
            style={{
              position: 'absolute',
              left: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#64748B',
              pointerEvents: 'none',
            }}
          />
          <input
            id="input-search-journal"
            type="text"
            placeholder="Search entries..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              backgroundColor: '#12151C',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: '8px',
              padding: '0.45rem 0.75rem 0.45rem 2.1rem',
              color: '#F1F5F9',
              fontSize: '0.825rem',
              outline: 'none',
              transition: 'border-color 0.15s ease',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.4)')}
            onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.06)')}
          />
        </div>

        {/* Dropdown: Instrument */}
        <select
          id="select-instrument-filter"
          value={filterSymbol}
          onChange={(e) => setFilterSymbol(e.target.value)}
          style={{
            backgroundColor: '#12151C',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '8px',
            padding: '0.45rem 0.75rem',
            color: '#94A3B8',
            fontSize: '0.825rem',
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          <option value="ALL">All Instruments</option>
          {availableSymbols.map((sym) => (
            <option key={sym} value={sym}>
              {sym}
            </option>
          ))}
        </select>

        {/* Dropdown: Mistake Type */}
        <select
          id="select-mistake-filter"
          value={filterMistake}
          onChange={(e) => setFilterMistake(e.target.value)}
          style={{
            backgroundColor: '#12151C',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '8px',
            padding: '0.45rem 0.75rem',
            color: '#94A3B8',
            fontSize: '0.825rem',
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          <option value="ALL">All Mistake Types</option>
          {MISTAKE_OPTIONS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        {/* Dropdown: Outcome */}
        <select
          id="select-outcome-filter"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{
            backgroundColor: '#12151C',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '8px',
            padding: '0.45rem 0.75rem',
            color: '#94A3B8',
            fontSize: '0.825rem',
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          <option value="ALL">All Outcomes</option>
          {TRADE_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        {/* Reset Filter Button */}
        {activeFiltersCount > 0 && (
          <button
            onClick={() => {
              setSearchQuery('');
              setFilterSymbol('ALL');
              setFilterMistake('ALL');
              setFilterStatus('ALL');
              setSelectedDate(null);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#6366F1',
              fontSize: '0.8rem',
              cursor: 'pointer',
              padding: '0.45rem 0.5rem',
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {/* ── 3. TWO-COLUMN LAYOUT (~70% Timeline / ~30% Sidebar) ─────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 290px',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        {/* ── LEFT: Entries Timeline (~70%) ─────────────────────────────────── */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {selectedDate && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.5rem 0.85rem',
                backgroundColor: '#12151C',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: '8px',
                fontSize: '0.8rem',
                color: '#94A3B8',
              }}
            >
              <span>
                Filtered by date: <strong style={{ color: '#F1F5F9' }}>{selectedDate}</strong>
              </span>
              <button
                onClick={() => setSelectedDate(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#6366F1',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                }}
              >
                Show all dates
              </button>
            </div>
          )}

          {groupedEntries.length === 0 ? (
            /* Empty State */
            <div
              style={{
                backgroundColor: '#12151C',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: '12px',
                padding: '3.5rem 1.5rem',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.75rem',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 255, 255, 0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748B',
                }}
              >
                <IconPencil size={16} />
              </div>
              <div style={{ fontSize: '0.925rem', fontWeight: 500, color: '#F1F5F9' }}>
                No entries yet. Write your first one.
              </div>
              <p style={{ fontSize: '0.825rem', color: '#64748B', maxWidth: '340px', margin: 0 }}>
                Log your trade rationale, mistakes, and reflection to build disciplined trading habits.
              </p>
              <button
                onClick={openCreateDrawer}
                style={{
                  marginTop: '0.5rem',
                  backgroundColor: '#6366F1',
                  color: '#FFFFFF',
                  fontSize: '0.8rem',
                  fontWeight: 500,
                  padding: '0.45rem 0.9rem',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                + Write Entry
              </button>
            </div>
          ) : (
            groupedEntries.map((group) => (
              <section key={group.dateString} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {/* Date Heading */}
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#64748B',
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    paddingLeft: '0.25rem',
                  }}
                >
                  {group.heading}
                </div>

                {/* Entry Cards */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {group.items.map((item) => {
                    const isExpanded = Boolean(expandedCards[item.id]);

                    let parsedMistakes: string[] = [];
                    try {
                      parsedMistakes = item.mistakes ? JSON.parse(item.mistakes) : [];
                    } catch {
                      parsedMistakes = item.mistakes ? [item.mistakes] : [];
                    }

                    let parsedTags: string[] = [];
                    try {
                      parsedTags = item.tags ? JSON.parse(item.tags) : [];
                    } catch {
                      parsedTags = item.tags ? [item.tags] : [];
                    }

                    const hasPnl = item.pnl !== null && item.pnl !== undefined;
                    const status = item.tradeStatus || (hasPnl ? (item.pnl! >= 0 ? 'Win' : 'Loss') : 'Win');
                    const isWin = status === 'Win';
                    const isLoss = status === 'Loss';
                    const isBreakeven = status === 'Breakeven';

                    const cardTitle = item.whatLearned || item.notes || `Trade on ${item.symbol || 'Instrument'}`;
                    const reflectionText = item.notes || item.reasonWhy || item.whatLearned || '';

                    const hasNoMistakes =
                      parsedMistakes.length === 0 ||
                      (parsedMistakes.length === 1 && parsedMistakes[0].toLowerCase().includes('no mistake'));

                    return (
                      <div
                        key={item.id}
                        id={`entry-card-${item.id}`}
                        style={{
                          backgroundColor: '#12151C',
                          border: '1px solid rgba(255, 255, 255, 0.06)',
                          borderRadius: '12px',
                          padding: '1.15rem 1.25rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.65rem',
                          transition: 'border-color 0.15s ease',
                          position: 'relative',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
                          const actions = e.currentTarget.querySelector('.entry-actions') as HTMLElement;
                          if (actions) actions.style.opacity = '1';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.06)';
                          const actions = e.currentTarget.querySelector('.entry-actions') as HTMLElement;
                          if (actions) actions.style.opacity = '0.4';
                        }}
                      >
                        {/* ── Top Row ── */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.5rem',
                          }}
                        >
                          {/* Left metadata chips */}
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.45rem',
                              flexWrap: 'wrap',
                              fontSize: '0.75rem',
                            }}
                          >
                            {/* Time */}
                            {item.tradeTime && (
                              <span style={{ color: '#64748B', fontWeight: 500, fontFamily: 'monospace' }}>
                                {item.tradeTime}
                              </span>
                            )}
                            {item.tradeTime && <span style={{ color: 'rgba(255, 255, 255, 0.15)' }}>·</span>}

                            {/* Instrument chip */}
                            <span
                              style={{
                                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                                color: '#CBD5E1',
                                padding: '0.15rem 0.45rem',
                                borderRadius: '4px',
                                fontWeight: 500,
                              }}
                            >
                              {item.symbol || 'Instrument'}
                            </span>

                            {/* Direction chip */}
                            {item.side && (
                              <span
                                style={{
                                  backgroundColor: item.side === 'BUY' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                                  color: item.side === 'BUY' ? '#10B981' : '#EF4444',
                                  padding: '0.15rem 0.45rem',
                                  borderRadius: '4px',
                                  fontWeight: 500,
                                }}
                              >
                                {item.side === 'BUY' ? 'Buy' : 'Sell'}
                              </span>
                            )}

                            {/* Outcome text */}
                            <span
                              style={{
                                color: isWin ? '#10B981' : isLoss ? '#EF4444' : isBreakeven ? '#F59E0B' : '#94A3B8',
                                fontWeight: 500,
                              }}
                            >
                              {status}
                              {hasPnl && (
                                <span style={{ marginLeft: '0.3rem', fontFamily: 'monospace' }}>
                                  {item.pnl! >= 0 ? `+$${item.pnl!.toFixed(2)}` : `-$${Math.abs(item.pnl!).toFixed(2)}`}
                                </span>
                              )}
                            </span>

                            {/* Emotion tag */}
                            {item.emotions && (
                              <>
                                <span style={{ color: 'rgba(255, 255, 255, 0.15)' }}>·</span>
                                <span style={{ color: '#94A3B8', fontSize: '0.75rem' }}>{item.emotions}</span>
                              </>
                            )}
                          </div>

                          {/* Far Right: Edit and Delete icon buttons */}
                          <div
                            className="entry-actions"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              opacity: 0.4,
                              transition: 'opacity 0.15s ease',
                            }}
                          >
                            <button
                              id={`btn-edit-${item.id}`}
                              onClick={() => openEditDrawer(item)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#94A3B8',
                                padding: '0.25rem 0.35rem',
                                borderRadius: '4px',
                                cursor: 'pointer',
                              }}
                              title="Edit entry"
                            >
                              <IconPencil size={13} />
                            </button>
                            <button
                              id={`btn-delete-${item.id}`}
                              onClick={() => handleDelete(item.id)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#94A3B8',
                                padding: '0.25rem 0.35rem',
                                borderRadius: '4px',
                                cursor: 'pointer',
                              }}
                              title="Delete entry"
                            >
                              <IconTrash size={13} />
                            </button>
                          </div>
                        </div>

                        {/* ── Title ── */}
                        <div
                          style={{
                            fontSize: '0.925rem',
                            fontWeight: 600,
                            color: '#F1F5F9',
                            lineHeight: 1.35,
                          }}
                        >
                          {cardTitle}
                        </div>

                        {/* ── Meta Line (Muted, Small) ── */}
                        {(item.size || parsedTags.length > 0 || item.entryPrice) && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.45rem',
                              fontSize: '0.75rem',
                              color: '#64748B',
                              flexWrap: 'wrap',
                            }}
                          >
                            {item.size && <span>Size: {item.size} lot</span>}
                            {item.entryPrice && (
                              <>
                                <span>·</span>
                                <span>Entry: ${item.entryPrice.toFixed(2)}</span>
                              </>
                            )}
                            {item.exitPrice && (
                              <>
                                <span>·</span>
                                <span>Exit: ${item.exitPrice.toFixed(2)}</span>
                              </>
                            )}
                            {parsedTags.length > 0 && (
                              <>
                                <span>·</span>
                                <span>{parsedTags.map((t) => `#${t}`).join(' ')}</span>
                              </>
                            )}
                          </div>
                        )}

                        {/* ── Mistakes (Small Inline Chips, No Big Red Box) ── */}
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          {hasNoMistakes ? (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                backgroundColor: 'rgba(16, 185, 129, 0.08)',
                                color: '#10B981',
                                border: '1px solid rgba(16, 185, 129, 0.18)',
                                borderRadius: '4px',
                                padding: '0.12rem 0.45rem',
                                fontSize: '0.72rem',
                                fontWeight: 500,
                              }}
                            >
                              <IconCheck size={10} />
                              <span>No mistakes</span>
                            </span>
                          ) : (
                            parsedMistakes.map((m) => (
                              <span
                                key={m}
                                style={{
                                  backgroundColor: 'rgba(239, 68, 68, 0.08)',
                                  color: '#F87171',
                                  border: '1px solid rgba(239, 68, 68, 0.18)',
                                  borderRadius: '4px',
                                  padding: '0.12rem 0.45rem',
                                  fontSize: '0.72rem',
                                  fontWeight: 500,
                                }}
                              >
                                {m}
                              </span>
                            ))
                          )}
                        </div>

                        {/* ── Reflection (Collapsed 2 Lines by Default) ── */}
                        {reflectionText && (
                          <div style={{ marginTop: '0.1rem' }}>
                            <div
                              style={{
                                fontSize: '0.825rem',
                                color: '#94A3B8',
                                lineHeight: 1.55,
                                ...(isExpanded
                                  ? {}
                                  : {
                                      display: '-webkit-box',
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden',
                                    }),
                              }}
                            >
                              {reflectionText}
                            </div>

                            {/* Inline Expand Button */}
                            {reflectionText.length > 110 && (
                              <button
                                onClick={() => toggleExpandCard(item.id)}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#6366F1',
                                  fontSize: '0.75rem',
                                  fontWeight: 500,
                                  cursor: 'pointer',
                                  padding: '0.2rem 0',
                                  marginTop: '0.2rem',
                                }}
                              >
                                {isExpanded ? 'Read less' : 'Read more'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </main>

        {/* ── RIGHT: Compact Sticky Sidebar (~30%) ─────────────────────────── */}
        <aside
          style={{
            position: 'sticky',
            top: '5.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          {/* Compact Calendar */}
          <div
            style={{
              backgroundColor: '#12151C',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: '12px',
              padding: '0.9rem',
            }}
          >
            {/* Month Switcher */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.65rem',
              }}
            >
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#F1F5F9' }}>
                {calendarMonthName}
              </span>
              <div style={{ display: 'flex', gap: '0.2rem' }}>
                <button
                  onClick={prevMonth}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#64748B',
                    borderRadius: '4px',
                    padding: '0.2rem',
                    cursor: 'pointer',
                  }}
                  title="Previous month"
                >
                  <IconChevronLeft size={14} />
                </button>
                <button
                  onClick={nextMonth}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#64748B',
                    borderRadius: '4px',
                    padding: '0.2rem',
                    cursor: 'pointer',
                  }}
                  title="Next month"
                >
                  <IconChevronRight size={14} />
                </button>
              </div>
            </div>

            {/* Day of Week Headers */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gap: '2px',
                textAlign: 'center',
                marginBottom: '0.25rem',
              }}
            >
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                <span key={i} style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 500 }}>
                  {day}
                </span>
              ))}
            </div>

            {/* Days Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
              {calendarDays.map((dayObj, i) => {
                if (!dayObj) return <div key={`empty-${i}`} style={{ height: '26px' }} />;

                const isSelected = dayObj.isSelected;
                const hasEntries = dayObj.hasEntries;

                return (
                  <button
                    key={dayObj.dateString}
                    onClick={() => {
                      if (isSelected) setSelectedDate(null);
                      else setSelectedDate(dayObj.dateString);
                    }}
                    style={{
                      height: '26px',
                      borderRadius: '6px',
                      border: isSelected ? '1px solid #6366F1' : '1px solid transparent',
                      backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                      color: isSelected ? '#FFFFFF' : hasEntries ? '#F1F5F9' : '#64748B',
                      fontSize: '0.72rem',
                      fontWeight: hasEntries ? 600 : 400,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                    }}
                    title={dayObj.dateString}
                  >
                    <span>{dayObj.dayNumber}</span>
                    {hasEntries && (
                      <span
                        style={{
                          width: '3px',
                          height: '3px',
                          borderRadius: '50%',
                          backgroundColor: isSelected ? '#FFFFFF' : '#6366F1',
                          position: 'absolute',
                          bottom: '2px',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stats Block */}
          <div
            style={{
              backgroundColor: '#12151C',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: '12px',
              padding: '0.9rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Stats
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Total entries</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#F1F5F9' }}>{totalEntries}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Win / Loss</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                <span style={{ color: '#10B981' }}>{winCount} W</span>
                <span style={{ color: '#64748B', margin: '0 0.3rem' }}>·</span>
                <span style={{ color: '#EF4444' }}>{lossCount} L</span>
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Top mistake</span>
              <span style={{ fontSize: '0.8rem', color: '#CBD5E1', maxWidth: '140px', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={mostCommonMistake}>
                {mostCommonMistake}
              </span>
            </div>
          </div>

          {/* Single Small Italic Quote Line */}
          <div style={{ padding: '0 0.25rem' }}>
            <p
              style={{
                fontSize: '0.75rem',
                fontStyle: 'italic',
                color: '#64748B',
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              "{QUOTES[new Date().getDate() % QUOTES.length]}"
            </p>
          </div>
        </aside>
      </div>

      {/* ── 4. RIGHT-SIDE DRAWER (Write / Edit Entry) ────────────────────────── */}
      {isDrawerOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          {/* Subtle darkened backdrop */}
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.55)',
              backdropFilter: 'blur(3px)',
            }}
            onClick={() => setIsDrawerOpen(false)}
          />

          {/* Drawer container */}
          <aside
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '480px',
              height: '100vh',
              backgroundColor: '#12151C',
              borderLeft: '1px solid rgba(255, 255, 255, 0.06)',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-8px 0 32px rgba(0, 0, 0, 0.5)',
              zIndex: 1001,
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
              }}
            >
              <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#F1F5F9', margin: 0 }}>
                {editingId ? 'Edit Entry' : 'New Entry'}
              </h2>
              <button
                id="btn-close-drawer"
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '0.25rem',
                }}
              >
                <IconX size={18} />
              </button>
            </div>

            {/* Drawer Body (Single Simple Column) */}
            <form
              id="form-journal-drawer"
              onSubmit={handleSave}
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem',
              }}
            >
              {/* Date & Time */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                    Date
                  </label>
                  <input
                    type="date"
                    value={tradeDate}
                    onChange={(e) => setTradeDate(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      backgroundColor: '#0B0D12',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: '8px',
                      padding: '0.5rem 0.75rem',
                      color: '#F1F5F9',
                      fontSize: '0.825rem',
                      outline: 'none',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                    Time
                  </label>
                  <input
                    type="time"
                    value={tradeTime}
                    onChange={(e) => setTradeTime(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#0B0D12',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: '8px',
                      padding: '0.5rem 0.75rem',
                      color: '#F1F5F9',
                      fontSize: '0.825rem',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>

              {/* Instrument, Direction, Size */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '0.75rem', alignItems: 'end' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                    Instrument
                  </label>
                  <select
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#0B0D12',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: '8px',
                      padding: '0.5rem 0.65rem',
                      color: '#F1F5F9',
                      fontSize: '0.825rem',
                      outline: 'none',
                    }}
                  >
                    {availableSymbols.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    <option value="CUSTOM">Other</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                    Direction
                  </label>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      type="button"
                      onClick={() => setSide('BUY')}
                      style={{
                        flex: 1,
                        padding: '0.5rem 0.4rem',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        borderRadius: '6px',
                        border: side === 'BUY' ? '1px solid #10B981' : '1px solid rgba(255,255,255,0.06)',
                        backgroundColor: side === 'BUY' ? 'rgba(16, 185, 129, 0.12)' : '#0B0D12',
                        color: side === 'BUY' ? '#10B981' : '#64748B',
                        cursor: 'pointer',
                      }}
                    >
                      Buy
                    </button>
                    <button
                      type="button"
                      onClick={() => setSide('SELL')}
                      style={{
                        flex: 1,
                        padding: '0.5rem 0.4rem',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        borderRadius: '6px',
                        border: side === 'SELL' ? '1px solid #EF4444' : '1px solid rgba(255,255,255,0.06)',
                        backgroundColor: side === 'SELL' ? 'rgba(239, 68, 68, 0.12)' : '#0B0D12',
                        color: side === 'SELL' ? '#EF4444' : '#64748B',
                        cursor: 'pointer',
                      }}
                    >
                      Sell
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                    Size (Lots)
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder="1.0"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#0B0D12',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: '8px',
                      padding: '0.5rem 0.65rem',
                      color: '#F1F5F9',
                      fontSize: '0.825rem',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>

              {/* Outcome Toggle */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                  Outcome
                </label>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {TRADE_STATUS_OPTIONS.map((st) => {
                    const isSel = tradeStatus === st;
                    const color =
                      st === 'Win' ? '#10B981' : st === 'Loss' ? '#EF4444' : st === 'Breakeven' ? '#F59E0B' : '#94A3B8';
                    return (
                      <button
                        type="button"
                        key={st}
                        onClick={() => setTradeStatus(st)}
                        style={{
                          flex: 1,
                          padding: '0.45rem 0.25rem',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          borderRadius: '6px',
                          border: isSel ? `1px solid ${color}` : '1px solid rgba(255,255,255,0.06)',
                          backgroundColor: isSel ? `${color}1A` : '#0B0D12',
                          color: isSel ? color : '#64748B',
                          cursor: 'pointer',
                        }}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Net P&L (Optional) */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                  P&amp;L ($) <span style={{ opacity: 0.6 }}>(optional)</span>
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="+50.00"
                  value={pnl}
                  onChange={(e) => setPnl(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: '#0B0D12',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: '8px',
                    padding: '0.5rem 0.75rem',
                    color: '#F1F5F9',
                    fontSize: '0.825rem',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Emotion Chips */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                  Emotion
                </label>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {EMOTION_OPTIONS.map((emo) => {
                    const isSel = emotions === emo;
                    return (
                      <button
                        type="button"
                        key={emo}
                        onClick={() => setEmotions(emo)}
                        style={{
                          padding: '0.25rem 0.6rem',
                          borderRadius: '6px',
                          border: isSel ? '1px solid #6366F1' : '1px solid rgba(255,255,255,0.06)',
                          backgroundColor: isSel ? 'rgba(99, 102, 241, 0.15)' : '#0B0D12',
                          color: isSel ? '#F1F5F9' : '#64748B',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                        }}
                      >
                        {emo}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mistakes Multi-Select Chips */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                  Mistakes
                </label>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {MISTAKE_OPTIONS.map((m) => {
                    const isSel = selectedMistakes.includes(m);
                    const isPlan = m.includes('No mistake');
                    return (
                      <button
                        type="button"
                        key={m}
                        onClick={() => toggleMistake(m)}
                        style={{
                          padding: '0.25rem 0.6rem',
                          borderRadius: '6px',
                          border: isSel
                            ? isPlan
                              ? '1px solid #10B981'
                              : '1px solid #EF4444'
                            : '1px solid rgba(255,255,255,0.06)',
                          backgroundColor: isSel
                            ? isPlan
                              ? 'rgba(16, 185, 129, 0.12)'
                              : 'rgba(239, 68, 68, 0.12)'
                            : '#0B0D12',
                          color: isSel ? (isPlan ? '#10B981' : '#F87171') : '#64748B',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                        }}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title Input */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                  Title
                </label>
                <input
                  id="drawer-input-title"
                  type="text"
                  placeholder="e.g. Wait for 15M candle confirmation"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    backgroundColor: '#0B0D12',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: '8px',
                    padding: '0.55rem 0.75rem',
                    color: '#F1F5F9',
                    fontSize: '0.85rem',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Reflection Textarea (Auto-grow) */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                  Reflection
                </label>
                <textarea
                  ref={reflectionTextareaRef}
                  placeholder="What was the reason for entering? Did you follow your risk rules? What will you do differently next time?"
                  value={reflection}
                  onChange={(e) => setReflection(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: '#0B0D12',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: '8px',
                    padding: '0.65rem 0.75rem',
                    color: '#F1F5F9',
                    fontSize: '0.825rem',
                    lineHeight: 1.5,
                    outline: 'none',
                    resize: 'none',
                    minHeight: '100px',
                  }}
                />
              </div>

              {/* Tags */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748B', marginBottom: '0.35rem' }}>
                  Tags
                </label>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {STRATEGY_TAGS.map((t) => {
                    const isSel = selectedTags.includes(t);
                    return (
                      <button
                        type="button"
                        key={t}
                        onClick={() => toggleTag(t)}
                        style={{
                          padding: '0.25rem 0.55rem',
                          borderRadius: '6px',
                          border: isSel ? '1px solid rgba(99, 102, 241, 0.5)' : '1px solid rgba(255,255,255,0.06)',
                          backgroundColor: isSel ? 'rgba(99, 102, 241, 0.12)' : '#0B0D12',
                          color: isSel ? '#C7D2FE' : '#64748B',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                        }}
                      >
                        #{t}
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>

            {/* Drawer Footer (Save / Cancel) */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.65rem',
                padding: '1.25rem 1.5rem',
                borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                backgroundColor: '#12151C',
              }}
            >
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                style={{
                  backgroundColor: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: '#94A3B8',
                  padding: '0.5rem 0.95rem',
                  borderRadius: '8px',
                  fontSize: '0.825rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="form-journal-drawer"
                id="btn-save-entry"
                disabled={isSubmitting}
                style={{
                  backgroundColor: '#6366F1',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.5rem 1.15rem',
                  borderRadius: '8px',
                  fontSize: '0.825rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  opacity: isSubmitting ? 0.6 : 1,
                }}
              >
                {isSubmitting ? 'Saving...' : 'Save Entry'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
