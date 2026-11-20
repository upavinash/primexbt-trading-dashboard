import { auth } from '@/auth';
import { db } from '@/lib/db';
import { syncLog } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import SyncButton from './SyncButton';

export default async function Header() {
  const session = await auth();

  // Get last sync time from the database
  let lastSync: Date | null = null;
  try {
    const [latestSync] = await db
      .select({ completedAt: syncLog.completedAt, status: syncLog.status })
      .from(syncLog)
      .orderBy(desc(syncLog.completedAt))
      .limit(1);
    
    if (latestSync?.completedAt && latestSync.status === 'success') {
      lastSync = latestSync.completedAt;
    }
  } catch {
    // DB might not be ready on first load
  }

  const hasApiKeys = !!(
    process.env.PRIMEXBT_API_KEY && 
    process.env.PRIMEXBT_API_SECRET_BASE64
  );

  return (
    <header className="header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div
          className={`status-dot ${hasApiKeys ? 'pending' : 'offline'}`}
          data-tooltip={hasApiKeys ? 'API key configured' : 'No API key configured'}
        />
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {hasApiKeys ? 'PrimeXBT' : 'Not connected'}
        </span>
        {lastSync && (
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            · Last sync: {lastSync.toLocaleString('en-IN', { 
              hour: '2-digit', 
              minute: '2-digit',
              day: '2-digit',
              month: 'short'
            })}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <SyncButton hasApiKeys={hasApiKeys} />
        
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '0.5rem',
          padding: '0.35rem 0.75rem',
          background: 'rgba(255,255,255,0.04)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border)',
        }}>
          <span style={{ 
            width: '24px', height: '24px',
            borderRadius: '50%',
            background: 'var(--accent-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.7rem', fontWeight: '700', color: 'white',
          }}>
            {session?.user?.name?.charAt(0) ?? 'A'}
          </span>
          <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            {session?.user?.name ?? 'Avinash'}
          </span>
        </div>
      </div>
    </header>
  );
}
