/**
 * PrimeXBT Trading API v3 TypeScript Definitions
 */

export interface ServerTimeResponse {
  serverTime: number;
  recvWindowMs: number;
}

export interface AccountMetrics {
  balance: number;
  equity: number;
  realEquity: number;
  crossEquity?: number;
  isolatedEquity?: number;
  upl: number;
  availableMargin: number;
  usedMargin: number;
  maintenanceMargin: number;
  marginRatio: number;
  marginLevel?: number;
  openPositions: number;
  openOrders: number;
  positionMode: 'CROSS' | 'ISOLATED' | string;
  type: 'LIVE' | 'DEMO' | string;
  currency: string;
  currencyScale: number;
  accountId?: string;
  blocked?: boolean;
  closed?: boolean;
}

export interface Position {
  id: number;
  symbol: string;
  side: 'BUY' | 'SELL';
  qty: number;
  qtyCurrency: string;
  exposure?: number;
  currency: string;
  openPrice: number;
  currentPrice?: number;
  markPrice: number;
  upl: number;
  uplPct: number;
  roePct: number;
  liqPrice?: number;
  margin: number;
  usedMargin: number;
  marginType: 'CROSS' | 'ISOLATED' | string;
  clientLeverage: number;
  realLeverage: number;
  dynamicLeverage: boolean;
  stopLossPrice?: number;
  takeProfitPrice?: number;
  closeFee?: number;
  nextFinancingAmount?: number;
  nextFinancingTime?: number;
  openTime?: number;
}

export interface Fill {
  id: number;
  orderId: number;
  symbol: string;
  side: 'BUY' | 'SELL';
  type: 'MAKER' | 'TAKER';
  orderType?: string;
  qty: number;
  price?: number;
  fee?: number;
  rpl?: number;
  currency: string;
  bboAsk?: number;
  bboBid?: number;
  time: number;
}

export interface HistoryOrder {
  id: number;
  symbol: string;
  side: 'BUY' | 'SELL';
  type: string;
  status: 'FILLED' | 'CANCELLED' | 'REJECTED' | 'EXPIRED' | string;
  qty?: number;
  executedQty: number;
  executedPrice?: number;
  triggerPrice?: number;
  rpl?: number;
  roiPct?: number;
  fee?: number;
  releasedMargin?: number;
  currency: string;
  protective: boolean;
  positionId?: number;
  originId?: number;
  openReason?: string;
  closeReason?: string;
  closeResolution?: string;
  source?: string;
  placedAt: number;
  executedAt?: number;
  clientOrderId?: string;
}

export interface Transfer {
  id: number;
  type?: string;
  settlement?: string;
  funds?: string;
  fundsType?: string;
  qty: number;
  currency: string;
  amountAfter: number;
  equityAfter?: number;
  totalFundsAfter?: number;
  symbol?: string;
  fillId?: number;
  comment?: string;
  time?: number;
  executedAt?: number;
}

export interface InstrumentSetting {
  symbol: string;
  baseCurrency: string;
  quoteCurrency: string;
  tickSize: number;
  minQty: number;
  maxQty: number;
  contractMultiplier?: number;
  leverageMax?: number;
  active: boolean;
}

export interface PaginatedReportResponse<T> {
  data?: T[];
  items?: T[];
  fills?: T[];
  orders?: T[];
  transfers?: T[];
  total: number;
  limit: number;
  offset: number;
}
