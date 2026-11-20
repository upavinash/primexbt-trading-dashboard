'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface SettingsClientProps {
  hasApiKey: boolean;
  hasSecret: boolean;
  hasPassword: boolean;
  recentLogs: any[];
}

export default function SettingsClient({
  hasApiKey,
  hasSecret,
  hasPassword,
  recentLogs,
}: SettingsClientProps) {
  const router = useRouter();
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<{
    success?: boolean;
    message?: string;
    serverTime?: string;
    details?: any;
  } | null>(null);

  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  async function handleTestConnection() {
    setTestingConnection(true);
    setConnectionResult(null);

    try {
      const res = await fetch('/api/connection');
      const data = await res.json();
      if (res.ok && data.connected) {
        setConnectionResult({
          success: true,
          message: 'Connection successful! PrimeXBT API authenticated.',
          serverTime: data.serverTime,
          details: data,
        });
      } else {
        setConnectionResult({
          success: false,
          message: data.error || 'Connection failed. Please check your credentials.',
          details: data,
        });
      }
    } catch (err: any) {
      setConnectionResult({
        success: false,
        message: err.message || 'Network error reaching /api/connection',
      });
    } finally {
      setTestingConnection(false);
    }
  }

  async function handleManualSync() {
    setSyncing(true);
    setSyncResult(null);

    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setSyncResult(`Sync completed! Fills: ${data.fills ?? 0}, Orders: ${data.orders ?? 0}`);
        router.refresh();
      } else {
        setSyncResult(`Sync failed: ${data.error || 'Unknown error'}`);
      }
    } catch (err: any) {
      setSyncResult(`Sync error: ${err.message}`);
    } finally {
      setSyncing(false);
    }
  }

  const isConfigured = hasApiKey && hasSecret;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* API Status Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>PrimeXBT Connection Status</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Server-side Ed25519 authentication configuration
            </p>
          </div>
          <span className={`badge ${isConfigured ? 'badge-green' : 'badge-red'}`}>
            {isConfigured ? 'CREDENTIALS DETECTED' : 'NOT CONFIGURED'}
          </span>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div style={{ padding: '0.75rem 1rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
              <div className="num-label">API Key</div>
              <div style={{ fontWeight: '600', color: hasApiKey ? 'var(--green)' : 'var(--red)', marginTop: '0.25rem' }}>
                {hasApiKey ? '✓ Configured' : '✗ Missing'}
              </div>
            </div>

            <div style={{ padding: '0.75rem 1rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
              <div className="num-label">Ed25519 Secret</div>
              <div style={{ fontWeight: '600', color: hasSecret ? 'var(--green)' : 'var(--red)', marginTop: '0.25rem' }}>
                {hasSecret ? '✓ Configured' : '✗ Missing'}
              </div>
            </div>

            <div style={{ padding: '0.75rem 1rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
              <div className="num-label">Dashboard Password</div>
              <div style={{ fontWeight: '600', color: hasPassword ? 'var(--green)' : 'var(--yellow)', marginTop: '0.25rem' }}>
                {hasPassword ? '✓ Protected' : '⚠ Default/Not set'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '0.5rem' }}>
            <button
              onClick={handleTestConnection}
              disabled={testingConnection}
              className="btn btn-primary"
            >
              {testingConnection ? 'Testing Connection…' : 'Test API Connection'}
            </button>

            <button
              onClick={handleManualSync}
              disabled={syncing || !isConfigured}
              className="btn btn-secondary"
            >
              {syncing ? 'Synchronizing…' : 'Run Full Sync Now'}
            </button>
          </div>

          {connectionResult && (
            <div
              style={{
                padding: '0.85rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                background: connectionResult.success ? 'var(--green-muted)' : 'var(--red-muted)',
                border: `1px solid ${connectionResult.success ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                color: connectionResult.success ? 'var(--green)' : 'var(--red)',
                fontSize: '0.875rem',
              }}
            >
              <strong>{connectionResult.message}</strong>
              {connectionResult.serverTime && (
                <div style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: 'var(--text-secondary)' }}>
                  Broker Server Time: {connectionResult.serverTime}
                </div>
              )}
            </div>
          )}

          {syncResult && (
            <div
              style={{
                padding: '0.85rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                background: syncResult.includes('failed') ? 'var(--red-muted)' : 'var(--green-muted)',
                fontSize: '0.875rem',
                color: syncResult.includes('failed') ? 'var(--red)' : 'var(--green)',
              }}
            >
              {syncResult}
            </div>
          )}
        </div>
      </div>

      {/* Setup Guide Card */}
      <div className="card">
        <div className="card-header">
          <h3>PrimeXBT Setup Guide</h3>
          <span className="badge badge-gold">READ-ONLY SECURITY</span>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          <p>
            To connect your live PrimeXBT account safely, create a file named <code style={{ color: 'var(--gold)', background: 'rgba(245,158,11,0.1)', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>.env.local</code> in the <code style={{ color: 'var(--text-primary)' }}>trading-dashboard</code> folder:
          </p>

          <pre style={{ background: 'var(--bg-base)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', overflowX: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
{`PRIMEXBT_API_KEY=pxk_your_api_key_here
PRIMEXBT_API_SECRET_BASE64=MC4CAQAw...your_base64_private_key...
AUTH_SECRET=any_random_32_character_secret_string
DASHBOARD_PASSWORD=your_secure_password`}
          </pre>

          <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <li>
              <strong>Read-only key:</strong> Always ensure the API key has ONLY <code style={{ color: 'var(--accent-primary)' }}>read</code> permissions enabled. Do NOT enable trading permissions.
            </li>
            <li>
              <strong>Ed25519 format:</strong> The private key secret should be base64-encoded as provided by PrimeXBT.
            </li>
            <li>
              <strong>Local security:</strong> All credentials remain strictly on your local machine and are never transmitted to client browsers or third parties.
            </li>
          </ul>
        </div>
      </div>

      {/* Sync History Table Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Sync History Log</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Past synchronization runs and status
            </p>
          </div>
          <span className="badge badge-gray">{recentLogs.length} runs</span>
        </div>
        <div className="card-body">
          {recentLogs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <div className="empty-state-title">No Sync Runs Recorded</div>
              <div className="empty-state-desc">
                Logs will automatically appear here once synchronization is triggered.
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.5rem' }}>Time</th>
                    <th style={{ padding: '0.5rem' }}>Status</th>
                    <th style={{ padding: '0.5rem' }}>Fills Synced</th>
                    <th style={{ padding: '0.5rem' }}>Orders Synced</th>
                    <th style={{ padding: '0.5rem' }}>Error</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.map((log) => (
                    <tr key={log.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.5rem' }}>
                        {new Date(log.startedAt).toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding: '0.5rem' }}>
                        <span className={`badge ${log.status === 'success' ? 'badge-green' : 'badge-red'}`}>
                          {log.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.5rem' }}>{log.fillsSynced}</td>
                      <td style={{ padding: '0.5rem' }}>{log.ordersSynced}</td>
                      <td style={{ padding: '0.5rem', color: 'var(--red)' }}>{log.errorMessage || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
