import { db } from '@/lib/db';
import { journalEntries, fills } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import JournalClient, { JournalItem } from './JournalClient';

export default async function JournalPage() {
  let entries: JournalItem[] = [];
  let availableSymbols: string[] = ['BTC/USDT', 'XAU/USD', 'BTC/USD', 'CRUDE'];

  try {
    const rawEntries = await db
      .select()
      .from(journalEntries)
      .orderBy(desc(journalEntries.tradeDate), desc(journalEntries.createdAt))
      .limit(100);

    entries = rawEntries.map((e) => ({
      ...e,
      createdAt: e.createdAt instanceof Date ? e.createdAt.getTime() : (e.createdAt || Date.now()),
      updatedAt: e.updatedAt instanceof Date ? e.updatedAt.getTime() : (e.updatedAt || Date.now()),
    }));

    const distinctFills = await db
      .selectDistinct({ symbol: fills.symbol })
      .from(fills);

    const symSet = new Set<string>();
    distinctFills.forEach((f) => {
      if (f.symbol) symSet.add(f.symbol);
    });
    // Add standard defaults
    ['BTC/USDT', 'XAU/USD', 'BTC/USD', 'CRUDE'].forEach((s) => symSet.add(s));
    availableSymbols = Array.from(symSet);
  } catch (err) {
    console.error('Error fetching journal entries:', err);
  }

  return (
    <div className="animate-fade-in">
      <JournalClient initialEntries={entries} availableSymbols={availableSymbols} />
    </div>
  );
}
