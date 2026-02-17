// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// Validation rules for registration
const registerValidation = [
    body('username')
        .isLength({ min: 3 })
        .withMessage('Username must be at least 3 characters long')
        .trim()
        .escape(),
    body('email')
        .isEmail()
        .withMessage('Must be a valid email address')
        .normalizeEmail(),
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
];

// Register route
router.post('/register', registerValidation, async (req, res) => {
    console.log('📝 Registration attempt:', { 
        username: req.body.username, 
        email: req.body.email,
        body: req.body 
    });
    
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            console.log('❌ Validation errors:', errors.array());
            return res.status(400).json({ 
                message: 'Validation failed', 
                errors: errors.array() 
            });
        }

        const { username, email, password, full_name, college, course, year } = req.body;

        // Check if user exists
        const [existing] = await pool.execute(
            'SELECT id FROM users WHERE email = ? OR username = ?',
            [email, username]
        );

        if (existing.length > 0) {
            console.log('❌ User already exists:', { email, username });
            return res.status(400).json({ 
                message: 'User already exists with this email or username' 
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert user
        const [result] = await pool.execute(
            `INSERT INTO users 
             (username, email, password_hash, full_name, college, course, year, created_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
            [
                username, 
                email, 
                hashedPassword, 
                full_name || null, 
                college || null, 
                course || null, 
                year || null
            ]
        );

        console.log('✅ User created successfully:', { id: result.insertId, username, email });

        // Generate token
        const token = jwt.sign(
            { 
                id: result.insertId, 
                email,
                username 
            },
            process.env.JWT_SECRET || 'your-secret-key-change-in-production',
            { expiresIn: '7d' }
        );

        // Return success response
        res.status(201).json({
            message: 'User created successfully',
            token,
            user: {
                id: result.insertId,
                username,
                email,
                full_name: full_name || null,
                college: college || null,
                course: course || null,
                year: year || null
            }
        });
    } catch (error) {
        console.error('❌ Registration error:', {
            message: error.message,
            sql: error.sql,
            sqlMessage: error.sqlMessage,
            stack: error.stack
        });
        
        res.status(500).json({ 
            message: 'Server error during registration',
            error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
        });
    }
});

// Login route
router.post('/login', [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty()
], async (req, res) => {
    console.log('📝 Login attempt:', { email: req.body.email });
    
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password } = req.body;

        // Get user
        const [users] = await pool.execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            console.log('❌ Login failed: User not found', { email });
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const user = users[0];

        // Verify password
        const isValid = await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
            console.log('❌ Login failed: Invalid password', { email });
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        console.log('✅ Login successful:', { id: user.id, email: user.email });

        // Generate token
        const token = jwt.sign(
            { 
                id: user.id, 
                email: user.email,
                username: user.username 
            },
            process.env.JWT_SECRET || 'your-secret-key-change-in-production',
            { expiresIn: '7d' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                full_name: user.full_name,
                college: user.college,
                course: user.course,
                year: user.year,
                is_admin: user.is_admin === 1,
                is_verified: user.is_verified === 1
            }
        });
    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});

// Get profile
router.get('/profile', verifyToken, async (req, res) => {
    try {
        const [users] = await pool.execute(
            `SELECT id, username, email, full_name, college, course, year, 
                    profile_pic, bio, is_verified, is_admin, created_at 
             FROM users WHERE id = ?`,
            [req.userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(users[0]);
    } catch (error) {
        console.error('❌ Profile error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update profile
router.put('/profile', verifyToken, async (req, res) => {
    try {
        const { full_name, college, course, year, bio } = req.body;

        await pool.execute(
            `UPDATE users SET full_name = ?, college = ?, course = ?, year = ?, bio = ? 
             WHERE id = ?`,
            [full_name, college, course, year, bio, req.userId]
        );

        res.json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error('❌ Update profile error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;