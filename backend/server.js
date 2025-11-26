const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// Database connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'student_db'
});

// Connect to database
db.connect((err) => {
    if (err) {
        console.error('❌ Database connection failed:', err.message);
        console.error('Please check your .env file and make sure MySQL is running');
        process.exit(1);
    }
    console.log('✅ Connected to MySQL database');
    
    // Create table if not exists
    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS students (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(100) NOT NULL UNIQUE,
            roll_number VARCHAR(50) NOT NULL UNIQUE,
            department VARCHAR(50) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_roll_number (roll_number),
            INDEX idx_email (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    
    db.query(createTableQuery, (err) => {
        if (err) {
            console.error('❌ Error creating table:', err.message);
        } else {
            console.log('✅ Students table ready');
        }
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// Get all students
app.get('/api/students', (req, res) => {
    const query = 'SELECT id, name, email, roll_number, department, created_at FROM students ORDER BY created_at DESC';
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                error: 'Database error',
                message: 'Failed to fetch students'
            });
        }
        res.json(results);
    });
});

// Get single student by ID
app.get('/api/students/:id', (req, res) => {
    const query = 'SELECT id, name, email, roll_number, department, created_at FROM students WHERE id = ?';
    
    db.query(query, [req.params.id], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Database error' });
        }
        
        if (results.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }
        
        res.json(results[0]);
    });
});

// Register new student
app.post('/api/students', (req, res) => {
    const { name, email, rollNumber, department } = req.body;
    
    // Validation
    if (!name || !email || !rollNumber || !department) {
        return res.status(400).json({ 
            error: 'All fields are required',
            message: 'Please provide name, email, roll number, and department'
        });
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ 
            error: 'Invalid email format',
            message: 'Please provide a valid email address'
        });
    }
    
    const query = 'INSERT INTO students (name, email, roll_number, department) VALUES (?, ?, ?, ?)';
    
    db.query(query, [name, email, rollNumber, department], (err, result) => {
        if (err) {
            console.error('Database error:', err);
            
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ 
                    error: 'Duplicate entry',
                    message: 'Email or Roll Number already exists'
                });
            }
            
            return res.status(500).json({ 
                error: 'Database error',
                message: 'Failed to register student'
            });
        }
        
        res.status(201).json({ 
            message: 'Student registered successfully',
            id: result.insertId,
            student: {
                id: result.insertId,
                name,
                email,
                roll_number: rollNumber,
                department
            }
        });
    });
});

// Delete student (optional - for testing)
app.delete('/api/students/:id', (req, res) => {
    const query = 'DELETE FROM students WHERE id = ?';
    
    db.query(query, [req.params.id], (err, result) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Database error' });
        }
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }
        
        res.json({ message: 'Student deleted successfully' });
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 API available at http://localhost:${PORT}/api`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down gracefully...');
    db.end();
    process.exit(0);
});