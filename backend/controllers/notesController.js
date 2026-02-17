// backend/controllers/notesController.js
const db = require('../config/database');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const notesController = {
    // Upload note
    uploadNote: async (req, res) => {
        try {
            const { title, description, subject_id, semester, chapter, tags } = req.body;
            const file = req.file;

            if (!file) {
                return res.status(400).json({ message: 'No file uploaded' });
            }

            // Generate thumbnail for PDF/images
            let thumbnailPath = null;
            if (file.mimetype === 'application/pdf') {
                // For PDF, we'll use a default thumbnail
                thumbnailPath = '/uploads/thumbnails/pdf-default.png';
            } else if (file.mimetype.startsWith('image/')) {
                // Generate thumbnail for images
                const thumbnailName = `thumb_${Date.now()}.png`;
                const thumbnailFullPath = path.join(__dirname, '../../uploads/thumbnails', thumbnailName);
                
                await sharp(file.path)
                    .resize(300, 200)
                    .toFile(thumbnailFullPath);
                
                thumbnailPath = `/uploads/thumbnails/${thumbnailName}`;
            }

            // Save note to database
            const [result] = await db.execute(
                `INSERT INTO notes (title, description, subject_id, user_id, file_path, file_type, 
                                   file_size, thumbnail_path, semester, chapter, tags) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    title, 
                    description, 
                    subject_id, 
                    req.userId, 
                    `/uploads/notes/${file.filename}`,
                    path.extname(file.originalname).substring(1),
                    file.size,
                    thumbnailPath,
                    semester,
                    chapter,
                    JSON.stringify(tags ? tags.split(',') : [])
                ]
            );

            res.status(201).json({
                message: 'Note uploaded successfully',
                noteId: result.insertId
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Get all notes with filters
    getNotes: async (req, res) => {
        try {
            const { 
                subject_id, 
                college, 
                search, 
                sort = 'recent',
                page = 1,
                limit = 10 
            } = req.query;

            let query = `
                SELECT n.*, u.username, u.full_name, u.college, 
                       s.name as subject_name,
                       (SELECT COUNT(*) FROM ratings WHERE note_id = n.id) as rating_count
                FROM notes n
                JOIN users u ON n.user_id = u.id
                JOIN subjects s ON n.subject_id = s.id
                WHERE n.is_published = 1
            `;

            const params = [];

            if (subject_id) {
                query += ' AND n.subject_id = ?';
                params.push(subject_id);
            }

            if (college) {
                query += ' AND u.college LIKE ?';
                params.push(`%${college}%`);
            }

            if (search) {
                query += ' AND (n.title LIKE ? OR n.description LIKE ? OR n.chapter LIKE ?)';
                const searchTerm = `%${search}%`;
                params.push(searchTerm, searchTerm, searchTerm);
            }

            // Sorting
            switch (sort) {
                case 'recent':
                    query += ' ORDER BY n.created_at DESC';
                    break;
                case 'popular':
                    query += ' ORDER BY n.download_count DESC';
                    break;
                case 'rated':
                    query += ' ORDER BY n.average_rating DESC';
                    break;
                default:
                    query += ' ORDER BY n.created_at DESC';
            }

            // Pagination
            const offset = (page - 1) * limit;
            query += ' LIMIT ? OFFSET ?';
            params.push(parseInt(limit), parseInt(offset));

            const [notes] = await db.execute(query, params);

            // Get total count
            const [countResult] = await db.execute(
                'SELECT COUNT(*) as total FROM notes WHERE is_published = 1'
            );

            res.json({
                notes,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(countResult[0].total / limit),
                    totalItems: countResult[0].total
                }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Get single note
    getNoteById: async (req, res) => {
        try {
            const noteId = req.params.id;

            // Increment view count
            await db.execute(
                'UPDATE notes SET view_count = view_count + 1 WHERE id = ?',
                [noteId]
            );

            const [notes] = await db.execute(
                `SELECT n.*, u.username, u.full_name, u.college, u.profile_pic,
                        s.name as subject_name,
                        (SELECT AVG(rating) FROM ratings WHERE note_id = n.id) as avg_rating,
                        (SELECT COUNT(*) FROM ratings WHERE note_id = n.id) as rating_count
                 FROM notes n
                 JOIN users u ON n.user_id = u.id
                 JOIN subjects s ON n.subject_id = s.id
                 WHERE n.id = ?`,
                [noteId]
            );

            if (notes.length === 0) {
                return res.status(404).json({ message: 'Note not found' });
            }

            // Get comments
            const [comments] = await db.execute(
                `SELECT c.*, u.username, u.full_name, u.profile_pic
                 FROM comments c
                 JOIN users u ON c.user_id = u.id
                 WHERE c.note_id = ?
                 ORDER BY c.created_at DESC`,
                [noteId]
            );

            res.json({
                ...notes[0],
                comments
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Download note
    downloadNote: async (req, res) => {
        try {
            const noteId = req.params.id;

            // Get file path
            const [notes] = await db.execute(
                'SELECT file_path FROM notes WHERE id = ?',
                [noteId]
            );

            if (notes.length === 0) {
                return res.status(404).json({ message: 'Note not found' });
            }

            // Increment download count
            await db.execute(
                'UPDATE notes SET download_count = download_count + 1 WHERE id = ?',
                [noteId]
            );

            const filePath = path.join(__dirname, '../..', notes[0].file_path);
            res.download(filePath);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Rate note
    rateNote: async (req, res) => {
        try {
            const { rating, review } = req.body;
            const noteId = req.params.id;

            // Insert or update rating
            await db.execute(
                `INSERT INTO ratings (note_id, user_id, rating, review) 
                 VALUES (?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE rating = ?, review = ?`,
                [noteId, req.userId, rating, review, rating, review]
            );

            // Update average rating
            const [avgResult] = await db.execute(
                'SELECT AVG(rating) as avg_rating FROM ratings WHERE note_id = ?',
                [noteId]
            );

            await db.execute(
                'UPDATE notes SET average_rating = ? WHERE id = ?',
                [avgResult[0].avg_rating, noteId]
            );

            res.json({ message: 'Rating submitted successfully' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Bookmark note
    bookmarkNote: async (req, res) => {
        try {
            const noteId = req.params.id;

            await db.execute(
                'INSERT INTO bookmarks (user_id, note_id) VALUES (?, ?)',
                [req.userId, noteId]
            );

            res.json({ message: 'Note bookmarked successfully' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Remove bookmark
    removeBookmark: async (req, res) => {
        try {
            const noteId = req.params.id;

            await db.execute(
                'DELETE FROM bookmarks WHERE user_id = ? AND note_id = ?',
                [req.userId, noteId]
            );

            res.json({ message: 'Bookmark removed successfully' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Get user's bookmarks
    getBookmarks: async (req, res) => {
        try {
            const [bookmarks] = await db.execute(
                `SELECT n.*, u.username, u.full_name, s.name as subject_name
                 FROM bookmarks b
                 JOIN notes n ON b.note_id = n.id
                 JOIN users u ON n.user_id = u.id
                 JOIN subjects s ON n.subject_id = s.id
                 WHERE b.user_id = ?
                 ORDER BY b.created_at DESC`,
                [req.userId]
            );

            res.json(bookmarks);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Add comment
    addComment: async (req, res) => {
        try {
            const { comment } = req.body;
            const noteId = req.params.id;

            const [result] = await db.execute(
                'INSERT INTO comments (note_id, user_id, comment) VALUES (?, ?, ?)',
                [noteId, req.userId, comment]
            );

            // Get the created comment with user info
            const [newComment] = await db.execute(
                `SELECT c.*, u.username, u.full_name, u.profile_pic
                 FROM comments c
                 JOIN users u ON c.user_id = u.id
                 WHERE c.id = ?`,
                [result.insertId]
            );

            res.status(201).json(newComment[0]);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    },

    // Report note
    reportNote: async (req, res) => {
        try {
            const { reason, description } = req.body;
            const noteId = req.params.id;

            await db.execute(
                'INSERT INTO reports (note_id, user_id, reason, description) VALUES (?, ?, ?, ?)',
                [noteId, req.userId, reason, description]
            );

            res.json({ message: 'Note reported successfully' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    }
};

module.exports = notesController;