import { db } from '@/lib/db';
import {
  accountSnapshots,
  fills,
  openPositions,
  ordersHistory,
  syncLog,
  transfers,
} from '@/lib/db/schema';
import { desc, eq, max } from 'drizzle-orm';
import { primeXBT } from './client';

export interface SyncResult {
  success: boolean;
  fillsSynced: number;
  ordersSynced: number;
  transfersSynced: number;
  positionsSynced: number;
  error?: string;
}

export async function runSync(): Promise<SyncResult> {
  if (!primeXBT.isConfigured()) {
    throw new Error('PrimeXBT API keys are not configured');
  }

  // 1. Create running sync log
  const [logEntry] = await db
    .insert(syncLog)
    .values({
      startedAt: new Date(),
      status: 'running',
      fillsSynced: 0,
      ordersSynced: 0,
      transfersSynced: 0,
      positionsSynced: 0,
    })
    .returning({ id: syncLog.id });

  let fillsSynced = 0;
  let ordersSynced = 0;
  let transfersSynced = 0;
  let positionsSynced = 0;

  try {
    // 2. Fetch and snapshot account metrics
    const metrics = await primeXBT.getAccountMetrics();
    await db.insert(accountSnapshots).values({
      snapshotTime: new Date(),
      accountId: metrics.accountId || 'primary',
      balance: metrics.balance ?? 0,
      equity: metrics.equity ?? 0,
      realEquity: metrics.realEquity ?? metrics.equity ?? 0,
      crossEquity: metrics.crossEquity ?? metrics.equity ?? 0,
      isolatedEquity: metrics.isolatedEquity ?? 0,
      upl: metrics.upl ?? 0,
      availableMargin: metrics.availableMargin ?? 0,
      usedMargin: metrics.usedMargin ?? 0,
      maintenanceMargin: metrics.maintenanceMargin ?? 0,
      marginRatio: metrics.marginRatio ?? 0,
      openPositions: metrics.openPositions ?? 0,
      openOrders: metrics.openOrders ?? 0,
      currency: metrics.currency || 'USD',
      positionMode: metrics.positionMode || 'CROSS',
      accountType: metrics.type || 'LIVE',
      rawJson: JSON.stringify(metrics),
    });

    // 3. Fetch and snapshot open positions
    const livePositions = await primeXBT.getPositions();
    await db.delete(openPositions);
    if (livePositions && livePositions.length > 0) {
      const positionRows = livePositions.map((p) => ({
        positionId: p.id,
        symbol: p.symbol,
        side: p.side,
        qty: p.qty,
        qtyCurrency: p.qtyCurrency || p.currency,
        exposure: p.exposure,
        currency: p.currency,
        openPrice: p.openPrice,
        currentPrice: p.currentPrice,
        markPrice: p.markPrice,
        upl: p.upl,
        uplPct: p.uplPct,
        roePct: p.roePct,
        liqPrice: p.liqPrice,
        margin: p.margin,
        usedMargin: p.usedMargin,
        marginType: p.marginType,
        clientLeverage: p.clientLeverage,
        realLeverage: p.realLeverage,
        dynamicLeverage: p.dynamicLeverage,
        stopLossPrice: p.stopLossPrice,
        takeProfitPrice: p.takeProfitPrice,
        closeFee: p.closeFee,
        nextFinancingAmount: p.nextFinancingAmount,
        nextFinancingTime: p.nextFinancingTime ? new Date(p.nextFinancingTime) : undefined,
        openTime: p.openTime ? new Date(p.openTime) : undefined,
        snapshotTime: new Date(),
      }));

      await db.insert(openPositions).values(positionRows);
      positionsSynced = positionRows.length;
    }

    // 4. Incremental Fills Sync
    const [lastFill] = await db
      .select({ maxTime: max(fills.executedAt) })
      .from(fills);
    const fromFillTime = lastFill?.maxTime ? new Date(lastFill.maxTime).getTime() : undefined;

    let fillOffset = 0;
    while (true) {
      const res = await primeXBT.getFills({
        limit: 100,
        offset: fillOffset,
        from: fromFillTime,
      });

      const items = res.fills || (res as any).data || (res as any).items || [];
      if (!items || items.length === 0) break;

      for (const item of items) {
        await db
          .insert(fills)
          .values({
            fillId: item.id,
            orderId: item.orderId,
            symbol: item.symbol,
            side: item.side,
            liquidityType: item.type,
            orderType: item.orderType,
            qty: item.qty,
            price: item.price,
            fee: item.fee ?? 0,
            rpl: item.rpl ?? 0,
            currency: item.currency,
            bboAsk: item.bboAsk,
            bboBid: item.bboBid,
            executedAt: new Date(item.time),
          })
          .onConflictDoNothing({ target: fills.fillId });
      }

      fillsSynced += items.length;
      if (items.length < 100 || (res.total && fillOffset + items.length >= res.total)) {
        break;
      }
      fillOffset += items.length;
    }

    // 5. Incremental Orders Sync
    const [lastOrder] = await db
      .select({ maxTime: max(ordersHistory.placedAt) })
      .from(ordersHistory);
    const fromOrderTime = lastOrder?.maxTime ? new Date(lastOrder.maxTime).getTime() : undefined;

    let orderOffset = 0;
    while (true) {
      const res = await primeXBT.getHistoricalOrders({
        limit: 100,
        offset: orderOffset,
        from: fromOrderTime,
      });

      const items = res.orders || (res as any).data || (res as any).items || [];
      if (!items || items.length === 0) break;

      for (const item of items) {
        await db
          .insert(ordersHistory)
          .values({
            orderId: item.id,
            symbol: item.symbol,
            side: item.side,
            type: item.type,
            status: item.status,
            qty: item.qty,
            executedQty: item.executedQty,
            executedPrice: item.executedPrice,
            triggerPrice: item.triggerPrice,
            rpl: item.rpl,
            roiPct: item.roiPct,
            fee: item.fee,
            releasedMargin: item.releasedMargin,
            currency: item.currency,
            protective: item.protective,
            positionId: item.positionId,
            originId: item.originId,
            openReason: item.openReason,
            closeReason: item.closeReason,
            closeResolution: item.closeResolution,
            source: item.source,
            placedAt: new Date(item.placedAt),
            executedAt: item.executedAt ? new Date(item.executedAt) : undefined,
            clientOrderId: item.clientOrderId,
          })
          .onConflictDoNothing({ target: ordersHistory.orderId });
      }

      ordersSynced += items.length;
      if (items.length < 100 || (res.total && orderOffset + items.length >= res.total)) {
        break;
      }
      orderOffset += items.length;
    }

    // 6. Incremental Transfers Sync
    const [lastTransfer] = await db
      .select({ maxTime: max(transfers.executedAt) })
      .from(transfers);
    const fromTransferTime = lastTransfer?.maxTime ? new Date(lastTransfer.maxTime).getTime() : undefined;

    let transferOffset = 0;
    while (true) {
      const res = await primeXBT.getTransfers({
        limit: 100,
        offset: transferOffset,
        from: fromTransferTime,
      });

      const items = res.transfers || (res as any).data || (res as any).items || [];
      if (!items || items.length === 0) break;

      for (const item of items) {
        await db
          .insert(transfers)
          .values({
            transferId: item.id,
            type: item.type || item.settlement || 'TRANSFER',
            fundsType: item.fundsType || item.funds || 'BALANCE',
            qty: item.qty,
            currency: item.currency || 'USD',
            amountAfter: item.amountAfter,
            equityAfter: item.equityAfter,
            totalFundsAfter: item.totalFundsAfter,
            symbol: item.symbol,
            fillId: item.fillId,
            comment: item.comment,
            executedAt: new Date(item.executedAt || item.time || Date.now()),
          })
          .onConflictDoNothing({ target: transfers.transferId });
      }

      transfersSynced += items.length;
      if (items.length < 100 || (res.total && transferOffset + items.length >= res.total)) {
        break;
      }
      transferOffset += items.length;
    }

    // 7. Update sync log with success
    if (logEntry?.id) {
      await db
        .update(syncLog)
        .set({
          status: 'success',
          completedAt: new Date(),
          fillsSynced,
          ordersSynced,
          transfersSynced,
          positionsSynced,
        })
        .where(eq(syncLog.id, logEntry.id));
    }

    return {
      success: true,
      fillsSynced,
      ordersSynced,
      transfersSynced,
      positionsSynced,
    };
  } catch (error: any) {
    if (logEntry?.id) {
      await db
        .update(syncLog)
        .set({
          status: 'error',
          completedAt: new Date(),
          errorMessage: error.message,
          fillsSynced,
          ordersSynced,
          transfersSynced,
          positionsSynced,
        })
        .where(eq(syncLog.id, logEntry.id));
    }

    throw error;
  }
}
