// backend/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const db = require('../config/database');

const authController = {
    // Register new user
    register: async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { username, email, password, full_name, college, course, year } = req.body;

            // Check if user exists
            const [existing] = await db.execute(
                'SELECT id FROM users WHERE email = ? OR username = ?',
                [email, username]
            );

            if (existing.length > 0) {
                return res.status(400).json({ message: 'User already exists' });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Insert user
            const [result] = await db.execute(
                `INSERT INTO users (username, email, password_hash, full_name, college, course, year) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [username, email, hashedPassword, full_name, college, course, year]
            );

            // Generate token
            const token = jwt.sign(
                { id: result.insertId, email },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '7d' }
            );

            res.status(201).json({
                message: 'User created successfully',
                token,
                user: {
                    id: result.insertId,
                    username,
                    email,
                    full_name
                }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Login user
    login: async (req, res) => {
        try {
            const { email, password } = req.body;

            // Get user
            const [users] = await db.execute(
                'SELECT * FROM users WHERE email = ?',
                [email]
            );

            if (users.length === 0) {
                return res.status(401).json({ message: 'Invalid credentials' });
            }

            const user = users[0];

            // Verify password
            const isValid = await bcrypt.compare(password, user.password_hash);
            if (!isValid) {
                return res.status(401).json({ message: 'Invalid credentials' });
            }

            // Generate token
            const token = jwt.sign(
                { id: user.id, email: user.email },
                process.env.JWT_SECRET || 'your-secret-key',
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
                    is_admin: user.is_admin,
                    is_verified: user.is_verified
                }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Get current user profile
    getProfile: async (req, res) => {
        try {
            const [users] = await db.execute(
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
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Update profile
    updateProfile: async (req, res) => {
        try {
            const { full_name, college, course, year, bio } = req.body;

            await db.execute(
                `UPDATE users SET full_name = ?, college = ?, course = ?, year = ?, bio = ? 
                 WHERE id = ?`,
                [full_name, college, course, year, bio, req.userId]
            );

            res.json({ message: 'Profile updated successfully' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    }
};

module.exports = authController;