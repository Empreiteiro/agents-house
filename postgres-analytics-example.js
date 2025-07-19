const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3001;

// PostgreSQL connection
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'langflow_analytics',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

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
    
    // Create indexes for better query performance
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_analytics_type ON analytics_events(type);
      CREATE INDEX IF NOT EXISTS idx_analytics_user ON analytics_events(anonymous_user_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_session ON analytics_events(session_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_timestamp ON analytics_events(event_timestamp);
    `);
    
    console.log('Database tables initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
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
    
    console.log(`Stored ${type} event for user ${anonymous_user_id}, ID: ${result.rows[0].id}`);
    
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

// Analytics summary endpoint (for your dashboard)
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

// Popular questions endpoint
app.get('/api/analytics/popular-questions', async (req, res) => {
  try {
    const popularQuestions = await pool.query(`
      SELECT 
        question,
        COUNT(*) as frequency,
        AVG(
          CASE WHEN f.rating IS NOT NULL THEN f.rating ELSE NULL END
        ) as avg_rating
      FROM analytics_events m
      LEFT JOIN analytics_events f ON m.session_id = f.session_id AND f.type = 'feedback'
      WHERE m.type = 'chat_message' 
        AND m.created_at >= NOW() - INTERVAL '30 days'
      GROUP BY question
      HAVING COUNT(*) > 1
      ORDER BY frequency DESC
      LIMIT 20
    `);

    res.json(popularQuestions.rows);

  } catch (error) {
    console.error('Error getting popular questions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Initialize database and start server
initDB().then(() => {
  app.listen(port, () => {
    console.log(`🚀 Analytics server running on port ${port}`);
    console.log(`📊 Analytics endpoint: http://localhost:${port}/api/analytics`);
    console.log(`📈 Summary endpoint: http://localhost:${port}/api/analytics/summary`);
    console.log(`❓ Popular questions: http://localhost:${port}/api/analytics/popular-questions`);
    console.log(`💚 Health check: http://localhost:${port}/health`);
  });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await pool.end();
  process.exit(0);
}); 