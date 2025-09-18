import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import path from 'path';
import pkg from 'pg';
import { fileURLToPath } from 'url';

const { Pool } = pkg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3001;

// PostgreSQL connection com configuração SSL para DigitalOcean
const connectionString = process.env.SUPPORT_DATABASE_URL || 'postgresql://postgres:password@localhost:5432/langflow_analytics';

console.log('🔗 Using database:', connectionString.includes('@') ? 
  connectionString.replace(/:([^:@]{1,})@/, ':****@') : 'Default local'
);

const pool = new Pool({
  connectionString: connectionString,
  ssl: process.env.SUPPORT_DATABASE_URL ? {
    rejectUnauthorized: false
  } : false,
  // Configurações extras para conexões na nuvem
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  max: 10
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve static files do build do Vite (apenas se o diretório dist existir)
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

// Create tables if they don't exist
const initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS analytics_events (
        id SERIAL PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        anonymous_user_id VARCHAR(100) NOT NULL,
        session_id VARCHAR(100),
        question TEXT,
        response TEXT,
        rating INTEGER,
        feedback_text TEXT,
        event_timestamp TIMESTAMP,
        received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_analytics_type ON analytics_events(type);
      CREATE INDEX IF NOT EXISTS idx_analytics_user ON analytics_events(anonymous_user_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_session ON analytics_events(session_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_timestamp ON analytics_events(event_timestamp);
    `);
    
    console.log('✅ Database tables initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing database:', error);
  }
};

// Analytics endpoint
app.post('/api/analytics', async (req, res) => {
  try {
    const { type, data, anonymous_user_id, timestamp } = req.body;

    if (!type || !data || !anonymous_user_id) {
      return res.status(400).json({ 
        error: 'Missing required fields: type, data, anonymous_user_id' 
      });
    }

    let query;
    let values;

    if (type === 'chat_message') {
      query = `
        INSERT INTO analytics_events 
        (type, anonymous_user_id, session_id, question, response, event_timestamp)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id
      `;
      values = [
        type,
        anonymous_user_id,
        data.session_id,
        data.question,
        data.response,
        new Date(timestamp || data.timestamp)
      ];
    } else if (type === 'feedback') {
      query = `
        INSERT INTO analytics_events 
        (type, anonymous_user_id, session_id, rating, feedback_text, event_timestamp)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id
      `;
      values = [
        type,
        anonymous_user_id,
        data.session_id,
        data.rating,
        data.feedback_text,
        new Date(timestamp || data.timestamp)
      ];
    } else {
      return res.status(400).json({ error: 'Invalid event type' });
    }

    const result = await pool.query(query, values);
    
    console.log(`📊 Stored ${type} event for user ${anonymous_user_id}, ID: ${result.rows[0].id}`);
    
    res.json({ 
      success: true, 
      message: 'Analytics data stored successfully',
      id: result.rows[0].id
    });

  } catch (error) {
    console.error('Error storing analytics data:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'healthy', database: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'error', database: 'disconnected' });
  }
});

// Analytics summary endpoint
app.get('/api/analytics/summary', async (req, res) => {
  try {
    const summary = await pool.query(`
      SELECT 
        COUNT(*) as total_events,
        COUNT(CASE WHEN type = 'chat_message' THEN 1 END) as total_messages,
        COUNT(CASE WHEN type = 'feedback' THEN 1 END) as total_feedbacks,
        COUNT(DISTINCT anonymous_user_id) as unique_users,
        COUNT(DISTINCT session_id) as unique_sessions,
        AVG(CASE WHEN type = 'feedback' THEN rating END) as avg_rating
      FROM analytics_events
      WHERE created_at >= NOW() - INTERVAL '30 days'
    `);

    const recentActivity = await pool.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as events_count,
        COUNT(DISTINCT anonymous_user_id) as unique_users
      FROM analytics_events
      WHERE created_at >= NOW() - INTERVAL '7 days'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `);

    res.json({
      summary: summary.rows[0],
      recent_activity: recentActivity.rows
    });

  } catch (error) {
    console.error('Error getting analytics summary:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Root endpoint para confirmar que o servidor está funcionando
app.get('/', (req, res) => {
  res.json({ 
    message: 'Analytics Server is running',
    endpoints: {
      analytics: '/api/analytics',
      summary: '/api/analytics/summary',
      health: '/health'
    }
  });
});

// Initialize database and start server
initDB().then(() => {
  app.listen(port, () => {
    console.log(`🚀 Analytics server running on port ${port}`);
    console.log(`📊 Analytics endpoint: http://localhost:${port}/api/analytics`);
    console.log(`📈 Summary endpoint: http://localhost:${port}/api/analytics/summary`);
    console.log(`💚 Health check: http://localhost:${port}/health`);
    console.log(`🌐 Server info: http://localhost:${port}/`);
    console.log(`🔗 Database: ${process.env.SUPPORT_DATABASE_URL ? 'Custom URL' : 'Default local'}`);
  });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});