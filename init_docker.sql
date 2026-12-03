-- Library Management System — Docker init script
-- Runs automatically on first container start (database already created by POSTGRES_DB env var)

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'librarian', 'student')),
    full_name VARCHAR(100) NOT NULL,
    student_id VARCHAR(20) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Books table
CREATE TABLE IF NOT EXISTS books (
    id SERIAL PRIMARY KEY,
    isbn VARCHAR(20) UNIQUE,
    title VARCHAR(200) NOT NULL,
    author VARCHAR(100) NOT NULL,
    publisher VARCHAR(100),
    publication_year INTEGER,
    category VARCHAR(50),
    total_copies INTEGER NOT NULL DEFAULT 1,
    available_copies INTEGER NOT NULL DEFAULT 1,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    book_id INTEGER REFERENCES books(id) ON DELETE CASCADE,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    return_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'returned', 'overdue')),
    fine_amount DECIMAL(10,2) DEFAULT 0.00,
    issued_by INTEGER REFERENCES users(id),
    returned_to INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);
CREATE INDEX IF NOT EXISTS idx_books_author ON books(author);
CREATE INDEX IF NOT EXISTS idx_books_isbn ON books(isbn);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_book_id ON transactions(book_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_due_date ON transactions(due_date);

-- updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_books_updated_at ON books;
CREATE TRIGGER update_books_updated_at
    BEFORE UPDATE ON books FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_transactions_updated_at ON transactions;
CREATE TRIGGER update_transactions_updated_at
    BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Seed users (passwords: admin123 / librarian123 / student123)
INSERT INTO users (username, email, password_hash, role, full_name) VALUES
('admin',      'admin@library.com',     '$2b$10$QrYKB/IHe9S6OyIhFysGiO5QtDozAiq7IS.46jMK4SGOtJM7gMrGC', 'admin',     'System Administrator'),
('librarian1', 'librarian@library.com', '$2b$10$RBCBKdeQc5WSkZSoGODq/.8n8XYgeUMV1XzcDvmVIJq8sLd6H4L/O', 'librarian', 'John Librarian'),
('student1',   'student@library.com',   '$2b$10$1uXpgop0E0uqouahPRNTqulk9pkNA82jdVzslW6LecH6Pwj2LsoY.', 'student',   'Jane Student', 'STU001')
ON CONFLICT (username) DO NOTHING;

-- Seed books
INSERT INTO books (isbn, title, author, publisher, publication_year, category, total_copies, available_copies, description) VALUES
('978-0-123456-78-9', 'Introduction to Computer Science', 'John Smith',    'Tech Publishers',       2023, 'Computer Science', 5, 5, 'A comprehensive guide to computer science fundamentals'),
('978-0-987654-32-1', 'Advanced Mathematics',             'Mary Johnson',  'Academic Press',         2022, 'Mathematics',      3, 3, 'Advanced mathematical concepts and applications'),
('978-0-456789-01-2', 'World History',                    'Robert Brown',  'History Books Inc',      2021, 'History',          4, 4, 'A detailed exploration of world history'),
('978-0-234567-89-0', 'Physics Principles',               'Sarah Wilson',  'Science Publications',   2023, 'Physics',          6, 6, 'Fundamental principles of physics'),
('978-0-345678-90-1', 'English Literature',               'David Miller',  'Literary Press',         2020, 'Literature',       2, 2, 'Classic and modern English literature')
ON CONFLICT (isbn) DO NOTHING;
