// backend/routes/subjects.js
const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// Get all subjects
router.get('/', async (req, res) => {
    try {
        const [subjects] = await pool.execute(
            'SELECT * FROM subjects ORDER BY name'
        );
        res.json(subjects);
    } catch (error) {
        console.error('Get subjects error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get subjects by category
router.get('/category/:category', async (req, res) => {
    try {
        const [subjects] = await pool.execute(
            'SELECT * FROM subjects WHERE category = ? ORDER BY name',
            [req.params.category]
        );
        res.json(subjects);
    } catch (error) {
        console.error('Get subjects by category error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get subject by ID
router.get('/:id', async (req, res) => {
    try {
        const [subjects] = await pool.execute(
            'SELECT * FROM subjects WHERE id = ?',
            [req.params.id]
        );

        if (subjects.length === 0) {
            return res.status(404).json({ message: 'Subject not found' });
        }

        res.json(subjects[0]);
    } catch (error) {
        console.error('Get subject error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;