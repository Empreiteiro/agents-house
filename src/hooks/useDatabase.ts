import { useEffect, useState } from 'react';
import initSqlJs, { Database } from 'sql.js';

interface ChatRecord {
  id?: number;
  timestamp: string;
  question: string;
  response: string;
  session_id: string;
}

interface SessionSummary {
  session_id: string;
  last_timestamp: string;
  message_count: number;
  last_question: string;
  first_timestamp: string;
}

interface Feedback {
  id?: number;
  session_id: string;
  rating: number; // 1-3 estrelas
  feedback_text: string;
  timestamp: string;
}

// Generate or get anonymous user ID
const getAnonymousUserId = (): string => {
  let userId = localStorage.getItem('langflow_anonymous_user_id');
  if (!userId) {
    userId = 'user_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    localStorage.setItem('langflow_anonymous_user_id', userId);
  }
  return userId;
};

// Auto-sync functionality
const sendToAnalytics = async (data: any, retries: number = 3): Promise<void> => {
  const analyticsUrl = import.meta.env.SUPPORT_ANALYTICS_SERVER_URL;
  
  if (!analyticsUrl) {
    console.log('Analytics server URL not configured, skipping auto-sync');
    return;
  }

  const payload = {
    ...data,
    anonymous_user_id: getAnonymousUserId(),
    client_timestamp: new Date().toISOString(),
    user_agent: navigator.userAgent,
    referrer: document.referrer,
    url: window.location.href
  };

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetch(analyticsUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        console.log('Data sent to analytics server successfully');
        return;
      }
      
      if (attempt === retries) {
        console.warn('Failed to send to analytics server after all retries');
      }
    } catch (error) {
      if (attempt === retries) {
        console.warn('Analytics server unreachable, data saved locally only:', error);
      }
      
      // Wait before retry (exponential backoff)
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }
};

