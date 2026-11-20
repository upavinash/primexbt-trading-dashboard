'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface SyncButtonProps {
  hasApiKeys: boolean;
}

export default function SyncButton({ hasApiKeys }: SyncButtonProps) {
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  async function handleSync() {
    if (!hasApiKeys || isSyncing) return;

    setIsSyncing(true);
    setSyncMessage(null);

    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Sync failed');
      }

      setSyncMessage('Synced successfully');
      router.refresh();
      setTimeout(() => setSyncMessage(null), 3000);
    } catch (err: any) {
      setSyncMessage(err.message || 'Sync failed');
      setTimeout(() => setSyncMessage(null), 4000);
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <button
        onClick={handleSync}
        disabled={!hasApiKeys || isSyncing}
        className={`btn btn-sm ${hasApiKeys ? 'btn-secondary' : 'btn-ghost'}`}
        title={!hasApiKeys ? 'Configure API keys in .env.local to sync' : 'Sync data with PrimeXBT'}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          cursor: !hasApiKeys || isSyncing ? 'not-allowed' : 'pointer',
          opacity: !hasApiKeys ? 0.6 : 1,
        }}
      >
        <span
          className={isSyncing ? 'spinning' : ''}
          style={{ display: 'inline-block', fontSize: '0.9rem' }}
        >
          ⟳
        </span>
        <span>{isSyncing ? 'Syncing…' : 'Sync'}</span>
      </button>

      {syncMessage && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            padding: '0.35rem 0.65rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.75rem',
            color: syncMessage.includes('fail') ? 'var(--red)' : 'var(--green)',
            whiteSpace: 'nowrap',
            zIndex: 50,
            boxShadow: 'var(--shadow-md)',
          }}
        >
          {syncMessage}
        </div>
      )}
    </div>
  );
}
