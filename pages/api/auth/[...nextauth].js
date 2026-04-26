import NextAuth from "next-auth"
import AzureADProvider from "next-auth/providers/azure-ad";
import CredentialsProvider from "next-auth/providers/credentials";

const adminProvider = CredentialsProvider({
  id: 'admin-credentials',
  name: 'Admin Login',
  credentials: {
    username: { label: 'Username', type: 'text' },
    password: { label: 'Password', type: 'password' },
  },
  async authorize(credentials) {
    if (
      credentials?.username === process.env.ADMIN_USERNAME &&
      credentials?.password === process.env.ADMIN_PASSWORD
    ) {
      return { id: 'admin', name: 'Admin', email: 'admin@myecr.internal', role: 'admin' };
    }
    return null;
  },
});

const devProvider = CredentialsProvider({
  id: 'dev-credentials',
  name: 'Dev Login',
  credentials: {
    name:  { label: 'Name',  type: 'text'  },
    email: { label: 'Email', type: 'email' },
  },
  async authorize(credentials) {
    return {
      id:    'dev-user-001',
      name:  credentials?.name  || 'Dev User',
      email: credentials?.email || 'dev@ecrchs.net',
      image: null,
    };
  },
});

const prodProvider = AzureADProvider({
  clientId:     process.env.AZURE_AD_CLIENT_ID,
  clientSecret: process.env.AZURE_AD_CLIENT_SECRET,
  tenantId:     process.env.AZURE_AD_TENANT_ID,
});

const isDev = process.env.NODE_ENV !== 'production';

export const authOptions = {
  providers: [
    adminProvider,
    isDev ? devProvider : prodProvider,
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user?.role) token.role = user.role;
      return token;
    },
    async session({ session, token }) {
      if (token?.role) session.user.role = token.role;
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith('/')) return new URL(url, baseUrl).toString();
      else if (new URL(url).origin === baseUrl) return url;
      return url;
    },
  },
}

export default NextAuth(authOptions)
