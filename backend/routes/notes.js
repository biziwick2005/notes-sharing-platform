// backend/routes/notes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { pool } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// Ensure upload directories exist
const uploadDir = 'uploads/notes';
const thumbDir = 'uploads/thumbnails';

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}
if (!fs.existsSync(thumbDir)) {
    fs.mkdirSync(thumbDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, uniqueSuffix + ext);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'image/jpeg',
        'image/jpg',
        'image/png'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only PDF, DOC, DOCX, PPT, PPTX, JPG, JPEG, and PNG files are allowed.'), false);
    }
};

const upload = multer({
    storage: storage,
    limits: { 
        fileSize: 50 * 1024 * 1024 // 50MB limit
    },
    fileFilter: fileFilter
});

// Get all notes with filters
router.get('/', async (req, res) => {
    try {
        const { 
            subject_id, 
            college, 
            search, 
            sort = 'recent', 
            page = 1, 
            limit = 9,
            user_id 
        } = req.query;

        // Parse pagination parameters
        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 9;
        const offset = (pageNum - 1) * limitNum;

        // Build the WHERE clause
        let whereConditions = ['n.is_published = 1'];
        let queryParams = [];
        let countParams = [];

        if (user_id) {
            whereConditions.push('n.user_id = ?');
            queryParams.push(user_id);
            countParams.push(user_id);
        }

        if (subject_id) {
            whereConditions.push('n.subject_id = ?');
            queryParams.push(subject_id);
            countParams.push(subject_id);
        }

        if (college) {
            whereConditions.push('u.college LIKE ?');
            queryParams.push(`%${college}%`);
            countParams.push(`%${college}%`);
        }

        if (search) {
            whereConditions.push('(n.title LIKE ? OR n.description LIKE ? OR n.chapter LIKE ? OR n.tags LIKE ?)');
            const searchTerm = `%${search}%`;
            queryParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
            countParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }

        const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';

        // Get total count for pagination
        let countQuery = `
            SELECT COUNT(DISTINCT n.id) as total 
            FROM notes n
            INNER JOIN users u ON n.user_id = u.id
            ${whereClause}
        `;
        
        const [countResult] = await pool.execute(countQuery, countParams);
        const totalItems = countResult[0].total;

        // Build the main query
        let query = `
            SELECT 
                n.id, 
                n.title, 
                n.description, 
                n.file_path, 
                n.file_type, 
                n.file_size,
                n.thumbnail_path, 
                n.semester, 
                n.chapter, 
                n.tags, 
                n.download_count,
                n.view_count, 
                n.average_rating, 
                n.is_published, 
                n.is_verified,
                n.created_at, 
                n.updated_at,
                n.user_id,
                u.username, 
                u.full_name, 
                u.college, 
                u.profile_pic,
                n.subject_id,
                s.name as subject_name, 
                s.category as subject_category
            FROM notes n
            INNER JOIN users u ON n.user_id = u.id
            INNER JOIN subjects s ON n.subject_id = s.id
            ${whereClause}
        `;

        // Add sorting
        switch (sort) {
            case 'recent':
                query += ' ORDER BY n.created_at DESC';
                break;
            case 'popular':
                query += ' ORDER BY n.download_count DESC, n.created_at DESC';
                break;
            case 'rated':
                query += ' ORDER BY n.average_rating DESC, n.download_count DESC';
                break;
            default:
                query += ' ORDER BY n.created_at DESC';
        }

        // Add pagination
        query += ` LIMIT ${limitNum} OFFSET ${offset}`;
        
        // Execute main query
        const [notes] = await pool.execute(query, queryParams);

        // For each note, get additional stats in separate queries
        for (let note of notes) {
            // Get rating count and average
            const [ratingStats] = await pool.execute(
                'SELECT COUNT(*) as count, COALESCE(AVG(rating), 0) as avg FROM ratings WHERE note_id = ?',
                [note.id]
            );
            note.rating_count = ratingStats[0].count;
            note.avg_rating = parseFloat(ratingStats[0].avg).toFixed(1);

            // Get comment count
            const [commentStats] = await pool.execute(
                'SELECT COUNT(*) as count FROM comments WHERE note_id = ?',
                [note.id]
            );
            note.comment_count = commentStats[0].count;
        }

        res.json({
            success: true,
            notes,
            pagination: {
                currentPage: pageNum,
                totalPages: Math.ceil(totalItems / limitNum),
                totalItems: totalItems,
                itemsPerPage: limitNum
            }
        });
    } catch (error) {
        console.error('Get notes error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch notes',
            error: error.message 
        });
    }
});

