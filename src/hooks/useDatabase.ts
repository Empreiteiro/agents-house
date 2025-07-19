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

      // Save to localStorage
      saveToLocalStorage(db);
      
      return true;
    } catch (error) {
      console.error('Error saving chat record:', error);
      return false;
    }
  };

  const getChatHistory = (sessionId?: string): ChatRecord[] => {
    if (!db || !isReady) return [];

    try {
      let query = 'SELECT * FROM chat_history';
      let params: string[] = [];

      if (sessionId) {
        query += ' WHERE session_id = ?';
        params = [sessionId];
      }

      query += ' ORDER BY timestamp ASC';

      const stmt = db.prepare(query);
      const records: ChatRecord[] = [];
      
      if (params.length > 0) {
        stmt.bind(params);
      }
      
      while (stmt.step()) {
        const row = stmt.getAsObject();
        records.push(row as ChatRecord);
      }
      
      stmt.free();
      return records;
    } catch (error) {
      console.error('Error getting chat history:', error);
      return [];
    }
  };

  const getAllChatHistory = (): ChatRecord[] => {
    if (!db || !isReady) return [];

    try {
      const stmt = db.prepare('SELECT * FROM chat_history ORDER BY timestamp DESC');
      const records: ChatRecord[] = [];
      
      while (stmt.step()) {
        const row = stmt.getAsObject();
        records.push(row as ChatRecord);
      }
      
      stmt.free();
      return records;
    } catch (error) {
      console.error('Error getting all chat history:', error);
      return [];
    }
  };

  const getSessionSummaries = (): SessionSummary[] => {
    if (!db || !isReady) return [];

    try {
      const stmt = db.prepare(`
        SELECT 
          session_id,
          MAX(timestamp) as last_timestamp,
          MIN(timestamp) as first_timestamp,
          COUNT(*) as message_count,
          (SELECT question FROM chat_history ch2 
           WHERE ch2.session_id = ch1.session_id 
           ORDER BY timestamp DESC LIMIT 1) as last_question
        FROM chat_history ch1 
        GROUP BY session_id 
        ORDER BY last_timestamp DESC
      `);
      
      const summaries: SessionSummary[] = [];
      
      while (stmt.step()) {
        const row = stmt.getAsObject();
        summaries.push(row as SessionSummary);
      }
      
      stmt.free();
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
    getAllFeedbacks
  };
}; 