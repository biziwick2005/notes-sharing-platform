const mysql = require('mysql2');
require('dotenv').config();

const connection = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'notes_sharing_platform'
});

connection.connect((err) => {
    if (err) {
        console.error('Error connecting to database:', err);
        return;
    }
    console.log('Successfully connected to MySQL database!');
    
    // Test query
    connection.query('SHOW TABLES', (err, results) => {
        if (err) {
            console.error('Error executing query:', err);
        } else {
            console.log('Tables in database:');
            results.forEach(table => {
                console.log(` - ${table[Object.keys(table)[0]]}`);
            });
        }
        connection.end();
    });
});