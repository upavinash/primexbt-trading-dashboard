import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET || 'avinash-trading-dashboard-secret-32-chars-long!!',
  providers: [
    Credentials({
      name: 'Dashboard Password',
      credentials: {
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const password = credentials?.password as string;
        const dashboardPassword = process.env.DASHBOARD_PASSWORD || 'avinash123';

        if (password === dashboardPassword) {
          return {
            id: 'avinash',
            name: 'Avinash',
            email: 'dashboard@local',
          };
        }

        return null;
      },
    }),
  ],
  pages: {
    signIn: '/login',
  },
  callbacks: {
    authorized({ auth }) {
      return !!auth?.user;
    },
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
});
