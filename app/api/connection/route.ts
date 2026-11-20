import { NextResponse } from 'next/server';
import { primeXBT } from '@/lib/primexbt/client';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Check if public API / server clock is reachable
    const timeResponse = await primeXBT.getServerTime();

    // 2. Check if API credentials are configured
    if (!primeXBT.isConfigured()) {
      return NextResponse.json({
        connected: false,
        error: 'API credentials not configured in .env.local',
        serverTime: new Date(timeResponse.serverTime).toISOString(),
      });
    }

    // 3. Test authenticated endpoint with Ed25519 signature
    const metrics = await primeXBT.getAccountMetrics();

    return NextResponse.json({
      connected: true,
      serverTime: new Date(timeResponse.serverTime).toISOString(),
      currency: metrics.currency,
      accountType: metrics.type,
      balance: metrics.balance,
      equity: metrics.equity,
      upl: metrics.upl,
      openPositions: metrics.openPositions,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        connected: false,
        error: error.message || 'Connection test failed',
      },
      { status: 500 }
    );
  }
}