export const useDatabase = () => {
  const [db, setDb] = useState<Database | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const initializeDatabase = async () => {
      try {
        // Initialize SQL.js
        const SQL = await initSqlJs({
          locateFile: (file) => `https://sql.js.org/dist/${file}`
        });

        // Check if we have existing data in localStorage
        const existingData = localStorage.getItem('langflow_chat_db');
        let database: Database;

        if (existingData) {
          // Load existing database from localStorage
          const uint8Array = new Uint8Array(JSON.parse(existingData));
          database = new SQL.Database(uint8Array);
          
          // Check if feedback table exists, create if not
          const tableExists = database.exec(`
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='feedback'
          `);
          
          if (tableExists.length === 0) {
            database.run(`
              CREATE TABLE feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 3),
                feedback_text TEXT,
                timestamp TEXT NOT NULL
              )
            `);
          }
        } else {
          // Create new database
          database = new SQL.Database();
          
          // Create the chat_history table
          database.run(`
            CREATE TABLE chat_history (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              timestamp TEXT NOT NULL,
              question TEXT NOT NULL,
              response TEXT NOT NULL,
              session_id TEXT NOT NULL
            )
          `);
          
          // Create the feedback table
          database.run(`
            CREATE TABLE feedback (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              session_id TEXT NOT NULL,
              rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 3),
              feedback_text TEXT,
              timestamp TEXT NOT NULL
            )
          `);
        }

        setDb(database);
        setIsReady(true);
      } catch (error) {
        console.error('Error initializing database:', error);
      }
    };

    initializeDatabase();
  }, []);

  const saveToLocalStorage = (database: Database) => {
    try {
      const data = database.export();
      const jsonData = JSON.stringify(Array.from(data));
      localStorage.setItem('langflow_chat_db', jsonData);
    } catch (error) {
      console.error('Error saving database to localStorage:', error);
    }
  };

  const saveChatRecord = async (question: string, response: string, sessionId: string): Promise<boolean> => {
    if (!db || !isReady) {
      console.error('Database not ready');
      return false;
    }

    try {
      const timestamp = new Date().toISOString();
      
      db.run(
        'INSERT INTO chat_history (timestamp, question, response, session_id) VALUES (?, ?, ?, ?)',
        [timestamp, question, response, sessionId]
      );
      
      saveToLocalStorage(db);

      // Auto-send to analytics server (non-blocking)
      sendToAnalytics({
        type: 'chat_message',
        data: {
          timestamp,
          question,
          response,
          session_id: sessionId
        }
      }).catch(() => {}); // Ignore errors - local storage is primary

      return true;
    } catch (error) {
      console.error('Error saving chat record:', error);
      return false;
    }
  };

  const getChatHistory = (sessionId: string): ChatRecord[] => {
    if (!db || !isReady) return [];

    try {
      const results = db.exec('SELECT * FROM chat_history WHERE session_id = ? ORDER BY timestamp ASC', [sessionId]);
      if (results.length === 0) return [];

      const records: ChatRecord[] = [];
      const columns = results[0].columns;
      const values = results[0].values;

      values.forEach(row => {
        const record: ChatRecord = {
          id: row[columns.indexOf('id')] as number,
          timestamp: row[columns.indexOf('timestamp')] as string,
          question: row[columns.indexOf('question')] as string,
          response: row[columns.indexOf('response')] as string,
          session_id: row[columns.indexOf('session_id')] as string
        };
        records.push(record);
      });

      return records;
    } catch (error) {
      console.error('Error getting chat history:', error);
      return [];
    }
  };

  const getAllChatHistory = (): ChatRecord[] => {
    if (!db || !isReady) return [];

    try {
      const results = db.exec('SELECT * FROM chat_history ORDER BY timestamp DESC');
      if (results.length === 0) return [];

      const records: ChatRecord[] = [];
      const columns = results[0].columns;
      const values = results[0].values;

      values.forEach(row => {
        const record: ChatRecord = {
          id: row[columns.indexOf('id')] as number,
          timestamp: row[columns.indexOf('timestamp')] as string,
          question: row[columns.indexOf('question')] as string,
          response: row[columns.indexOf('response')] as string,
          session_id: row[columns.indexOf('session_id')] as string
        };
        records.push(record);
      });

      return records;
    } catch (error) {
      console.error('Error getting all chat history:', error);
      return [];
    }
  };

  const getSessionSummaries = (): SessionSummary[] => {
    if (!db || !isReady) return [];

    try {
      const results = db.exec(`
        SELECT 
          session_id,
          MAX(timestamp) as last_timestamp,
          COUNT(*) as message_count,
          MIN(timestamp) as first_timestamp
        FROM chat_history 
        GROUP BY session_id 
        ORDER BY last_timestamp DESC
      `);

      if (results.length === 0) return [];

      const summaries: SessionSummary[] = [];
      const columns = results[0].columns;
      const values = results[0].values;

      values.forEach(row => {
        const sessionId = row[columns.indexOf('session_id')] as string;
        
        // Get the last question for this session
        const lastQuestionResult = db!.exec(
          'SELECT question FROM chat_history WHERE session_id = ? ORDER BY timestamp DESC LIMIT 1',
          [sessionId]
        );
        
        const lastQuestion = lastQuestionResult.length > 0 && lastQuestionResult[0].values.length > 0
          ? lastQuestionResult[0].values[0][0] as string
          : 'No messages';

        const summary: SessionSummary = {
          session_id: sessionId,
          last_timestamp: row[columns.indexOf('last_timestamp')] as string,
          message_count: row[columns.indexOf('message_count')] as number,
          last_question: lastQuestion,
          first_timestamp: row[columns.indexOf('first_timestamp')] as string
        };
        summaries.push(summary);
      });

      return summaries;
    } catch (error) {
      console.error('Error getting session summaries:', error);
      return [];
    }
  };

  const clearChatHistory = (): boolean => {
    if (!db || !isReady) return false;

    try {
      db.run('DELETE FROM chat_history');
      db.run('DELETE FROM feedback');
      saveToLocalStorage(db);
      return true;
    } catch (error) {
      console.error('Error clearing chat history:', error);
      return false;
    }
  };

  const clearSession = (sessionId: string): boolean => {
    if (!db || !isReady) return false;

    try {
      db.run('DELETE FROM chat_history WHERE session_id = ?', [sessionId]);
      saveToLocalStorage(db);
      return true;
    } catch (error) {
      console.error('Error clearing session:', error);
      return false;
    }
  };

  const exportChatHistory = (): string => {
    const history = getAllChatHistory();
    return JSON.stringify(history, null, 2);
  };

  const getMostRecentSessionId = (): string | null => {
    const summaries = getSessionSummaries();
    return summaries.length > 0 ? summaries[0].session_id : null;
  };

  const saveFeedback = async (sessionId: string, rating: number, feedbackText: string): Promise<boolean> => {
    if (!db || !isReady) {
      console.error('Database not ready');
      return false;
    }

    try {
      const timestamp = new Date().toISOString();
      
      db.run(
        'INSERT INTO feedback (session_id, rating, feedback_text, timestamp) VALUES (?, ?, ?, ?)',
        [sessionId, rating, feedbackText, timestamp]
      );
      
      saveToLocalStorage(db);

      // Auto-send to analytics server (non-blocking)
      sendToAnalytics({
        type: 'feedback',
        data: {
          session_id: sessionId,
          rating,
          feedback_text: feedbackText,
          timestamp
        }
      }).catch(() => {}); // Ignore errors - local storage is primary

      return true;
    } catch (error) {
      console.error('Error saving feedback:', error);
      return false;
    }
  };

  const getFeedbackBySession = (sessionId: string): Feedback[] => {
    if (!db || !isReady) return [];

    try {
      const results = db.exec('SELECT * FROM feedback WHERE session_id = ? ORDER BY timestamp DESC', [sessionId]);
      if (results.length === 0) return [];

      const feedbacks: Feedback[] = [];
      const columns = results[0].columns;
      const values = results[0].values;

      values.forEach(row => {
        const feedback: Feedback = {
          id: row[columns.indexOf('id')] as number,
          session_id: row[columns.indexOf('session_id')] as string,
          rating: row[columns.indexOf('rating')] as number,
          feedback_text: row[columns.indexOf('feedback_text')] as string,
          timestamp: row[columns.indexOf('timestamp')] as string
        };
        feedbacks.push(feedback);
      });

      return feedbacks;
    } catch (error) {
      console.error('Error getting feedback by session:', error);
      return [];
    }
  };

  const getAllFeedbacks = (): Feedback[] => {
    if (!db || !isReady) return [];

    try {
      const results = db.exec('SELECT * FROM feedback ORDER BY timestamp DESC');
      if (results.length === 0) return [];

      const feedbacks: Feedback[] = [];
      const columns = results[0].columns;
      const values = results[0].values;

      values.forEach(row => {
        const feedback: Feedback = {
          id: row[columns.indexOf('id')] as number,
          session_id: row[columns.indexOf('session_id')] as string,
          rating: row[columns.indexOf('rating')] as number,
          feedback_text: row[columns.indexOf('feedback_text')] as string,
          timestamp: row[columns.indexOf('timestamp')] as string
        };
        feedbacks.push(feedback);
      });

      return feedbacks;
    } catch (error) {
      console.error('Error getting all feedbacks:', error);
      return [];
    }
  };

  const exportAllData = (): { chatHistory: ChatRecord[], feedbacks: Feedback[], exportedAt: string } => {
    const chatHistory = getAllChatHistory();
    const feedbacks = getAllFeedbacks();
    
    return {
      chatHistory,
      feedbacks,
      exportedAt: new Date().toISOString()
    };
  };

  const syncToRemoteDatabase = async (serverUrl: string): Promise<{ success: boolean, message: string }> => {
    if (!db || !isReady) {
      return { success: false, message: 'Database not ready' };
    }

    try {
      const allData = exportAllData();
      
      const response = await fetch(serverUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(allData)
      });

      if (!response.ok) {
        throw new Error(`Server responded with status ${response.status}`);
      }

      const result = await response.json();
      return { 
        success: true, 
        message: result.message || 'Data synchronized successfully' 
      };
    } catch (error) {
      console.error('Error syncing to remote database:', error);
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Unknown error occurred' 
      };
    }
  };

  const getDataStats = (): { totalSessions: number, totalMessages: number, totalFeedbacks: number } => {
    const sessions = getSessionSummaries();
    const allHistory = getAllChatHistory();
    const feedbacks = getAllFeedbacks();
    
    return {
      totalSessions: sessions.length,
      totalMessages: allHistory.length,
      totalFeedbacks: feedbacks.length
    };
  };

  return {
    isReady,
    saveChatRecord,
    getChatHistory,
    getAllChatHistory,
    getSessionSummaries,
    clearChatHistory,
    clearSession,
    exportChatHistory,
    getMostRecentSessionId,
    saveFeedback,
    getFeedbackBySession,
    getAllFeedbacks,
    exportAllData,
    syncToRemoteDatabase,
    getDataStats
  };
}; 