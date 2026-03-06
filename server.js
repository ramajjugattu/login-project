const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(__dirname)); // Serve HTML files from the current folder

// DATABASE CONNECTION
const db = mysql.createConnection({
    // Use the Render environment variables if they exist
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'login_db',
    // SSL is required for almost all Cloud MySQL providers like Aiven
    ssl: process.env.DB_HOST ? { rejectUnauthorized: false } : null
});

db.connect(err => {
    if (err) console.log("DB Connection Error: " + err);
    else console.log("Connected to MySQL (login_db)");
});

// ROUTE: Serve Login Page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ROUTE: Serve Welcome Page
app.get('/welcome', (req, res) => {
    res.sendFile(path.join(__dirname, 'welcome.html'));
});

// REGISTER LOGIC
app.post('/register', async (req, res) => {
    const { username, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    db.query('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashedPassword], (err) => {
        if (err) return res.json({ success: false, message: "User already exists!" });
        res.json({ success: true, message: "Registration Successful! Now Login." });
    });
});

// LOGIN LOGIC
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    db.query('SELECT * FROM users WHERE username = ?', [username], async (err, results) => {
        if (results.length > 0) {
            const match = await bcrypt.compare(password, results[0].password);
            if (match) {
                res.json({ success: true }); // Frontend will redirect on success
            } else {
                res.json({ success: false, message: "Incorrect password." });
            }
        } else {
            res.json({ success: false, message: "User not found." });
        }
    });
});

app.listen(3000, () => console.log('Server running: http://localhost:3000'));