import crypto from 'crypto';
import * as ed from '@noble/ed25519';
import {
  AccountMetrics,
  Fill,
  HistoryOrder,
  InstrumentSetting,
  PaginatedReportResponse,
  Position,
  ServerTimeResponse,
  Transfer,
} from './types';

const BASE_URL = process.env.PRIMEXBT_BASE_URL || 'https://api.primexbt.com';
const API_PREFIX = '/v3/trading';

export class PrimeXBTClient {
  private apiKey: string;
  private apiSecret: string;

  private serverTimeOffset: number = 0;
  private lastTimeSync: number = 0;

  constructor(apiKey?: string, apiSecret?: string) {
    this.apiKey = apiKey || process.env.PRIMEXBT_API_KEY || '';
    this.apiSecret = apiSecret || process.env.PRIMEXBT_API_SECRET_BASE64 || '';
  }

  public isConfigured(): boolean {
    return !!(this.apiKey && this.apiSecret);
  }

  /**
   * Syncs local clock with PrimeXBT server clock to avoid clock drift rejection.
   */
  private async getSynchronizedTimestamp(): Promise<number> {
    const now = Date.now();
    if (now - this.lastTimeSync > 60_000) {
      try {
        const start = Date.now();
        const res = await fetch(`${BASE_URL}${API_PREFIX}/time`, { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as ServerTimeResponse;
          const end = Date.now();
          const latency = Math.round((end - start) / 2);
          this.serverTimeOffset = data.serverTime - (end - latency);
          this.lastTimeSync = Date.now();
        }
      } catch {
        // Fallback to previous offset
      }
    }
    // Apply server offset and a 200ms safety margin so timestamp is never in the future
    return Math.floor(Date.now() + this.serverTimeOffset - 200);
  }

  /**
   * Generates Ed25519 signature according to PrimeXBT v3 spec.
   */
  private async generateSignature(
    method: string,
    path: string,
    queryString: string,
    timestamp: number,
    bodyString: string
  ): Promise<string> {
    const bodyHash = crypto
      .createHash('sha256')
      .update(bodyString || '')
      .digest('hex')
      .toLowerCase();

    // 5-line string joined by \n (no trailing newline)
    const messageToSign = [
      method.toUpperCase(),
      path,
      queryString,
      timestamp.toString(),
      bodyHash,
    ].join('\n');

    const messageBuffer = Buffer.from(messageToSign, 'utf8');
    const secretBuffer = Buffer.from(this.apiSecret, 'base64');

    // Strategy 1: Node.js crypto using PKCS#8 DER private key
    try {
      const privateKey = crypto.createPrivateKey({
        key: secretBuffer,
        format: 'der',
        type: 'pkcs8',
      });
      const sig = crypto.sign(null, messageBuffer, privateKey);
      return sig.toString('base64');
    } catch {
      // Fallback Strategy 2: Raw 32-byte seed / private key with @noble/ed25519
      try {
        const rawKey = secretBuffer.length === 32 ? secretBuffer : secretBuffer.subarray(0, 32);
        const sig = await ed.signAsync(messageBuffer, rawKey);
        return Buffer.from(sig).toString('base64');
      } catch (err: any) {
        throw new Error(`Failed to generate Ed25519 signature: ${err.message}`);
      }
    }
  }

  /**
   * Performs an authenticated request to the PrimeXBT API.
   */
  private async request<T>(
    method: 'GET' | 'POST',
    endpoint: string,
    params?: Record<string, any>,
    body?: any,
    requiresAuth: boolean = true
  ): Promise<T> {
    const path = `${API_PREFIX}${endpoint}`;
    const query = params && Object.keys(params).length > 0
      ? new URLSearchParams(
          Object.entries(params).reduce((acc, [k, v]) => {
            if (v !== undefined && v !== null) acc[k] = String(v);
            return acc;
          }, {} as Record<string, string>)
        ).toString()
      : '';

    const url = `${BASE_URL}${path}${query ? `?${query}` : ''}`;
    const bodyString = body ? JSON.stringify(body) : '';
    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };

    if (bodyString) {
      headers['Content-Type'] = 'application/json';
    }

    if (requiresAuth) {
      if (!this.isConfigured()) {
        throw new Error('PrimeXBT API credentials not configured');
      }

      const timestamp = await this.getSynchronizedTimestamp();
      const signature = await this.generateSignature(
        method,
        path,
        query,
        timestamp,
        bodyString
      );

      headers['X-API-KEY'] = this.apiKey;
      headers['X-API-TIMESTAMP'] = timestamp.toString();
      headers['X-API-SIGNATURE'] = signature;
    }

    let response = await fetch(url, {
      method,
      headers,
      body: bodyString || undefined,
      cache: 'no-store',
    });

    // Handle 503 retry (loading keys/maintenance)
    if (response.status === 503) {
      await new Promise((res) => setTimeout(res, 1000));
      response = await fetch(url, {
        method,
        headers,
        body: bodyString || undefined,
        cache: 'no-store',
      });
    }

    if (!response.ok) {
      const errText = await response.text();
      let errorJson: any;
      try {
        errorJson = JSON.parse(errText);
      } catch {
        errorJson = { message: errText };
      }
      throw new Error(
        `PrimeXBT API Error [${response.status}]: ${
          errorJson.message || errorJson.error || errText
        }`
      );
    }

    return response.json() as Promise<T>;
  }

