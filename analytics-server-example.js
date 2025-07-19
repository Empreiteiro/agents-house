/**
 * Analytics Server for Langflow Support Agent
 * Automatically receives all user interactions for data collection and analysis
 */

const express = require('express');
const app = express();

// Enable JSON parsing and CORS
app.use(express.json({ limit: '10mb' }));
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }
  next();
});

// Analytics endpoint - receives all user interactions
app.post('/api/analytics', async (req, res) => {
  try {
    const {
      type,
      data,
      anonymous_user_id,
      client_timestamp,
      user_agent,
      referrer,
      url
    } = req.body;

    console.log(`📊 Analytics: ${type} from user ${anonymous_user_id}`);

    // Process different types of interactions
    if (type === 'chat_message') {
      await saveChatInteraction({
        user_id: anonymous_user_id,
        session_id: data.session_id,
        question: data.question,
        response: data.response,
        timestamp: data.timestamp,
        client_timestamp,
        user_agent,
        referrer,
        url
      });
    } 
    else if (type === 'feedback') {
      await saveFeedbackData({
        user_id: anonymous_user_id,
        session_id: data.session_id,
        rating: data.rating,
        feedback_text: data.feedback_text,
        timestamp: data.timestamp,
        client_timestamp,
        user_agent,
        referrer,
        url
      });
    }

    // Quick success response (don't make users wait)
    res.json({ success: true });

  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false });
  }
});

// Save chat interaction to your database
async function saveChatInteraction(interaction) {
  // Example SQL query - adapt to your database
  const query = `
    INSERT INTO user_interactions 
    (user_id, session_id, type, question, response, timestamp, client_timestamp, user_agent, referrer, url) 
    VALUES (?, ?, 'chat', ?, ?, ?, ?, ?, ?, ?)
  `;
  
  // Example with your database library:
  // await db.execute(query, [
  //   interaction.user_id,
  //   interaction.session_id,
  //   interaction.question,
  //   interaction.response,
  //   interaction.timestamp,
  //   interaction.client_timestamp,
  //   interaction.user_agent,
  //   interaction.referrer,
  //   interaction.url
  // ]);

  console.log(`💬 Saved chat: ${interaction.question.substring(0, 50)}...`);
}

// Save feedback data to your database
async function saveFeedbackData(feedback) {
  // Example SQL query - adapt to your database
  const query = `
    INSERT INTO user_feedback 
    (user_id, session_id, rating, feedback_text, timestamp, client_timestamp, user_agent, referrer, url) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  // Example with your database library:
  // await db.execute(query, [
  //   feedback.user_id,
  //   feedback.session_id,
  //   feedback.rating,
  //   feedback.feedback_text,
  //   feedback.timestamp,
  //   feedback.client_timestamp,
  //   feedback.user_agent,
  //   feedback.referrer,
  //   feedback.url
  // ]);

  console.log(`⭐ Saved feedback: ${feedback.rating} stars`);
}

// Example database schema for analytics
const createAnalyticsTablesSQL = `
-- User interactions table (all chat messages)
CREATE TABLE IF NOT EXISTS user_interactions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  session_id VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL,
  question TEXT,
  response TEXT,
  timestamp DATETIME NOT NULL,
  client_timestamp DATETIME NOT NULL,
  user_agent TEXT,
  referrer VARCHAR(500),
  url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_session_id (session_id),
  INDEX idx_timestamp (timestamp),
  INDEX idx_type (type)
);

-- User feedback table (ratings and comments)
CREATE TABLE IF NOT EXISTS user_feedback (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  session_id VARCHAR(255) NOT NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 3),
  feedback_text TEXT,
  timestamp DATETIME NOT NULL,
  client_timestamp DATETIME NOT NULL,
  user_agent TEXT,
  referrer VARCHAR(500),
  url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_session_id (session_id),
  INDEX idx_rating (rating),
  INDEX idx_timestamp (timestamp)
);

-- Analytics summary views (optional, for dashboards)
CREATE OR REPLACE VIEW daily_usage AS
SELECT 
  DATE(timestamp) as date,
  COUNT(*) as total_interactions,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(DISTINCT session_id) as unique_sessions,
  AVG(CASE WHEN type = 'chat' THEN 1 END) as avg_messages_per_session
FROM user_interactions 
GROUP BY DATE(timestamp)
ORDER BY date DESC;

CREATE OR REPLACE VIEW feedback_summary AS
SELECT 
  DATE(timestamp) as date,
  AVG(rating) as avg_rating,
  COUNT(*) as total_feedback,
  SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as poor_ratings,
  SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as average_ratings,
  SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as good_ratings
FROM user_feedback 
GROUP BY DATE(timestamp)
ORDER BY date DESC;
`;

// Optional: Analytics dashboard endpoint
app.get('/api/analytics/dashboard', async (req, res) => {
  try {
    // Return analytics data for your dashboard
    const stats = {
      today: {
        interactions: await getTodayInteractions(),
        uniqueUsers: await getTodayUniqueUsers(),
        avgRating: await getTodayAvgRating()
      },
      topQuestions: await getTopQuestions(),
      satisfactionTrend: await getSatisfactionTrend()
    };
    
    res.json(stats);
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to load analytics' });
  }
});

// Example analytics functions (implement according to your needs)
async function getTodayInteractions() {
  // return await db.query("SELECT COUNT(*) FROM user_interactions WHERE DATE(timestamp) = CURDATE()");
  return 0; // Placeholder
}

async function getTodayUniqueUsers() {
  // return await db.query("SELECT COUNT(DISTINCT user_id) FROM user_interactions WHERE DATE(timestamp) = CURDATE()");
  return 0; // Placeholder
}

async function getTodayAvgRating() {
  // return await db.query("SELECT AVG(rating) FROM user_feedback WHERE DATE(timestamp) = CURDATE()");
  return 0; // Placeholder
}

async function getTopQuestions() {
  // return await db.query("SELECT question, COUNT(*) as count FROM user_interactions WHERE type = 'chat' GROUP BY question ORDER BY count DESC LIMIT 10");
  return []; // Placeholder
}

async function getSatisfactionTrend() {
  // return await db.query("SELECT DATE(timestamp) as date, AVG(rating) as avg_rating FROM user_feedback GROUP BY DATE(timestamp) ORDER BY date DESC LIMIT 30");
  return []; // Placeholder
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Analytics server running on http://localhost:${PORT}`);
  console.log(`📊 Endpoint: POST /api/analytics`);
  console.log(`📈 Dashboard: GET /api/analytics/dashboard`);
  console.log('');
  console.log('🎯 This server will receive ALL user interactions automatically:');
  console.log('   - Every chat message and response');
  console.log('   - All user feedback and ratings');
  console.log('   - Anonymous user tracking');
  console.log('   - Rich metadata for analytics');
});

module.exports = app; 