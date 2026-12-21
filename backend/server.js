require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const { apiLimiter } = require('./middleware/rateLimiter');
const swaggerUi = require('swagger-ui-express');
const openapi = require('./docs/openapi');

require('./models/User');
require('./models/Community');
require('./models/Membership');
require('./models/Post');
require('./models/Comment');
require('./models/Vote');
require('./models/Conversation');
require('./models/Message');

const app = express();
// On Railway, requests pass through proxies: read the real user IP from X-Forwarded-For
// so the rate limiter counts each user separately.
app.set('trust proxy', true);
const PORT = process.env.PORT || 8888;

// Middleware
app.use(
    cors({
        origin: 'http://localhost:5173',
        credentials: true,
    })
);
// Profile edits parse image data with their own JSON size limit.
app.use('/api/profile', require('./routes/profile'));
app.use(express.json({ limit: "2mb" }));
app.use('/api/auth', authRoutes);
app.use('/api/posts', require('./routes/posts'));
app.use('/api/moderation', require('./routes/moderation'));
app.use('/api/communities', require('./routes/communities'));
app.use('/api/feed', require('./routes/feed'));
app.use('/api/search', require('./routes/search'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/chats', require('./routes/chats'));
// API documentation: the page, and the raw file for Postman
app.get('/api-docs.json', (req, res) => {
    res.json(openapi);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, { swaggerOptions: { persistAuthorization: true } }));
app.use('/api', apiLimiter);
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
});