// Upload note
router.post('/', verifyToken, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                success: false, 
                message: 'No file uploaded' 
            });
        }

        const { title, description, subject_id, semester, chapter, tags } = req.body;

        // Validate required fields
        if (!title || !subject_id) {
            // Delete uploaded file if validation fails
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ 
                success: false, 
                message: 'Title and subject are required' 
            });
        }

        // Process tags
        let tagsArray = [];
        if (tags) {
            tagsArray = tags.split(',').map(tag => tag.trim()).filter(tag => tag);
        }

        // Save note to database
        const [result] = await pool.execute(
            `INSERT INTO notes 
             (title, description, subject_id, user_id, file_path, file_type, file_size, semester, chapter, tags, created_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
            [
                title,
                description || null,
                subject_id,
                req.userId,
                `/uploads/notes/${req.file.filename}`,
                path.extname(req.file.originalname).substring(1).toLowerCase(),
                req.file.size,
                semester || null,
                chapter || null,
                tagsArray.length > 0 ? JSON.stringify(tagsArray) : null
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Note uploaded successfully',
            noteId: result.insertId
        });
    } catch (error) {
        // Delete uploaded file if database insertion fails
        if (req.file) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (unlinkError) {
                console.error('Failed to delete file:', unlinkError);
            }
        }
        
        console.error('Upload error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to upload note',
            error: error.message 
        });
    }
});

// Get single note by ID
router.get('/:id', async (req, res) => {
    try {
        const noteId = req.params.id;

        // Increment view count
        await pool.execute(
            'UPDATE notes SET view_count = view_count + 1 WHERE id = ?',
            [noteId]
        );

        // Get note details
        const [notes] = await pool.execute(
            `SELECT 
                n.*, 
                u.id as user_id,
                u.username, 
                u.full_name, 
                u.college, 
                u.profile_pic,
                u.is_verified as user_verified,
                s.id as subject_id,
                s.name as subject_name,
                s.category as subject_category
             FROM notes n
             INNER JOIN users u ON n.user_id = u.id
             INNER JOIN subjects s ON n.subject_id = s.id
             WHERE n.id = ?`,
            [noteId]
        );

        if (notes.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Note not found' 
            });
        }

        const note = notes[0];

        // Get rating stats
        const [ratingStats] = await pool.execute(
            'SELECT COUNT(*) as count, COALESCE(AVG(rating), 0) as avg FROM ratings WHERE note_id = ?',
            [noteId]
        );
        note.rating_count = ratingStats[0].count;
        note.avg_rating = parseFloat(ratingStats[0].avg).toFixed(1);

        // Get comments for this note
        const [comments] = await pool.execute(
            `SELECT 
                c.*, 
                u.username, 
                u.full_name, 
                u.profile_pic,
                u.is_verified as user_verified
             FROM comments c
             INNER JOIN users u ON c.user_id = u.id
             WHERE c.note_id = ?
             ORDER BY c.created_at DESC`,
            [noteId]
        );

        // Get user's rating if logged in
        let userRating = null;
        let isBookmarked = false;
        
        const token = req.headers['authorization']?.split(' ')[1];
        if (token) {
            try {
                const jwt = require('jsonwebtoken');
                const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');
                
                // Check user rating
                const [userRatingResult] = await pool.execute(
                    'SELECT rating FROM ratings WHERE note_id = ? AND user_id = ?',
                    [noteId, decoded.id]
                );
                if (userRatingResult.length > 0) {
                    userRating = userRatingResult[0].rating;
                }
                
                // Check if bookmarked
                const [bookmarkResult] = await pool.execute(
                    'SELECT id FROM bookmarks WHERE note_id = ? AND user_id = ?',
                    [noteId, decoded.id]
                );
                isBookmarked = bookmarkResult.length > 0;
            } catch (error) {
                // Ignore token verification errors
                console.log('Token verification error:', error.message);
            }
        }

        res.json({
            success: true,
            note: {
                ...note,
                comments,
                userRating,
                isBookmarked
            }
        });
    } catch (error) {
        console.error('Get note error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch note',
            error: error.message 
        });
    }
});

// FIXED: Download note - Changed from POST to GET for browser compatibility
router.get('/:id/download', async (req, res) => {
    try {
        const noteId = req.params.id;

        // Get file path
        const [notes] = await pool.execute(
            'SELECT file_path, title FROM notes WHERE id = ?',
            [noteId]
        );

        if (notes.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Note not found' 
            });
        }

        const note = notes[0];
        const filePath = path.join(__dirname, '../..', note.file_path);

        // Check if file exists
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ 
                success: false, 
                message: 'File not found' 
            });
        }

        // Increment download count
        await pool.execute(
            'UPDATE notes SET download_count = download_count + 1 WHERE id = ?',
            [noteId]
        );

        // Set appropriate headers for download
        const fileName = note.title.replace(/[^a-z0-9]/gi, '_') + path.extname(note.file_path);
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.setHeader('Content-Type', 'application/octet-stream');
        
        // Send file
        res.sendFile(filePath);
    } catch (error) {
        console.error('Download error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to download note',
            error: error.message 
        });
    }
});

// Rate note
router.post('/:id/rate', verifyToken, async (req, res) => {
    try {
        const { rating, review } = req.body;
        const noteId = req.params.id;

        // Validate rating
        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ 
                success: false, 
                message: 'Rating must be between 1 and 5' 
            });
        }

        // Check if note exists
        const [noteExists] = await pool.execute(
            'SELECT id FROM notes WHERE id = ?',
            [noteId]
        );

        if (noteExists.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Note not found' 
            });
        }

        // Insert or update rating
        await pool.execute(
            `INSERT INTO ratings (note_id, user_id, rating, review, created_at) 
             VALUES (?, ?, ?, ?, NOW())
             ON DUPLICATE KEY UPDATE 
             rating = VALUES(rating), 
             review = VALUES(review),
             created_at = NOW()`,
            [noteId, req.userId, rating, review || null]
        );

        // Calculate new average rating
        const [avgResult] = await pool.execute(
            'SELECT AVG(rating) as avg_rating FROM ratings WHERE note_id = ?',
            [noteId]
        );

        // Update note with new average rating
        await pool.execute(
            'UPDATE notes SET average_rating = ? WHERE id = ?',
            [avgResult[0].avg_rating, noteId]
        );

        res.json({
            success: true,
            message: 'Rating submitted successfully',
            averageRating: avgResult[0].avg_rating
        });
    } catch (error) {
        console.error('Rating error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to submit rating',
            error: error.message 
        });
    }
});

// Bookmark note
router.post('/:id/bookmark', verifyToken, async (req, res) => {
    try {
        const noteId = req.params.id;

        // Check if note exists
        const [noteExists] = await pool.execute(
            'SELECT id FROM notes WHERE id = ?',
            [noteId]
        );

        if (noteExists.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Note not found' 
            });
        }

        // Check if already bookmarked
        const [existing] = await pool.execute(
            'SELECT id FROM bookmarks WHERE user_id = ? AND note_id = ?',
            [req.userId, noteId]
        );

        if (existing.length > 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'Note already bookmarked' 
            });
        }

        // Add bookmark
        await pool.execute(
            'INSERT INTO bookmarks (user_id, note_id, created_at) VALUES (?, ?, NOW())',
            [req.userId, noteId]
        );

        res.json({
            success: true,
            message: 'Note bookmarked successfully'
        });
    } catch (error) {
        console.error('Bookmark error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to bookmark note',
            error: error.message 
        });
    }
});

// Remove bookmark
router.delete('/:id/bookmark', verifyToken, async (req, res) => {
    try {
        const noteId = req.params.id;

        const [result] = await pool.execute(
            'DELETE FROM bookmarks WHERE user_id = ? AND note_id = ?',
            [req.userId, noteId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Bookmark not found' 
            });
        }

        res.json({
            success: true,
            message: 'Bookmark removed successfully'
        });
    } catch (error) {
        console.error('Remove bookmark error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to remove bookmark',
            error: error.message 
        });
    }
});

// Get user's bookmarks
router.get('/bookmarks/all', verifyToken, async (req, res) => {
    try {
        const [bookmarks] = await pool.execute(
            `SELECT 
                n.id, n.title, n.description, n.file_path, n.download_count, n.view_count,
                n.created_at,
                u.username, u.full_name,
                s.name as subject_name,
                COALESCE((SELECT AVG(rating) FROM ratings WHERE note_id = n.id), 0) as avg_rating
             FROM bookmarks b
             INNER JOIN notes n ON b.note_id = n.id
             INNER JOIN users u ON n.user_id = u.id
             INNER JOIN subjects s ON n.subject_id = s.id
             WHERE b.user_id = ?
             ORDER BY b.created_at DESC`,
            [req.userId]
        );

        res.json({
            success: true,
            bookmarks
        });
    } catch (error) {
        console.error('Get bookmarks error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch bookmarks',
            error: error.message 
        });
    }
});

// Add comment
router.post('/:id/comments', verifyToken, async (req, res) => {
    try {
        const { comment } = req.body;
        const noteId = req.params.id;

        if (!comment || comment.trim().length === 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'Comment cannot be empty' 
            });
        }

        if (comment.length > 1000) {
            return res.status(400).json({ 
                success: false, 
                message: 'Comment cannot exceed 1000 characters' 
            });
        }

        // Check if note exists
        const [noteExists] = await pool.execute(
            'SELECT id FROM notes WHERE id = ?',
            [noteId]
        );

        if (noteExists.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Note not found' 
            });
        }

        // Add comment
        const [result] = await pool.execute(
            'INSERT INTO comments (note_id, user_id, comment, created_at) VALUES (?, ?, ?, NOW())',
            [noteId, req.userId, comment.trim()]
        );

        // Get the created comment with user info
        const [newComment] = await pool.execute(
            `SELECT 
                c.*, 
                u.username, 
                u.full_name, 
                u.profile_pic,
                u.is_verified as user_verified
             FROM comments c
             INNER JOIN users u ON c.user_id = u.id
             WHERE c.id = ?`,
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Comment added successfully',
            comment: newComment[0]
        });
    } catch (error) {
        console.error('Add comment error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to add comment',
            error: error.message 
        });
    }
});

// Report note
router.post('/:id/report', verifyToken, async (req, res) => {
    try {
        const { reason, description } = req.body;
        const noteId = req.params.id;

        if (!reason) {
            return res.status(400).json({ 
                success: false, 
                message: 'Please provide a reason for reporting' 
            });
        }

        // Check if note exists
        const [noteExists] = await pool.execute(
            'SELECT id FROM notes WHERE id = ?',
            [noteId]
        );

        if (noteExists.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Note not found' 
            });
        }

        // Check if user already reported this note
        const [existingReport] = await pool.execute(
            'SELECT id FROM reports WHERE note_id = ? AND user_id = ? AND status = "pending"',
            [noteId, req.userId]
        );

        if (existingReport.length > 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'You have already reported this note' 
            });
        }

        // Add report
        await pool.execute(
            'INSERT INTO reports (note_id, user_id, reason, description, status, created_at) VALUES (?, ?, ?, ?, "pending", NOW())',
            [noteId, req.userId, reason, description || null]
        );

        res.json({
            success: true,
            message: 'Note reported successfully. Thank you for helping keep our community safe.'
        });
    } catch (error) {
        console.error('Report error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to report note',
            error: error.message 
        });
    }
});

// Get related notes
router.get('/:id/related', async (req, res) => {
    try {
        const noteId = req.params.id;

        // Get current note's subject
        const [currentNote] = await pool.execute(
            'SELECT subject_id FROM notes WHERE id = ?',
            [noteId]
        );

        if (currentNote.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Note not found' 
            });
        }

        const { subject_id } = currentNote[0];
        
        // Find related notes (same subject)
        const [relatedNotes] = await pool.execute(
            `SELECT 
                n.id, n.title, n.description, n.download_count, n.view_count,
                u.username, u.full_name,
                s.name as subject_name,
                COALESCE((SELECT AVG(rating) FROM ratings WHERE note_id = n.id), 0) as avg_rating
             FROM notes n
             INNER JOIN users u ON n.user_id = u.id
             INNER JOIN subjects s ON n.subject_id = s.id
             WHERE n.subject_id = ?
             AND n.id != ?
             AND n.is_published = 1
             ORDER BY n.download_count DESC, n.created_at DESC
             LIMIT 4`,
            [subject_id, noteId]
        );

        res.json({
            success: true,
            relatedNotes
        });
    } catch (error) {
        console.error('Get related notes error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch related notes',
            error: error.message 
        });
    }
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: 'File too large. Maximum size is 50MB.'
            });
        }
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
    next(error);
});

module.exports = router;