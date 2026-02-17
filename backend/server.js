// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const { testConnection } = require('./config/database');

const app = express();

// Configure Helmet with relaxed CSP for development and PWA
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
            scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://cdn.jsdelivr.net", "https://code.jquery.com", "https://cdnjs.cloudflare.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
            imgSrc: ["'self'", "data:", "https:", "http:", "blob:"],
            connectSrc: ["'self'", "http://localhost:5000", "http://127.0.0.1:5000", "ws://localhost:5000", "wss://localhost:5000"],
            frameSrc: ["'self'"],
            objectSrc: ["'none'"],
            manifestSrc: ["'self'"],
            workerSrc: ["'self'", "blob:"],
            upgradeInsecureRequests: [],
        },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Comprehensive CORS configuration
const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:5000',
    'http://127.0.0.1:5000',
    'http://localhost:8080',
    'http://127.0.0.1:8080'
];

app.use(cors({
    origin: function(origin, callback) {
        // Allow requests with no origin (like mobile apps, curl, postman)
        if (!origin) return callback(null, true);
        
        if (allowedOrigins.indexOf(origin) === -1) {
            console.log('Blocked origin:', origin);
            const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
}));

// Handle preflight requests
app.options('*', cors());

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ============================================
// PWA and Static Files Configuration
// ============================================

// Serve static files from frontend directory
app.use(express.static(path.join(__dirname, '../frontend'), {
    maxAge: '30d', // Cache static assets for 30 days
    immutable: true,
    setHeaders: (res, filePath) => {
        // Set proper MIME types for PWA files
        if (filePath.endsWith('.js')) {
            res.setHeader('Content-Type', 'application/javascript');
        }
        if (filePath.endsWith('.css')) {
            res.setHeader('Content-Type', 'text/css');
        }
        if (filePath.endsWith('.json')) {
            res.setHeader('Content-Type', 'application/json');
        }
        if (filePath.endsWith('.png') || filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') || filePath.endsWith('.gif')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
    }
}));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads'), {
    maxAge: '7d',
    setHeaders: (res) => {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    }
}));

// Serve icons with proper caching
app.use('/icons', express.static(path.join(__dirname, '../frontend/icons'), {
    maxAge: '30d',
    immutable: true
}));

// IMPORTANT: PWA specific routes with correct headers
app.get('/sw.js', (req, res) => {
    res.setHeader('Content-Type', 'application/javascript');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(__dirname, '../frontend/sw.js'));
});

app.get('/manifest.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(__dirname, '../frontend/manifest.json'));
});

// Serve offline page for PWA
app.get('/offline.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/offline.html'));
});

// ============================================
// Request logging middleware
// ============================================
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// ============================================
// API Routes
// ============================================
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/notes', require('./routes/notes'));
app.use('/api/subjects', require('./routes/subjects'));
app.use('/api/admin', require('./routes/admin'));

// Test route
app.get('/api/test', (req, res) => {
    res.json({ 
        success: true,
        message: 'Server is running!',
        timestamp: new Date().toISOString(),
        cors: 'enabled',
        pwa: 'supported'
    });
});

// ============================================
// Check if PWA files exist
// ============================================
const swPath = path.join(__dirname, '../frontend/sw.js');
const manifestPath = path.join(__dirname, '../frontend/manifest.json');
const iconsPath = path.join(__dirname, '../frontend/icons');

if (!fs.existsSync(swPath)) {
    console.warn('⚠️ Warning: Service worker file not found at:', swPath);
}
if (!fs.existsSync(manifestPath)) {
    console.warn('⚠️ Warning: Manifest file not found at:', manifestPath);
}
if (!fs.existsSync(iconsPath)) {
    console.warn('⚠️ Warning: Icons directory not found at:', iconsPath);
}

// ============================================
// Serve frontend for all non-API routes (SPA support)
// ============================================
app.get('*', (req, res, next) => {
    // Skip API routes
    if (req.url.startsWith('/api/')) {
        return next();
    }
    
    // Skip static files that were already handled
    if (req.url.startsWith('/uploads/') || 
        req.url.startsWith('/icons/') || 
        req.url === '/sw.js' || 
        req.url === '/manifest.json' ||
        req.url === '/offline.html') {
        return next();
    }
    
    // For all other routes, serve index.html (SPA support)
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ============================================
// Error handling middleware
// ============================================
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    
    // Handle CORS errors specifically
    if (err.message.includes('CORS')) {
        return res.status(403).json({ 
            success: false,
            message: 'CORS error: Origin not allowed',
            error: err.message 
        });
    }
    
    // Handle file not found errors
    if (err.code === 'ENOENT') {
        return res.status(404).json({ 
            success: false,
            message: 'File not found'
        });
    }
    
    res.status(500).json({ 
        success: false,
        message: 'Something went wrong!', 
        error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
});

// ============================================
// Start server
// ============================================
const PORT = process.env.PORT || 5000;

// Test database connection before starting server
testConnection().then((connected) => {
    if (connected) {
        app.listen(PORT, () => {
            console.log('='.repeat(60));
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📝 API URL: http://localhost:${PORT}/api`);
            console.log(`🖥️  Frontend: http://localhost:${PORT}`);
            console.log(`📱 PWA: Supported and enabled`);
            console.log(`✅ CORS enabled for:`);
            allowedOrigins.forEach(origin => console.log(`   - ${origin}`));
            console.log('='.repeat(60));
        });
    } else {
        console.error('❌ Failed to connect to database. Server not started.');
        process.exit(1);
    }
});