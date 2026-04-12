import './globals.css';
import { Inter } from 'next/font/google';
import { AuthProvider } from '@/lib/AuthContext';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'ChitFund Manager',
  description: 'Chit Fund Management System',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased flex flex-col min-h-screen`}>
        <AuthProvider>
          {children}
          <footer className="mt-auto border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} ChitFund Manager. All rights reserved.
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
