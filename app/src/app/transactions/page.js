'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { transactionsAPI, booksAPI, authAPI } from '../../lib/api';
import { Clock, BookOpen, User, Calendar, Filter, Plus, AlertTriangle } from 'lucide-react';

export default function TransactionsPage() {
  const { user, canManageBooks } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalTransactions: 0, limit: 10 });
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [issueForm, setIssueForm] = useState({ user_id: '', book_id: '', due_date: '' });
  const [returnForm, setReturnForm] = useState({ transaction_id: '', fine_amount: 0 });
  const [books, setBooks] = useState([]);
  const [users, setUsers] = useState([]);
  const [overdueBooks, setOverdueBooks] = useState([]);

  useEffect(() => {
    if (user) {
      fetchTransactions();
      if (canManageBooks()) {
        fetchBooksAndUsers();
        fetchOverdueBooks();
      }
    }
  }, [user, filter, pagination.currentPage]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const res = await transactionsAPI.getTransactions({
        page: pagination.currentPage,
        limit: pagination.limit,
        status: filter !== 'all' ? filter : undefined,
      });
      setTransactions(res.data.transactions);
      setPagination((prev) => ({ ...prev, ...res.data.pagination }));
    } catch (err) {
      console.error('Error fetching transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBooksAndUsers = async () => {
    try {
      const [booksRes, usersRes] = await Promise.all([
        booksAPI.getBooks({ limit: 1000 }),
        authAPI.getUsers(),
      ]);
      setBooks(booksRes.data.books.filter((b) => b.available_copies > 0));
      // getUsers returns a plain array
      const allUsers = Array.isArray(usersRes.data) ? usersRes.data : [];
      setUsers(allUsers.filter((u) => u.role === 'student'));
    } catch (err) {
      console.error('Error fetching books/users:', err);
    }
  };

  const fetchOverdueBooks = async () => {
    try {
      const res = await transactionsAPI.getOverdueBooks();
      setOverdueBooks(res.data.overdueBooks);
    } catch (err) {
      console.error('Error fetching overdue:', err);
    }
  };

  const handleIssueBook = async (e) => {
    e.preventDefault();
    try {
      await transactionsAPI.issueBook(issueForm);
      setShowIssueForm(false);
      setIssueForm({ user_id: '', book_id: '', due_date: '' });
      fetchTransactions();
      fetchBooksAndUsers();
    } catch (err) {
      alert('Error issuing book: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleReturnBook = async (e) => {
    e.preventDefault();
    try {
      await transactionsAPI.returnBook(returnForm);
      setShowReturnForm(false);
      setReturnForm({ transaction_id: '', fine_amount: 0 });
      fetchTransactions();
      fetchOverdueBooks();
    } catch (err) {
      alert('Error returning book: ' + (err.response?.data?.error || err.message));
    }
  };

  const isOverdue = (dueDate, status) => status === 'issued' && new Date(dueDate) < new Date();

  const statusColor = (status) =>
    status === 'returned' ? 'bg-green-100 text-green-800' :
      status === 'issued' ? 'bg-yellow-100 text-yellow-800' :
        'bg-gray-100 text-gray-800';

  if (!user) return null;

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="md:flex md:items-center md:justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
            <p className="mt-1 text-sm text-gray-500">
              {user.role === 'student' ? 'View your book borrowing history' : 'Manage book issue and return transactions'}
            </p>
          </div>
          {canManageBooks() && (
            <div className="mt-4 md:mt-0 flex gap-3">
              <button onClick={() => setShowIssueForm(true)} className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
                <Plus className="mr-2 h-4 w-4" /> Issue Book
              </button>
              <button onClick={() => setShowReturnForm(true)} className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700">
                <Clock className="mr-2 h-4 w-4" /> Return Book
              </button>
            </div>
          )}
        </div>

        {/* Overdue Alert */}
        {canManageBooks() && overdueBooks.length > 0 && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-red-800">Overdue Books Alert</h3>
              <p className="mt-1 text-sm text-red-700">There are {overdueBooks.length} overdue books that need attention.</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white shadow rounded-lg p-4 mb-6 flex items-center gap-4">
          <Filter className="h-5 w-5 text-gray-400" />
          {['all', 'issued', 'returned'].map((s) => (
            <button key={s} onClick={() => { setFilter(s); setPagination((p) => ({ ...p, currentPage: 1 })); }} className={`px-3 py-2 rounded-md text-sm font-medium capitalize ${filter === s ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-700'}`}>
              {s}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-8 text-center">
              <Clock className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No transactions found</h3>
            </div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {transactions.map((t) => (
                <li key={t.id}>
                  <div className="px-4 py-4 sm:px-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <BookOpen className="h-8 w-8 text-indigo-600 flex-shrink-0 mt-1" />
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-lg font-medium text-gray-900">{t.title}</p>
                            {isOverdue(t.due_date, t.status) && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Overdue</span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600">by {t.author}</p>
                          <div className="mt-1 flex flex-wrap gap-4 text-sm text-gray-500">
                            <span className="flex items-center gap-1"><User className="h-4 w-4" />{t.full_name}{t.student_id && ` (${t.student_id})`}</span>
                            <span className="flex items-center gap-1"><Calendar className="h-4 w-4" />Issued: {new Date(t.issue_date).toLocaleDateString()}</span>
                            <span className="flex items-center gap-1"><Calendar className="h-4 w-4" />Due: {new Date(t.due_date).toLocaleDateString()}</span>
                            {t.return_date && <span className="flex items-center gap-1"><Calendar className="h-4 w-4" />Returned: {new Date(t.return_date).toLocaleDateString()}</span>}
                          </div>
                          {t.fine_amount > 0 && <p className="mt-1 text-sm text-red-600">Fine: ${t.fine_amount}</p>}
                        </div>
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColor(t.status)}`}>
                        {t.status}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Issue Book Modal */}
      {showIssueForm && (
        <Modal title="Issue Book" onClose={() => setShowIssueForm(false)}>
          <form onSubmit={handleIssueBook} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
              <select value={issueForm.user_id} onChange={(e) => setIssueForm((p) => ({ ...p, user_id: e.target.value }))} required className="block w-full border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm">
                <option value="">Select a student</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.full_name} ({u.student_id || u.username})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Book</label>
              <select value={issueForm.book_id} onChange={(e) => setIssueForm((p) => ({ ...p, book_id: e.target.value }))} required className="block w-full border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm">
                <option value="">Select a book</option>
                {books.map((b) => <option key={b.id} value={b.id}>{b.title} by {b.author} (Available: {b.available_copies})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
              <input type="date" value={issueForm.due_date} onChange={(e) => setIssueForm((p) => ({ ...p, due_date: e.target.value }))} required min={new Date().toISOString().split('T')[0]} className="block w-full border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm" />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowIssueForm(false)} className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700">Issue Book</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Return Book Modal */}
      {showReturnForm && (
        <Modal title="Return Book" onClose={() => setShowReturnForm(false)}>
          <form onSubmit={handleReturnBook} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Transaction</label>
              <select value={returnForm.transaction_id} onChange={(e) => setReturnForm((p) => ({ ...p, transaction_id: e.target.value }))} required className="block w-full border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm">
                <option value="">Select a transaction</option>
                {transactions.filter((t) => t.status === 'issued').map((t) => <option key={t.id} value={t.id}>{t.title} — {t.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fine Amount ($)</label>
              <input type="number" step="0.01" min="0" value={returnForm.fine_amount} onChange={(e) => setReturnForm((p) => ({ ...p, fine_amount: parseFloat(e.target.value) || 0 }))} className="block w-full border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm" placeholder="0.00" />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowReturnForm(false)} className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700">Return Book</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">{title}</h3>
        {children}
      </div>
    </div>
  );
}
