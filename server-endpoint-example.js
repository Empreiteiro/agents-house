/**
 * Example server endpoint to receive synchronized data from Langflow Support Agent
 * This is a Node.js/Express example, but you can implement in any language/framework
 */

const express = require('express');
const app = express();

// Enable JSON parsing and CORS
app.use(express.json({ limit: '10mb' }));
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Sync endpoint
app.post('/api/sync', async (req, res) => {
  try {
    const { chatHistory, feedbacks, exportedAt } = req.body;
    
    console.log(`Received sync request at ${exportedAt}`);
    console.log(`Chat records: ${chatHistory.length}`);
    console.log(`Feedback records: ${feedbacks.length}`);
    
    // Process chat history
    for (const chat of chatHistory) {
      await saveChatRecord({
        id: chat.id,
        timestamp: chat.timestamp,
        question: chat.question,
        response: chat.response,
        session_id: chat.session_id
      });
    }
    
    // Process feedback data
    for (const feedback of feedbacks) {
      await saveFeedbackRecord({
        id: feedback.id,
        session_id: feedback.session_id,
        rating: feedback.rating,
        feedback_text: feedback.feedback_text,
        timestamp: feedback.timestamp
      });
    }
    
    // Log sync statistics
    await logSyncOperation({
      exportedAt,
      chatRecords: chatHistory.length,
      feedbackRecords: feedbacks.length,
      syncedAt: new Date().toISOString()
    });
    
    res.json({
      success: true,
      message: `Successfully synced ${chatHistory.length} chat records and ${feedbacks.length} feedback records`
    });
    
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during sync'
    });
  }
});

// Example database functions (implement according to your database)
async function saveChatRecord(record) {
  // Example with SQL database
  const query = `
    INSERT INTO chat_history (id, timestamp, question, response, session_id) 
    VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE 
    timestamp = VALUES(timestamp),
    question = VALUES(question),
    response = VALUES(response)
  `;
  
  // Execute query with your database library
  // await db.execute(query, [record.id, record.timestamp, record.question, record.response, record.session_id]);
  
  console.log('Saved chat record:', record.id);
}

async function saveFeedbackRecord(record) {
  // Example with SQL database
  const query = `
    INSERT INTO feedback (id, session_id, rating, feedback_text, timestamp) 
    VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE 
    rating = VALUES(rating),
    feedback_text = VALUES(feedback_text),
    timestamp = VALUES(timestamp)
  `;
  
  // Execute query with your database library
  // await db.execute(query, [record.id, record.session_id, record.rating, record.feedback_text, record.timestamp]);
  
  console.log('Saved feedback record:', record.id);
}

async function logSyncOperation(syncInfo) {
  // Log sync operations for monitoring
  const query = `
    INSERT INTO sync_logs (exported_at, chat_records, feedback_records, synced_at) 
    VALUES (?, ?, ?, ?)
  `;
  
  // Execute query with your database library
  // await db.execute(query, [syncInfo.exportedAt, syncInfo.chatRecords, syncInfo.feedbackRecords, syncInfo.syncedAt]);
  
  console.log('Logged sync operation:', syncInfo);
}

// Example database schema (MySQL/PostgreSQL)
const createTablesSQL = `
-- Chat history table
CREATE TABLE IF NOT EXISTS chat_history (
  id INT PRIMARY KEY,
  timestamp DATETIME NOT NULL,
  question TEXT NOT NULL,
  response TEXT NOT NULL,
  session_id VARCHAR(255) NOT NULL,
  INDEX idx_session_id (session_id),
  INDEX idx_timestamp (timestamp)
);

-- Feedback table
CREATE TABLE IF NOT EXISTS feedback (
  id INT PRIMARY KEY,
  session_id VARCHAR(255) NOT NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 3),
  feedback_text TEXT,
  timestamp DATETIME NOT NULL,
  INDEX idx_session_id (session_id),
  INDEX idx_rating (rating)
);

-- Sync logs table (optional, for monitoring)
CREATE TABLE IF NOT EXISTS sync_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exported_at DATETIME NOT NULL,
  chat_records INT NOT NULL,
  feedback_records INT NOT NULL,
  synced_at DATETIME NOT NULL
);
`;

app.listen(3000, () => {
  console.log('Sync server running on http://localhost:3000');
  console.log('Endpoint: POST /api/sync');
});

module.exports = app; 