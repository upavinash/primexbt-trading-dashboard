'use client';

import { useState, useTransition } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    startTransition(async () => {
      const result = await signIn('credentials', {
        password,
        redirect: false,
      });

      if (result?.error) {
        setError('Incorrect password. Please try again.');
      } else {
        router.push('/');
        router.refresh();
      }
    });
  }

  return (
    <div className="login-page">
      <div className="login-card">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">A</div>
          <div>
            <div className="login-title">Avinash</div>
            <div className="login-subtitle">Trading Dashboard</div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="login-form">
          {error && (
            <div className="login-error" role="alert">
              <span>⚠</span>
              {error}
            </div>
          )}

          <div className="input-group">
            <label className="input-label" htmlFor="password">
              Dashboard Password
            </label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your dashboard password"
              autoComplete="current-password"
              required
              autoFocus
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem', display: 'block' }}>
              Default password: <code style={{ color: 'var(--accent-primary)' }}>avinash123</code> (customizable via <code style={{ color: 'var(--gold)' }}>.env.local</code>)
            </span>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={isPending || !password}
            style={{ marginTop: '0.25rem' }}
          >
            {isPending ? (
              <>
                <span className="spinning" style={{ display: 'inline-block' }}>⟳</span>
                Signing in…
              </>
            ) : (
              <>
                <span>→</span>
                Access Dashboard
              </>
            )}
          </button>
        </form>

        <div className="login-footer">
          <span>🔒</span> Secure personal trading analytics
        </div>
      </div>
    </div>
  );
}
