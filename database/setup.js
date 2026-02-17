// database/setup.js
const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Create connection
const connection = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
});

// Read schema file
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

// Execute schema
connection.query(schema, (err, results) => {
    if (err) {
        console.error('Error setting up database:', err);
        process.exit(1);
    }
    
    console.log('Database setup completed successfully!');
    
    // Create upload directories
    const uploadDirs = [
        'uploads/notes',
        'uploads/thumbnails',
        'uploads/temp'
    ];
    
    uploadDirs.forEach(dir => {
        const fullPath = path.join(__dirname, '..', dir);
        if (!fs.existsSync(fullPath)) {
            fs.mkdirSync(fullPath, { recursive: true });
            console.log(`Created directory: ${dir}`);
        }
    });
    
    connection.end();
});