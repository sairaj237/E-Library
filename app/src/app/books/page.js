'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { booksAPI } from '../../lib/api';
import { Search, Plus, Edit, Trash2, BookOpen, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export default function BooksPage() {
  const { user, canManageBooks } = useAuth();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalBooks: 0, limit: 10 });
  const [deleteModal, setDeleteModal] = useState({ open: false, book: null });

  useEffect(() => {
    if (user) {
      fetchBooks();
      fetchCategories();
    }
  }, [user, pagination.currentPage, searchTerm, selectedCategory]);

  const fetchBooks = async () => {
    try {
      setLoading(true);
      const res = await booksAPI.getBooks({
        page: pagination.currentPage,
        limit: pagination.limit,
        search: searchTerm || undefined,
        category: selectedCategory || undefined,
      });
      setBooks(res.data.books);
      setPagination((prev) => ({ ...prev, ...res.data.pagination }));
    } catch (err) {
      console.error('Error fetching books:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await booksAPI.getCategories();
      setCategories(res.data.categories);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const handleDeleteBook = async (bookId) => {
    try {
      await booksAPI.deleteBook(bookId);
      setDeleteModal({ open: false, book: null });
      fetchBooks();
    } catch (err) {
      alert('Error deleting book: ' + (err.response?.data?.error || err.message));
    }
  };

  if (!user) return null;

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="md:flex md:items-center md:justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Books Management</h1>
            <p className="mt-1 text-sm text-gray-500">Browse and manage the library collection</p>
          </div>
          {canManageBooks() && (
            <Link href="/books/add" className="mt-4 md:mt-0 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
              <Plus className="mr-2 h-4 w-4" /> Add Book
            </Link>
          )}
        </div>

        {/* Search */}
        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setPagination((p) => ({ ...p, currentPage: 1 })); }}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Search by title, author, or ISBN..."
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => { setSelectedCategory(e.target.value); setPagination((p) => ({ ...p, currentPage: 1 })); }}
              className="md:w-48 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {/* List */}
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            </div>
          ) : books.length === 0 ? (
            <div className="p-8 text-center">
              <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No books found</h3>
              <p className="mt-1 text-sm text-gray-500">{searchTerm || selectedCategory ? 'Try adjusting your search criteria.' : 'Get started by adding a new book.'}</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {books.map((book) => (
                <li key={book.id}>
                  <div className="px-4 py-4 sm:px-6 flex items-start justify-between">
                    <div className="flex items-start">
                      <BookOpen className="h-8 w-8 text-indigo-600 flex-shrink-0 mt-1" />
                      <div className="ml-4">
                        <div className="flex items-center gap-2">
                          <p className="text-lg font-medium text-gray-900">{book.title}</p>
                          {book.available_copies === 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Out of Stock</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">by {book.author}</p>
                        <div className="mt-1 flex flex-wrap gap-3 text-sm text-gray-500">
                          {book.isbn && <span>ISBN: {book.isbn}</span>}
                          {book.category && <span>Category: {book.category}</span>}
                          {book.publisher && <span>Publisher: {book.publisher}</span>}
                          {book.publication_year && <span>Year: {book.publication_year}</span>}
                        </div>
                        <p className="text-sm text-gray-500 mt-1">Available: {book.available_copies} / {book.total_copies}</p>
                        {book.description && <p className="text-sm text-gray-600 mt-1">{book.description}</p>}
                      </div>
                    </div>
                    {canManageBooks() && (
                      <div className="flex items-center gap-2 ml-4">
                        <Link href={`/books/edit/${book.id}`} className="p-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50">
                          <Edit className="h-4 w-4" />
                        </Link>
                        {user.role === 'admin' && (
                          <button onClick={() => setDeleteModal({ open: true, book })} className="p-2 border border-red-300 rounded-md text-red-700 hover:bg-red-50">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-gray-700">
              Showing <span className="font-medium">{(pagination.currentPage - 1) * pagination.limit + 1}</span>–
              <span className="font-medium">{Math.min(pagination.currentPage * pagination.limit, pagination.totalBooks)}</span> of{' '}
              <span className="font-medium">{pagination.totalBooks}</span>
            </p>
            <nav className="inline-flex rounded-md shadow-sm -space-x-px">
              <button onClick={() => setPagination((p) => ({ ...p, currentPage: p.currentPage - 1 }))} disabled={pagination.currentPage === 1} className="px-2 py-2 rounded-l-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50">
                <ChevronLeft className="h-5 w-5" />
              </button>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                <button key={p} onClick={() => setPagination((prev) => ({ ...prev, currentPage: p }))} className={`px-4 py-2 border text-sm font-medium ${p === pagination.currentPage ? 'z-10 bg-indigo-50 border-indigo-500 text-indigo-600' : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'}`}>{p}</button>
              ))}
              <button onClick={() => setPagination((p) => ({ ...p, currentPage: p.currentPage + 1 }))} disabled={pagination.currentPage === pagination.totalPages} className="px-2 py-2 rounded-r-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50">
                <ChevronRight className="h-5 w-5" />
              </button>
            </nav>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      {deleteModal.open && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mx-auto mb-4">
              <Trash2 className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 text-center mb-2">Delete Book</h3>
            <p className="text-sm text-gray-500 text-center mb-6">Are you sure you want to delete "{deleteModal.book?.title}"? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteModal({ open: false, book: null })} className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">Cancel</button>
              <button onClick={() => handleDeleteBook(deleteModal.book.id)} className="flex-1 px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
