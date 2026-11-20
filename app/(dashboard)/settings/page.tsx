import { db } from '@/lib/db';
import { syncLog } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import SettingsClient from './SettingsClient';

export default async function SettingsPage() {
  const hasApiKey = !!process.env.PRIMEXBT_API_KEY;
  const hasSecret = !!process.env.PRIMEXBT_API_SECRET_BASE64;
  const hasPassword = !!process.env.DASHBOARD_PASSWORD;

  let recentLogs: any[] = [];
  try {
    recentLogs = await db
      .select()
      .from(syncLog)
      .orderBy(desc(syncLog.startedAt))
      .limit(10);
  } catch {
    // DB newly initialized
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '1000px' }}>
      <div>
        <h1>Settings &amp; API Configuration</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
          Manage your PrimeXBT read-only connection, data synchronization, and dashboard credentials.
        </p>
      </div>

      <SettingsClient
        hasApiKey={hasApiKey}
        hasSecret={hasSecret}
        hasPassword={hasPassword}
        recentLogs={recentLogs}
      />
    </div>
  );
}
