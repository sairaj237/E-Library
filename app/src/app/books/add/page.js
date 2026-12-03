'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../contexts/AuthContext';
import { booksAPI } from '../../../lib/api';
import { Save, X } from 'lucide-react';
import Link from 'next/link';

export default function AddBookPage() {
  const { user, canManageBooks } = useAuth();
  const router = useRouter();
  const [formData, setFormData] = useState({
    isbn: '', title: '', author: '', publisher: '',
    publication_year: '', category: '', total_copies: 1, description: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await booksAPI.createBook({
        ...formData,
        publication_year: formData.publication_year ? parseInt(formData.publication_year) : null,
        total_copies: parseInt(formData.total_copies),
      });
      router.push('/books');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add book');
    } finally {
      setLoading(false);
    }
  };

  if (!user || !canManageBooks()) return null;

  return (
    <div className="py-6">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="md:flex md:items-center md:justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Add New Book</h1>
            <p className="mt-1 text-sm text-gray-500">Add a new book to the library collection</p>
          </div>
          <Link href="/books" className="mt-4 md:mt-0 inline-flex items-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
            <X className="mr-2 h-4 w-4" /> Cancel
          </Link>
        </div>

        <div className="bg-white shadow rounded-lg">
          <form onSubmit={handleSubmit} className="space-y-6 p-6">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">Title *</label>
                <input type="text" name="title" required value={formData.title} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" placeholder="Enter book title" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Author *</label>
                <input type="text" name="author" required value={formData.author} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" placeholder="Enter author name" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">ISBN</label>
                <input type="text" name="isbn" value={formData.isbn} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" placeholder="Enter ISBN" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Publisher</label>
                <input type="text" name="publisher" value={formData.publisher} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" placeholder="Enter publisher name" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Publication Year</label>
                <input type="number" name="publication_year" min="1000" max={new Date().getFullYear()} value={formData.publication_year} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g. 2023" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Category</label>
                <input type="text" name="category" value={formData.category} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g. Computer Science" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Total Copies *</label>
                <input type="number" name="total_copies" min="1" required value={formData.total_copies} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea name="description" rows={4} value={formData.description} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" placeholder="Enter book description" />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Link href="/books" className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">Cancel</Link>
              <button type="submit" disabled={loading} className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50">
                <Save className="mr-2 h-4 w-4" />
                {loading ? 'Adding...' : 'Add Book'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
