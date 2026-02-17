// backend/routes/admin.js
const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { verifyToken, isAdmin } = require('../middleware/auth');

// Get all users (admin only)
router.get('/users', verifyToken, isAdmin, async (req, res) => {
    try {
        const [users] = await pool.execute(
            `SELECT id, username, email, full_name, college, course, year, 
                    is_verified, is_admin, created_at 
             FROM users ORDER BY created_at DESC`
        );
        res.json(users);
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get pending reports
router.get('/reports', verifyToken, isAdmin, async (req, res) => {
    try {
        const [reports] = await pool.execute(
            `SELECT r.*, n.title as note_title, u.username as reported_by,
                    nu.username as note_owner
             FROM reports r
             JOIN notes n ON r.note_id = n.id
             JOIN users u ON r.user_id = u.id
             JOIN users nu ON n.user_id = nu.id
             WHERE r.status = 'pending'
             ORDER BY r.created_at DESC`
        );
        res.json(reports);
    } catch (error) {
        console.error('Get reports error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update report status
router.put('/reports/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const { status } = req.body;
        await pool.execute(
            'UPDATE reports SET status = ? WHERE id = ?',
            [status, req.params.id]
        );
        res.json({ message: 'Report updated successfully' });
    } catch (error) {
        console.error('Update report error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Verify note
router.put('/notes/:id/verify', verifyToken, isAdmin, async (req, res) => {
    try {
        await pool.execute(
            'UPDATE notes SET is_verified = ? WHERE id = ?',
            [true, req.params.id]
        );
        res.json({ message: 'Note verified successfully' });
    } catch (error) {
        console.error('Verify note error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Delete note
router.delete('/notes/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        await pool.execute(
            'DELETE FROM notes WHERE id = ?',
            [req.params.id]
        );
        res.json({ message: 'Note deleted successfully' });
    } catch (error) {
        console.error('Delete note error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get dashboard stats
router.get('/stats', verifyToken, isAdmin, async (req, res) => {
    try {
        const [users] = await pool.execute('SELECT COUNT(*) as count FROM users');
        const [notes] = await pool.execute('SELECT COUNT(*) as count FROM notes');
        const [downloads] = await pool.execute('SELECT SUM(download_count) as total FROM notes');
        const [reports] = await pool.execute('SELECT COUNT(*) as count FROM reports WHERE status = "pending"');

        res.json({
            total_users: users[0].count,
            total_notes: notes[0].count,
            total_downloads: downloads[0].total || 0,
            pending_reports: reports[0].count
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;