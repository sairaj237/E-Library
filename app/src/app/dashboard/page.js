'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { booksAPI, transactionsAPI } from '../../lib/api';
import { BookOpen, Clock, LogOut, Search, Plus } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const { user, logout } = useAuth();

  const [stats, setStats] = useState({
    totalBooks: 0,
    availableBooks: 0,
    issuedBooks: 0,
    overdueBooks: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      const booksResponse = await booksAPI.getBooks({ limit: 1000 });
      const books = booksResponse.data.books;

      const totalBooks = books.length;
      const availableBooks = books.reduce((sum, b) => sum + (b.available_copies || 0), 0);
      const totalCopies = books.reduce((sum, b) => sum + (b.total_copies || 0), 0);
      const issuedBooks = totalCopies - availableBooks;

      const transactionsResponse = await transactionsAPI.getTransactions({ limit: 5 });
      setRecentTransactions(transactionsResponse.data.transactions || []);

      let overdueBooks = 0;
      if (user.role === 'admin' || user.role === 'librarian') {
        const overdueResponse = await transactionsAPI.getOverdueBooks();
        overdueBooks = (overdueResponse.data.overdueBooks || []).length;
      }

      setStats({ totalBooks, availableBooks, issuedBooks, overdueBooks });
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
          <button
            onClick={logout}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </button>
        </div>

        {/* Welcome */}
        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            Welcome back, {user.full_name}!
          </h2>
          <p className="text-gray-600 mt-1 capitalize">Role: {user.role}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <StatCard label="Total Books" value={stats.totalBooks} icon={<BookOpen className="h-6 w-6 text-gray-400" />} />
          <StatCard label="Available" value={stats.availableBooks} icon={<BookOpen className="h-6 w-6 text-green-400" />} />
          <StatCard label="Issued" value={stats.issuedBooks} icon={<Clock className="h-6 w-6 text-yellow-400" />} />
          {(user.role === 'admin' || user.role === 'librarian') && (
            <StatCard label="Overdue" value={stats.overdueBooks} icon={<Clock className="h-6 w-6 text-red-400" />} />
          )}
        </div>

        {/* Quick Actions */}
        <div className="mb-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <QuickAction href="/books" icon={<Search className="h-6 w-6 text-indigo-600" />} bg="bg-indigo-100" title="Search Books" desc="Find books in the library" />
            {(user.role === 'admin' || user.role === 'librarian') && (
              <QuickAction href="/books/add" icon={<Plus className="h-6 w-6 text-green-600" />} bg="bg-green-100" title="Add New Book" desc="Add a new book to the library" />
            )}
            <QuickAction href="/transactions" icon={<Clock className="h-6 w-6 text-blue-600" />} bg="bg-blue-100" title="View Transactions" desc="Check book issue/return history" />
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Recent Transactions</h3>
          </div>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
              </div>
            ) : (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {['Book', 'Student', 'Issue Date', 'Due Date', 'Status'].map((h) => (
                      <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recentTransactions.length > 0 ? (
                    recentTransactions.map((t) => (
                      <tr key={t.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{t.title || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{t.full_name || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{t.issue_date ? new Date(t.issue_date).toLocaleDateString() : '—'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{t.due_date ? new Date(t.due_date).toLocaleDateString() : '—'}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            t.status === 'returned' ? 'bg-green-100 text-green-800' :
                            t.status === 'issued' && new Date(t.due_date) < new Date() ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {t.status === 'issued' && new Date(t.due_date) < new Date() ? 'Overdue' : t.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">No recent transactions found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="p-5">
        <div className="flex items-center">
          <div className="flex-shrink-0">{icon}</div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">{label}</dt>
              <dd className="text-lg font-medium text-gray-900">{value}</dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickAction({ href, icon, bg, title, desc }) {
  return (
    <Link href={href} className="bg-white p-4 border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center">
        <div className={`flex-shrink-0 ${bg} p-3 rounded-md`}>{icon}</div>
        <div className="ml-4">
          <h3 className="text-sm font-medium text-gray-900">{title}</h3>
          <p className="text-sm text-gray-500">{desc}</p>
        </div>
      </div>
    </Link>
  );
}
