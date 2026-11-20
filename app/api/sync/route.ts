import { NextResponse } from 'next/server';
import { runSync } from '@/lib/primexbt/sync';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const result = await runSync();
    return NextResponse.json({
      success: true,
      fills: result.fillsSynced,
      orders: result.ordersSynced,
      transfers: result.transfersSynced,
      positions: result.positionsSynced,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Sync failed',
      },
      { status: 500 }
    );
  }
}
