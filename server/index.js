const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 4000;
const SECRET_KEY = 'super-secret-key-change-in-prod';

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from uploads directory
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}
app.use('/uploads', express.static(uploadsDir));

// Multer Setup for File Uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir)
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, uniqueSuffix + '-' + file.originalname)
    }
});
const upload = multer({ storage: storage });

// Database Setup
const db = new Database(path.join(__dirname, 'main_app.db'));

// Initialize Tables
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        email TEXT UNIQUE,
        password TEXT,
        role_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS roles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE,
        description TEXT
    );

    CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT,
        last_name TEXT,
        email TEXT,
        company TEXT,
        phone TEXT,
        service TEXT,
        message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS newsletter_subs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS resources (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        description TEXT,
        type TEXT,
        file_url TEXT,
        image_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        category TEXT,
        date TEXT,
        summary TEXT,
        content TEXT,
        image_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
     
    CREATE TABLE IF NOT EXISTS media (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT,
        mimetype TEXT,
        path TEXT,
        size INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`);

// Seed Roles
const insertRole = db.prepare('INSERT OR IGNORE INTO roles (name, description) VALUES (?, ?)');
insertRole.run('client', 'Standard Client');
insertRole.run('consultant', 'GDPR Consultant');
insertRole.run('admin', 'System Administrator');

// Seed Resources (if empty)
const resourceCount = db.prepare('SELECT COUNT(*) as c FROM resources').get().c;
if (resourceCount === 0) {
    const insertRes = db.prepare('INSERT INTO resources (title, description, type, file_url, image_url) VALUES (?, ?, ?, ?, ?)');
    insertRes.run('GDPR Compliance Checklist', 'Complete 50-point checklist to ensure your organization meets all GDPR requirements.', 'PDF • 12 pages', '/uploads/demo.pdf', 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80');
    insertRes.run('Data Breach Response Plan', 'Step-by-step template for managing data breaches and regulatory notifications.', 'Template • Word Doc', '/uploads/demo.docx', 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80');
    insertRes.run('DPIA Assessment Tool', 'Interactive tool to conduct comprehensive Data Protection Impact Assessments.', 'Excel • Interactive', '/uploads/demo.xlsx', 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80');
}

// Seed Articles (if empty)
const articleCount = db.prepare('SELECT COUNT(*) as c FROM articles').get().c;
if (articleCount === 0) {
    const insertArt = db.prepare('INSERT INTO articles (title, category, date, summary, content, image_url) VALUES (?, ?, ?, ?, ?, ?)');
    insertArt.run('New GDPR Enforcement Trends', 'GDPR', 'March 15, 2024', 'Recent regulatory actions show evolving enforcement patterns. Learn how to stay ahead.', 'Full content here...', null);
    insertArt.run('AI and Data Protection', 'Security', 'March 10, 2024', 'As AI adoption accelerates, organizations must balance innovation with privacy protection.', 'Full content here...', null);
    insertArt.run('Cross-Border Data Transfers', 'Compliance', 'March 5, 2024', 'Understanding the evolving landscape of international data transfers post-Brexit.', 'Full content here...', null);
}

// Swagger Configuration
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Consultancy System API',
            version: '1.1.0',
            description: 'Full API documentation including Auth, Resources, Contacts, and Media.',
        },
        servers: [
            {
                url: `http://localhost:${PORT}`,
                description: 'Local server',
            },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                },
            },
        },
    },
    apis: ['./index.js'],
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// --- API Endpoints ---

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Check server health
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Server is operational
 */
app.get('/api/health', (req, res) => {
    res.json({ status: 'Backend is fully operational', timestamp: new Date() });
});

/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, name]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               name:
 *                 type: string
 *     responses:
 *       200:
 *         description: User created successfully
 *       400:
 *         description: User already exists
 */
app.post('/api/auth/signup', (req, res) => {
    try {
        const { email, password, name, role } = req.body;
        let roleId = 1;
        if (role) {
            const roleRow = db.prepare('SELECT id FROM roles WHERE name = ?').get(role);
            if (roleRow) roleId = roleRow.id;
        }

        const hashedPassword = bcrypt.hashSync(password, 8);
        const info = db.prepare('INSERT INTO users (email, password, name, role_id) VALUES (?, ?, ?, ?)').run(email, hashedPassword, name, roleId);
        res.json({ success: true, message: 'User created successfully', userId: info.lastInsertRowid });
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(400).json({ success: false, error: 'User already exists' });
        }
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Log in a user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token: { type: string }
 *                 user: { type: object }
 *       401:
 *         description: Invalid credentials
 */
app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
        return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role_id: user.role_id }, SECRET_KEY, { expiresIn: '24h' });
    const role = db.prepare('SELECT name FROM roles WHERE id = ?').get(user.role_id);

    res.json({
        success: true,
        token,
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: role ? role.name : 'unknown'
        }
    });
});

/**
 * @swagger
 * /api/contact:
 *   post:
 *     summary: Submit contact form
 *     tags: [Public]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [first_name, last_name, email, message]
 *             properties:
 *               first_name: { type: string }
 *               last_name: { type: string }
 *               email: { type: string }
 *               company: { type: string }
 *               phone: { type: string }
 *               service: { type: string }
 *               message: { type: string }
 *     responses:
 *       200:
 *         description: Message received
 */
app.post('/api/contact', (req, res) => {
    try {
        const { first_name, last_name, email, company, phone, service, message } = req.body;
        db.prepare('INSERT INTO contacts (first_name, last_name, email, company, phone, service, message) VALUES (?, ?, ?, ?, ?, ?, ?)').run(first_name, last_name, email, company, phone, service, message);
        res.json({ success: true, message: 'Message received successfully' });
    } catch (e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

/**
 * @swagger
 * /api/newsletter:
 *   post:
 *     summary: Subscribe to newsletter
 *     tags: [Public]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string }
 *     responses:
 *       200:
 *         description: Subscribed successfully
 */
app.post('/api/newsletter', (req, res) => {
    try {
        const { email } = req.body;
        db.prepare('INSERT OR IGNORE INTO newsletter_subs (email) VALUES (?)').run(email);
        res.json({ success: true, message: 'Subscribed successfully' });
    } catch (e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

/**
 * @swagger
 * /api/resources:
 *   get:
 *     summary: Get all resources
 *     tags: [Content]
 *     responses:
 *       200:
 *         description: List of resources
 */
app.get('/api/resources', (req, res) => {
    const resources = db.prepare('SELECT * FROM resources ORDER BY created_at DESC').all();
    res.json({ resources });
});

/**
 * @swagger
 * /api/articles:
 *   get:
 *     summary: Get all articles
 *     tags: [Content]
 *     responses:
 *       200:
 *         description: List of articles
 */
app.get('/api/articles', (req, res) => {
    const articles = db.prepare('SELECT * FROM articles ORDER BY created_at DESC').all();
    res.json({ articles });
});

/**
 * @swagger
 * /api/upload:
 *   post:
 *     summary: Upload a file
 *     tags: [Media]
 *     consumes:
 *       - multipart/form-data
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: File uploaded
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 url: { type: string }
 */
app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    // Save metadata
    db.prepare('INSERT INTO media (filename, mimetype, path, size) VALUES (?, ?, ?, ?)').run(req.file.filename, req.file.mimetype, req.file.path, req.file.size);

    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, url: fileUrl });
});

app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
    console.log(`Swagger UI available at http://localhost:${PORT}/api-docs`);
});
