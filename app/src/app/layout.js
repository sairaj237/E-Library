import { Inter } from 'next/font/google';
import './globals.css';
import Providers from './providers';
import { AuthProvider } from '../contexts/AuthContext';
import ClientLayout from './ClientLayout';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Library Management System',
  description: 'A modern library management system',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <AuthProvider>
            <ClientLayout>
              {children}
            </ClientLayout>
            <ToastContainer position="top-right" autoClose={3000} />
          </AuthProvider>
        </Providers>
      </body>
    </html>
  );
}