  // ── Public Endpoints ────────────────────────────────────────────────────────

  /**
   * Test server clock / connectivity (public, no auth required)
   */
  public async getServerTime(): Promise<ServerTimeResponse> {
    return this.request<ServerTimeResponse>('GET', '/time', undefined, undefined, false);
  }

  // ── Read-Only Authenticated Endpoints ───────────────────────────────────────

  /**
   * Account metrics: balance, equity, margin, UPL
   */
  public async getAccountMetrics(): Promise<AccountMetrics> {
    return this.request<AccountMetrics>('GET', '/metrics');
  }

  /**
   * Currently open positions
   */
  public async getPositions(): Promise<Position[]> {
    return this.request<Position[]>('GET', '/positions');
  }

  /**
   * Active working orders
   */
  public async getActiveOrders(): Promise<HistoryOrder[]> {
    return this.request<HistoryOrder[]>('GET', '/orders/active');
  }

  /**
   * Historical execution fills (paginated)
   */
  public async getFills(
    options: {
      limit?: number;
      offset?: number;
      from?: number;
      to?: number;
      symbol?: string;
    } = {}
  ): Promise<PaginatedReportResponse<Fill>> {
    return this.request<PaginatedReportResponse<Fill>>('POST', '/report/fills', undefined, {
      limit: options.limit ?? 100,
      offset: options.offset ?? 0,
      from: options.from,
      to: options.to,
      symbol: options.symbol,
    });
  }

  /**
   * Historical orders (paginated)
   */
  public async getHistoricalOrders(
    options: {
      limit?: number;
      offset?: number;
      from?: number;
      to?: number;
    } = {}
  ): Promise<PaginatedReportResponse<HistoryOrder>> {
    return this.request<PaginatedReportResponse<HistoryOrder>>('POST', '/report/orders', undefined, {
      limit: options.limit ?? 100,
      offset: options.offset ?? 0,
      from: options.from,
      to: options.to,
    });
  }

  /**
   * Transfers: deposits, withdrawals, financing charges (paginated)
   */
  public async getTransfers(
    options: {
      limit?: number;
      offset?: number;
      from?: number;
      to?: number;
    } = {}
  ): Promise<PaginatedReportResponse<Transfer>> {
    return this.request<PaginatedReportResponse<Transfer>>('POST', '/report/transfers', undefined, {
      limit: options.limit ?? 100,
      offset: options.offset ?? 0,
      from: options.from,
      to: options.to,
    });
  }

  /**
   * Instrument specifications (used to verify exact symbol string, e.g. XAU/USD)
   */
  public async getInstrumentSettings(): Promise<InstrumentSetting[]> {
    return this.request<InstrumentSetting[]>('POST', '/settings');
  }
}

export const primeXBT = new PrimeXBTClient();
