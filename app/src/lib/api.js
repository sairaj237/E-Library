// Fetch-based API client using relative URLs (same-origin, no CORS needed)

async function request(method, path, body, params) {
  let url = path;

  if (params) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.set(k, v);
    });
    const qs = query.toString();
    if (qs) url += '?' + qs;
  }

  const options = {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  };

  if (body) options.body = JSON.stringify(body);

  const res = await fetch(url, options);

  if (res.status === 401 && typeof window !== 'undefined') {
    window.location.href = '/login';
    return;
  }

  const data = await res.json();

  if (!res.ok) {
    const err = new Error(data?.error || 'Request failed');
    err.response = { data, status: res.status };
    throw err;
  }

  // Wrap in { data } to match the axios-compatible shape used by page components
  return { data };
}

export const booksAPI = {
  getBooks: (params) => request('GET', '/api/books', null, params),
  getBook: (id) => request('GET', `/api/books/${id}`),
  createBook: (bookData) => request('POST', '/api/books', bookData),
  updateBook: (id, bookData) => request('PUT', `/api/books/${id}`, bookData),
  deleteBook: (id) => request('DELETE', `/api/books/${id}`),
  getCategories: () => request('GET', '/api/books/categories'),
};

export const transactionsAPI = {
  getTransactions: (params) => request('GET', '/api/transactions', null, params),
  getTransaction: (id) => request('GET', `/api/transactions/${id}`),
  issueBook: (data) => request('POST', '/api/transactions/issue', data),
  returnBook: (data) => request('POST', '/api/transactions/return', data),
  getOverdueBooks: () => request('GET', '/api/transactions/overdue'),
};

export const authAPI = {
  getUsers: () => request('GET', '/api/users'),
  deleteUser: (id) => request('DELETE', `/api/users/${id}`),
  register: (data) => request('POST', '/api/users', data),
  updateUser: (id, data) => request('PUT', `/api/users/${id}`, data),
};
