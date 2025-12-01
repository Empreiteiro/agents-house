import Database from 'better-sqlite3';
import cors from 'cors';
import express from 'express';
import path, { dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: true,
  credentials: true,
  exposedHeaders: ['x-user-id'],
  allowedHeaders: ['Content-Type', 'x-user-id', 'x-langflow-url', 'x-langflow-api-key']
}));
app.use(express.json());

// Initialize SQLite database
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS session_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS feedbacks (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    feedback_rate INTEGER NOT NULL,
    feedback_text TEXT,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_session_id ON sessions(session_id);
  CREATE INDEX IF NOT EXISTS idx_messages_session_id ON session_messages(session_id);
  CREATE INDEX IF NOT EXISTS idx_messages_user_id ON session_messages(user_id);
  CREATE INDEX IF NOT EXISTS idx_feedbacks_session_id ON feedbacks(session_id);
  CREATE INDEX IF NOT EXISTS idx_feedbacks_user_id ON feedbacks(user_id);
`);

// Helper function to generate UUID
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Helper function to get or create user ID
function getOrCreateUserId(req) {
  // Try different case variations of the header
  let userId = req.headers['x-user-id'] || req.headers['X-User-Id'] || req.headers['X-USER-ID'];
  if (!userId) {
    // Generate a new user ID and store it in a cookie or header
    userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    console.warn('⚠️ No x-user-id header found, generated new userId:', userId);
    console.warn('⚠️ Available headers:', Object.keys(req.headers));
  }
  return userId;
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Debug endpoint to check database contents
app.get('/api/debug/db', (req, res) => {
  try {
    const userId = getOrCreateUserId(req);
    const allSessions = db.prepare('SELECT * FROM sessions').all();
    const allMessages = db.prepare('SELECT * FROM session_messages').all();
    const allFeedbacks = db.prepare('SELECT * FROM feedbacks').all();
    const userSessions = db.prepare('SELECT * FROM sessions WHERE user_id = ?').all(userId);
    const userMessages = db.prepare('SELECT * FROM session_messages WHERE user_id = ?').all(userId);
    const userFeedbacks = db.prepare('SELECT * FROM feedbacks WHERE user_id = ?').all(userId);
    
    res.json({
      userId,
      totalSessions: allSessions.length,
      totalMessages: allMessages.length,
      totalFeedbacks: allFeedbacks.length,
      userSessions: userSessions.length,
      userMessages: userMessages.length,
      userFeedbacks: userFeedbacks.length,
      sampleSessions: allSessions.slice(0, 3),
      sampleMessages: allMessages.slice(0, 5),
      sampleFeedbacks: allFeedbacks.slice(0, 5),
      userSessionsData: userSessions,
      userMessagesData: userMessages,
      userFeedbacksData: userFeedbacks
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get or create session
app.post('/api/sessions', (req, res) => {
  try {
    const { sessionId } = req.body;
    const userId = getOrCreateUserId(req);

    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }

    // Check if session exists
    const existingSession = db.prepare(
      'SELECT * FROM sessions WHERE session_id = ? AND user_id = ?'
    ).get(sessionId, userId);

    if (!existingSession) {
      // Create new session
      const id = generateUUID();
      const now = new Date().toISOString();
      db.prepare(
        'INSERT INTO sessions (id, session_id, user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
      ).run(id, sessionId, userId, now, now);
    } else {
      // Update session timestamp
      const now = new Date().toISOString();
      db.prepare(
        'UPDATE sessions SET updated_at = ? WHERE session_id = ? AND user_id = ?'
      ).run(now, sessionId, userId);
    }

    res.json({ success: true, userId });
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: error.message });
  }
});

// Save chat message
app.post('/api/messages', (req, res) => {
  try {
    const { sessionId, message, type } = req.body;
    const userId = getOrCreateUserId(req);

    console.log('📨 Received message save request:', { 
      sessionId, 
      type, 
      messageLength: message?.length,
      userId,
      headers: { 
        'x-user-id': req.headers['x-user-id'] || req.headers['X-User-Id'] || 'NOT FOUND',
        'all-headers': Object.keys(req.headers).filter(h => h.toLowerCase().includes('user'))
      }
    });

    if (!sessionId || !message || !type) {
      console.error('❌ Missing required fields:', { sessionId: !!sessionId, message: !!message, type: !!type });
      return res.status(400).json({ error: 'sessionId, message, and type are required' });
    }

    // Ensure session exists
    const existingSession = db.prepare(
      'SELECT * FROM sessions WHERE session_id = ? AND user_id = ?'
    ).get(sessionId, userId);

    if (!existingSession) {
      console.log('🆕 Creating new session:', sessionId);
      const sessionId_db = generateUUID();
      const now = new Date().toISOString();
      db.prepare(
        'INSERT INTO sessions (id, session_id, user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
      ).run(sessionId_db, sessionId, userId, now, now);
      console.log('✅ Session created');
    } else {
      console.log('✅ Session already exists');
    }

    // Insert message
    const id = generateUUID();
    const messageNow = new Date().toISOString();
    db.prepare(
      'INSERT INTO session_messages (id, session_id, message, type, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, sessionId, message, type, userId, messageNow);
    console.log('✅ Message saved:', { id, type, messageLength: message.length });

    // Update session timestamp
    const updateNow = new Date().toISOString();
    db.prepare(
      'UPDATE sessions SET updated_at = ? WHERE session_id = ? AND user_id = ?'
    ).run(updateNow, sessionId, userId);

    res.json({ success: true, id, userId });
  } catch (error) {
    console.error('❌ Error saving message:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get chat history for a session
app.get('/api/sessions/:sessionId/messages', (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = getOrCreateUserId(req);

    const messages = db.prepare(
      'SELECT * FROM session_messages WHERE session_id = ? AND user_id = ? ORDER BY created_at ASC'
    ).all(sessionId, userId);

    res.json({ messages, userId });
  } catch (error) {
    console.error('Error getting messages:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all sessions for user
app.get('/api/sessions', (req, res) => {
  try {
    const userId = getOrCreateUserId(req);
    console.log('📋 Getting sessions for user:', userId);

    // First, let's check what sessions exist for this user
    const allSessions = db.prepare('SELECT * FROM sessions WHERE user_id = ?').all(userId);
    console.log('📋 Total sessions in DB for user:', allSessions.length);
    
    // Check messages for this user
    const allMessages = db.prepare('SELECT COUNT(*) as count FROM session_messages WHERE user_id = ?').get(userId);
    console.log('📋 Total messages in DB for user:', allMessages?.count || 0);

    const sessions = db.prepare(`
      SELECT 
        s.session_id,
        s.created_at,
        s.updated_at,
        COUNT(sm.id) as message_count,
        (SELECT message FROM session_messages 
         WHERE session_id = s.session_id AND type = 'user' AND user_id = s.user_id
         ORDER BY created_at DESC LIMIT 1) as last_question
      FROM sessions s
      LEFT JOIN session_messages sm ON s.session_id = sm.session_id AND sm.user_id = s.user_id
      WHERE s.user_id = ?
      GROUP BY s.session_id
      ORDER BY s.updated_at DESC
    `).all(userId);

    console.log('📋 Found', sessions.length, 'sessions after query');
    if (sessions.length > 0) {
      console.log('📋 Sample session:', {
        session_id: sessions[0].session_id,
        message_count: sessions[0].message_count,
        last_question: sessions[0].last_question
      });
    } else {
      // Debug: check if there are any sessions at all
      const anySessions = db.prepare('SELECT COUNT(*) as count FROM sessions').get();
      const anyMessages = db.prepare('SELECT COUNT(*) as count FROM session_messages').get();
      console.log('🔍 Debug - Total sessions in DB:', anySessions?.count || 0);
      console.log('🔍 Debug - Total messages in DB:', anyMessages?.count || 0);
    }

    res.json({ sessions, userId });
  } catch (error) {
    console.error('❌ Error getting sessions:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete session
app.delete('/api/sessions/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = getOrCreateUserId(req);

    db.prepare('DELETE FROM session_messages WHERE session_id = ? AND user_id = ?').run(sessionId, userId);
    db.prepare('DELETE FROM feedbacks WHERE session_id = ? AND user_id = ?').run(sessionId, userId);
    db.prepare('DELETE FROM sessions WHERE session_id = ? AND user_id = ?').run(sessionId, userId);

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({ error: error.message });
  }
});

// Clear all user data
app.delete('/api/user/data', (req, res) => {
  try {
    const userId = getOrCreateUserId(req);

    db.prepare('DELETE FROM session_messages WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM feedbacks WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);

    res.json({ success: true });
  } catch (error) {
    console.error('Error clearing user data:', error);
    res.status(500).json({ error: error.message });
  }
});

// Save feedback
app.post('/api/feedback', (req, res) => {
  try {
    const { sessionId, rating, feedbackText } = req.body;
    const userId = getOrCreateUserId(req);

    console.log('💬 Received feedback save request:', { 
      sessionId, 
      rating, 
      feedbackTextLength: feedbackText?.length || 0,
      userId 
    });

    if (!sessionId || rating === undefined) {
      console.error('❌ Missing required fields:', { sessionId: !!sessionId, rating: rating !== undefined });
      return res.status(400).json({ error: 'sessionId and rating are required' });
    }

    // Ensure session exists
    const existingSession = db.prepare(
      'SELECT * FROM sessions WHERE session_id = ? AND user_id = ?'
    ).get(sessionId, userId);

    if (!existingSession) {
      console.log('🆕 Creating new session for feedback:', sessionId);
      const sessionId_db = generateUUID();
      db.prepare(
        'INSERT INTO sessions (id, session_id, user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
      ).run(sessionId_db, sessionId, userId, new Date().toISOString(), new Date().toISOString());
    }

    const id = generateUUID();
    db.prepare(
      'INSERT INTO feedbacks (id, session_id, feedback_rate, feedback_text, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, sessionId, rating, feedbackText || null, userId, new Date().toISOString());
    
    console.log('✅ Feedback saved:', { id, sessionId, rating, hasText: !!feedbackText });

    res.json({ success: true, id });
  } catch (error) {
    console.error('❌ Error saving feedback:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get feedback for session
app.get('/api/sessions/:sessionId/feedback', (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = getOrCreateUserId(req);

    console.log('📊 Getting feedback for session:', { sessionId, userId });

    const feedbacks = db.prepare(
      'SELECT * FROM feedbacks WHERE session_id = ? AND user_id = ? ORDER BY created_at DESC'
    ).all(sessionId, userId);

    console.log('📊 Found', feedbacks.length, 'feedbacks for session');

    res.json({ feedbacks, userId });
  } catch (error) {
    console.error('❌ Error getting feedback:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all feedbacks for user
app.get('/api/feedbacks', (req, res) => {
  try {
    const userId = getOrCreateUserId(req);

    console.log('📊 Getting all feedbacks for user:', userId);

    const feedbacks = db.prepare(`
      SELECT 
        f.*,
        s.session_id,
        (SELECT message FROM session_messages 
         WHERE session_id = f.session_id AND type = 'user' 
         ORDER BY created_at DESC LIMIT 1) as last_question
      FROM feedbacks f
      LEFT JOIN sessions s ON f.session_id = s.session_id AND f.user_id = s.user_id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
    `).all(userId);

    console.log('📊 Found', feedbacks.length, 'feedbacks for user');

    res.json({ feedbacks, userId });
  } catch (error) {
    console.error('❌ Error getting all feedbacks:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get dashboard statistics
app.get('/api/dashboard/stats', (req, res) => {
  try {
    const userId = getOrCreateUserId(req);
    const { startDate, endDate } = req.query;

    console.log('📊 Getting dashboard stats for user:', userId, { startDate, endDate });

    // Build date filter
    let dateFilter = '';
    if (startDate || endDate) {
      const conditions = [];
      if (startDate) conditions.push(`s.created_at >= '${startDate}'`);
      if (endDate) conditions.push(`s.created_at <= '${endDate}'`);
      dateFilter = `AND ${conditions.join(' AND ')}`;
    }

    // Total sessions
    const totalSessions = db.prepare(`
      SELECT COUNT(DISTINCT s.session_id) as count
      FROM sessions s
      WHERE s.user_id = ? ${dateFilter}
    `).get(userId);

    // Total messages
    const totalMessages = db.prepare(`
      SELECT COUNT(*) as count
      FROM session_messages sm
      INNER JOIN sessions s ON sm.session_id = s.session_id AND sm.user_id = s.user_id
      WHERE sm.user_id = ? ${dateFilter}
    `).get(userId);

    // Total feedbacks
    const totalFeedbacks = db.prepare(`
      SELECT COUNT(*) as count
      FROM feedbacks f
      INNER JOIN sessions s ON f.session_id = s.session_id AND f.user_id = s.user_id
      WHERE f.user_id = ? ${dateFilter}
    `).get(userId);

    // Average messages per session
    const avgMessages = db.prepare(`
      SELECT 
        CASE 
          WHEN COUNT(DISTINCT s.session_id) > 0 
          THEN CAST(COUNT(sm.id) AS FLOAT) / COUNT(DISTINCT s.session_id)
          ELSE 0
        END as avg
      FROM sessions s
      LEFT JOIN session_messages sm ON s.session_id = sm.session_id AND sm.user_id = s.user_id
      WHERE s.user_id = ? ${dateFilter}
    `).get(userId);

    // Sessions by day (last 30 days)
    const sessionsByDay = db.prepare(`
      SELECT 
        DATE(s.created_at) as date,
        COUNT(DISTINCT s.session_id) as count
      FROM sessions s
      WHERE s.user_id = ? 
        AND s.created_at >= datetime('now', '-30 days')
      GROUP BY DATE(s.created_at)
      ORDER BY date DESC
    `).all(userId);

    // Recent sessions (last 10)
    const recentSessions = db.prepare(`
      SELECT 
        s.session_id,
        s.created_at,
        s.updated_at,
        COUNT(sm.id) as message_count,
        (SELECT message FROM session_messages 
         WHERE session_id = s.session_id AND type = 'user' AND user_id = s.user_id
         ORDER BY created_at DESC LIMIT 1) as last_question
      FROM sessions s
      LEFT JOIN session_messages sm ON s.session_id = sm.session_id AND sm.user_id = s.user_id
      WHERE s.user_id = ? ${dateFilter}
      GROUP BY s.session_id
      ORDER BY s.updated_at DESC
      LIMIT 10
    `).all(userId);

    const stats = {
      totalSessions: totalSessions?.count || 0,
      totalMessages: totalMessages?.count || 0,
      totalFeedbacks: totalFeedbacks?.count || 0,
      averageMessagesPerSession: Math.round((avgMessages?.avg || 0) * 10) / 10,
      sessionsByDay: sessionsByDay || [],
      recentSessions: recentSessions || []
    };

    console.log('📊 Dashboard stats:', stats);

    res.json({ stats, userId });
  } catch (error) {
    console.error('❌ Error getting dashboard stats:', error);
    res.status(500).json({ error: error.message });
  }
});

// Langflow API proxy endpoint
app.post('/api/langflow/chat', async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    const langflowUrl = req.headers['x-langflow-url'];
    const langflowApiKey = req.headers['x-langflow-api-key'];

    if (!langflowUrl || !langflowApiKey) {
      return res.status(400).json({ 
        error: 'Langflow URL and API Key must be provided via headers: x-langflow-url and x-langflow-api-key' 
      });
    }

    if (!message) {
      return res.status(400).json({ error: 'message is required' });
    }

    // Construct the Langflow API URL
    const apiUrl = `${langflowUrl}${langflowUrl.includes('?') ? '&' : '?'}x-api-key=${langflowApiKey}`;

    // Log URL without exposing API key - mask all possible API key formats
    const maskApiKey = (url) => {
      return url
        .replace(/x-api-key=[^&\s]*/gi, 'x-api-key=***')
        .replace(/api[_-]?key[=:][^&\s]*/gi, 'api-key=***')
        .replace(/apikey[=:][^&\s]*/gi, 'apikey=***');
    };
    const maskedUrl = maskApiKey(apiUrl);
    console.log('Calling Langflow API:', maskedUrl);

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input_value: message,
        output_type: 'chat',
        input_type: 'chat',
        session_id: sessionId || undefined
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      // Log error without exposing sensitive information
      console.error('Langflow API error:', response.status, response.statusText);
      throw new Error(`Langflow API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log('Langflow API response received');

    // Extract message from Langflow response
    let fullMessage = "";
    if (data.outputs && data.outputs[0] && data.outputs[0].outputs && data.outputs[0].outputs[0]) {
      const output = data.outputs[0].outputs[0];
      fullMessage = output.messages?.[0]?.message || output.results?.message?.text || "No response from API";
    } else if (data.message) {
      fullMessage = data.message;
    } else {
      fullMessage = JSON.stringify(data);
    }

    res.json({ 
      message: fullMessage,
      success: true 
    });
  } catch (error) {
    // Don't log full error message as it might contain sensitive info
    // Mask any potential API keys in error messages
    let errorMessage = error.message || 'Unknown error';
    errorMessage = errorMessage
      .replace(/x-api-key=[^&\s]*/gi, 'x-api-key=***')
      .replace(/api[_-]?key[=:][^&\s]*/gi, 'api-key=***')
      .replace(/apikey[=:][^&\s]*/gi, 'apikey=***');
    
    console.error('Error calling Langflow API:', errorMessage);
    res.status(500).json({ 
      error: 'Failed to process chat request',
      details: 'Please check your Langflow configuration'
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Database: ${dbPath}`);
});

