import { api } from '@/lib/api';
import { useEffect, useState } from 'react';

interface ChatRecord {
  id?: string;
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
  id?: string;
  session_id: string;
  rating: number;
  feedback_text: string;
  timestamp: string;
}

export const useDatabase = () => {
  const [isReady, setIsReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [browserSessionId, setBrowserSessionId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    
    const initialize = async () => {
      try {
        console.log('🔐 Initializing database connection...');
        
        // Check health
        await api.health();
        
        // Get user ID from localStorage
        const storedUserId = localStorage.getItem('agent_user_id');
        if (storedUserId && mounted) {
          console.log('✅ Using existing user:', storedUserId);
          setUserId(storedUserId);
          setIsReady(true);
        } else {
          // User ID will be created on first API call
          if (mounted) {
            setIsReady(true);
          }
        }
      } catch (error) {
        console.error('❌ Error initializing database:', error);
        if (mounted) {
          setIsReady(true);
        }
      }
    };

    initialize();
  }, []);

  // Get sessions that belong to this browser only (using localStorage)
  const getBrowserSessions = (): string[] => {
    const sessions = localStorage.getItem('langflow_browser_sessions');
    return sessions ? JSON.parse(sessions) : [];
  };

  // Save session ID to browser's localStorage
  const saveBrowserSession = (sessionId: string): void => {
    const sessions = getBrowserSessions();
    if (!sessions.includes(sessionId)) {
      sessions.push(sessionId);
      localStorage.setItem('langflow_browser_sessions', JSON.stringify(sessions));
    }
  };

  // Ensure session exists in database
  const ensureSession = async (sessionId: string): Promise<void> => {
    try {
      await api.createSession(sessionId);
      console.log('✅ Session ensured:', sessionId);
    } catch (error) {
      console.error('❌ Error ensuring session:', error);
      throw error;
    }
  };

  const saveChatRecord = async (question: string, response: string, sessionId: string): Promise<boolean> => {
    if (!sessionId) {
      console.error('❌ Cannot save chat record: sessionId is required');
      return false;
    }

    console.log('💾 Attempting to save chat record...', { 
      sessionId, 
      questionLength: question.length,
      responseLength: response.length
    });
    
    try {
      // Ensure session exists
      console.log('🔄 Ensuring session exists...');
      await ensureSession(sessionId);

      // Save user message
      console.log('💬 Saving user message...');
      await api.saveMessage(sessionId, question, 'user');
      console.log('✅ User message saved');

      // Save agent response
      console.log('🤖 Saving agent response...');
      await api.saveMessage(sessionId, response, 'agent');
      console.log('✅ Agent response saved');

      // Save session ID to browser storage as backup
      saveBrowserSession(sessionId);

      console.log('✅ Chat record saved successfully');
      return true;
    } catch (error) {
      console.error('❌ Error saving chat record:', error);
      return false;
    }
  };

  const getChatHistory = async (sessionId: string): Promise<ChatRecord[]> => {
    try {
      console.log('📚 Getting chat history for session:', sessionId);
      const { messages } = await api.getMessages(sessionId);

      if (!messages || messages.length === 0) {
        console.log('📭 No messages found in API response');
        return [];
      }

      console.log('📚 Received', messages.length, 'messages from API');

      // Group messages into pairs (user question + agent response)
      // Messages are ordered by created_at, so we need to pair them correctly
      const records: ChatRecord[] = [];
      let currentUserMessage: any = null;

      for (const message of messages) {
        if (message.type === 'user') {
          // If we have a previous user message without a response, save it with empty response
          if (currentUserMessage) {
            records.push({
              id: currentUserMessage.id,
              timestamp: currentUserMessage.created_at,
              question: currentUserMessage.message,
              response: '',
              session_id: currentUserMessage.session_id
            });
          }
          currentUserMessage = message;
        } else if (message.type === 'agent' && currentUserMessage) {
          // Pair the agent response with the current user message
          records.push({
            id: currentUserMessage.id,
            timestamp: currentUserMessage.created_at,
            question: currentUserMessage.message,
            response: message.message,
            session_id: currentUserMessage.session_id
          });
          currentUserMessage = null;
        }
      }

      // If there's a user message without a response at the end, save it
      if (currentUserMessage) {
        records.push({
          id: currentUserMessage.id,
          timestamp: currentUserMessage.created_at,
          question: currentUserMessage.message,
          response: '',
          session_id: currentUserMessage.session_id
        });
      }

      console.log('📚 Grouped into', records.length, 'chat records');
      return records;
    } catch (error) {
      console.error('❌ Error getting chat history:', error);
      return [];
    }
  };

  const getAllChatHistory = async (): Promise<ChatRecord[]> => {
    try {
      const { sessions } = await api.getSessions();
      
      if (!sessions || sessions.length === 0) return [];

      // Get messages for all sessions
      const allRecords: ChatRecord[] = [];
      for (const session of sessions) {
        const records = await getChatHistory(session.session_id);
        allRecords.push(...records);
      }

      // Sort by timestamp descending
      allRecords.sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      return allRecords;
    } catch (error) {
      console.error('Error getting all chat history:', error);
      return [];
    }
  };

  const getSessionSummaries = async (): Promise<SessionSummary[]> => {
    try {
      console.log('📚 Getting session summaries...');
      const { sessions } = await api.getSessions();

      if (!sessions || sessions.length === 0) {
        console.log('📭 No sessions found');
        return [];
      }

      console.log('📚 Processing', sessions.length, 'sessions');
      const summaries: SessionSummary[] = sessions.map(session => ({
        session_id: session.session_id,
        last_timestamp: session.updated_at,
        message_count: Math.floor(session.message_count / 2), // Divide by 2 since we have user + agent pairs
        last_question: session.last_question || 'No messages',
        first_timestamp: session.created_at
      }));

      console.log('✅ Created', summaries.length, 'session summaries');
      return summaries;
    } catch (error) {
      console.error('❌ Error getting session summaries:', error);
      return [];
    }
  };

  const clearChatHistory = async (): Promise<boolean> => {
    try {
      await api.clearUserData();
      
      // Clear browser sessions from localStorage
      localStorage.removeItem('langflow_browser_sessions');

      return true;
    } catch (error) {
      console.error('Error clearing chat history:', error);
      return false;
    }
  };

  const clearSession = async (sessionId: string): Promise<boolean> => {
    try {
      await api.deleteSession(sessionId);

      // Remove from browser sessions
      const sessions = getBrowserSessions();
      const updatedSessions = sessions.filter(id => id !== sessionId);
      localStorage.setItem('langflow_browser_sessions', JSON.stringify(updatedSessions));

      return true;
    } catch (error) {
      console.error('Error clearing session:', error);
      return false;
    }
  };

  const exportChatHistory = async (): Promise<string> => {
    const history = await getAllChatHistory();
    return JSON.stringify(history, null, 2);
  };

  const getMostRecentSessionId = async (): Promise<string | null> => {
    const summaries = await getSessionSummaries();
    return summaries.length > 0 ? summaries[0].session_id : null;
  };

  const saveFeedback = async (sessionId: string, rating: number, feedbackText: string): Promise<boolean> => {
    try {
      // Ensure session exists
      await ensureSession(sessionId);

      await api.saveFeedback(sessionId, rating, feedbackText);

      return true;
    } catch (error) {
      console.error('Error saving feedback:', error);
      return false;
    }
  };

  const getFeedbackBySession = async (sessionId: string): Promise<Feedback[]> => {
    try {
      const { feedbacks } = await api.getFeedback(sessionId);

      return (feedbacks || []).map(f => ({
        id: f.id,
        session_id: f.session_id,
        rating: f.feedback_rate,
        feedback_text: f.feedback_text || '',
        timestamp: f.created_at
      }));
    } catch (error) {
      console.error('Error getting feedback by session:', error);
      return [];
    }
  };

  return {
    isReady,
    user: userId ? { id: userId } : null,
    browserSessionId,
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
    saveBrowserSession
  };
};

