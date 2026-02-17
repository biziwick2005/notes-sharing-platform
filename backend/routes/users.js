// backend/routes/users.js
const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// Get user by ID
router.get('/:id', async (req, res) => {
    try {
        const [users] = await pool.execute(
            `SELECT id, username, full_name, college, course, year, bio, profile_pic, 
                    is_verified, created_at 
             FROM users WHERE id = ?`,
            [req.params.id]
        );

        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Get user's notes count
        const [notesCount] = await pool.execute(
            'SELECT COUNT(*) as count FROM notes WHERE user_id = ?',
            [req.params.id]
        );

        const userData = users[0];
        userData.notes_count = notesCount[0].count;

        res.json(userData);
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get user's notes
router.get('/:id/notes', async (req, res) => {
    try {
        const [notes] = await pool.execute(
            `SELECT n.*, s.name as subject_name,
                    (SELECT AVG(rating) FROM ratings WHERE note_id = n.id) as avg_rating
             FROM notes n
             JOIN subjects s ON n.subject_id = s.id
             WHERE n.user_id = ? AND n.is_published = 1
             ORDER BY n.created_at DESC`,
            [req.params.id]
        );

        res.json(notes);
    } catch (error) {
        console.error('Get user notes error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;