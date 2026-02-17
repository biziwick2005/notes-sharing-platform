// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

const verifyToken = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    
    if (!token) {
        return res.status(403).json({ message: 'No token provided' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, decoded) => {
        if (err) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        req.userId = decoded.id;
        req.userEmail = decoded.email;
        next();
    });
};

const isAdmin = async (req, res, next) => {
    try {
        const [rows] = await pool.execute(
            'SELECT is_admin FROM users WHERE id = ?',
            [req.userId]
        );
        
        if (rows.length === 0 || !rows[0].is_admin) {
            return res.status(403).json({ message: 'Admin access required' });
        }
        next();
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    verifyToken,
    isAdmin
};