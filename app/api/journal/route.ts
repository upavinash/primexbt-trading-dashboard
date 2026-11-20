import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { journalEntries } from '@/lib/db/schema';
import { desc, eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

function parseNumber(val: any): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = parseFloat(val);
  return isNaN(num) ? null : num;
}

function parseArrayField(val: any): string {
  if (Array.isArray(val)) {
    return JSON.stringify(val);
  }
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return val;
    } catch {
      // Return as single-element array if plain string
      return JSON.stringify([val]);
    }
  }
  return '[]';
}

export async function GET() {
  try {
    const entries = await db
      .select()
      .from(journalEntries)
      .orderBy(desc(journalEntries.tradeDate), desc(journalEntries.createdAt));

    return NextResponse.json({ entries });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch entries' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.tradeDate) {
      return NextResponse.json({ error: 'Trade date is required' }, { status: 400 });
    }

    const [created] = await db
      .insert(journalEntries)
      .values({
        tradeDate: body.tradeDate,
        tradeTime: body.tradeTime || '',
        symbol: body.symbol || 'XAU/USD',
        side: body.side || 'BUY',
        tradeStatus: body.tradeStatus || 'Open',
        entryPrice: parseNumber(body.entryPrice),
        exitPrice: parseNumber(body.exitPrice),
        size: parseNumber(body.size),
        pnl: parseNumber(body.pnl),
        notes: body.notes || '',
        emotions: body.emotions || 'Calm',
        tags: parseArrayField(body.tags),
        mistakes: parseArrayField(body.mistakes),
        mistakesNotes: body.mistakesNotes || '',
        thinkingBefore: body.thinkingBefore || '',
        reasonWhy: body.reasonWhy || '',
        feelingDuring: body.feelingDuring || '',
        reactionPnl: body.reactionPnl || '',
        whatDidRight: body.whatDidRight || '',
        whatDidWrong: body.whatDidWrong || '',
        whatLearned: body.whatLearned || '',
        doDifferently: body.doDifferently || '',
        ruleToFollow: body.ruleToFollow || '',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return NextResponse.json({ success: true, entry: created });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to save entry' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const id = body.id ? parseInt(body.id, 10) : null;

    if (!id || isNaN(id)) {
      return NextResponse.json({ error: 'Valid entry id is required for update' }, { status: 400 });
    }

    const [updated] = await db
      .update(journalEntries)
      .set({
        tradeDate: body.tradeDate,
        tradeTime: body.tradeTime || '',
        symbol: body.symbol || 'XAU/USD',
        side: body.side || 'BUY',
        tradeStatus: body.tradeStatus || 'Open',
        entryPrice: parseNumber(body.entryPrice),
        exitPrice: parseNumber(body.exitPrice),
        size: parseNumber(body.size),
        pnl: parseNumber(body.pnl),
        notes: body.notes || '',
        emotions: body.emotions || 'Calm',
        tags: parseArrayField(body.tags),
        mistakes: parseArrayField(body.mistakes),
        mistakesNotes: body.mistakesNotes || '',
        thinkingBefore: body.thinkingBefore || '',
        reasonWhy: body.reasonWhy || '',
        feelingDuring: body.feelingDuring || '',
        reactionPnl: body.reactionPnl || '',
        whatDidRight: body.whatDidRight || '',
        whatDidWrong: body.whatDidWrong || '',
        whatLearned: body.whatLearned || '',
        doDifferently: body.doDifferently || '',
        ruleToFollow: body.ruleToFollow || '',
        updatedAt: new Date(),
      })
      .where(eq(journalEntries.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, entry: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update entry' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idStr = searchParams.get('id');

    if (!idStr) {
      return NextResponse.json({ error: 'Missing entry id' }, { status: 400 });
    }

    const id = parseInt(idStr, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid entry id' }, { status: 400 });
    }

    await db.delete(journalEntries).where(eq(journalEntries.id, id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete entry' }, { status: 500 });
  }
}
