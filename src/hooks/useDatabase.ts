import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';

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
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Get current user and listen for auth changes
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      setIsReady(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        setIsReady(true);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Ensure session exists in database (now requires authentication)
  const ensureSession = async (sessionId: string): Promise<void> => {
    if (!user) {
      throw new Error('User must be authenticated');
    }

    try {
      const { data: existingSession } = await supabase
        .from('sessions')
        .select('session_id')
        .eq('session_id', sessionId)
        .eq('user_id', user.id)
        .single();

      if (!existingSession) {
        const { error } = await supabase
          .from('sessions')
          .insert({ 
            session_id: sessionId,
            user_id: user.id
          });

        if (error) {
          console.error('Error creating session:', error);
          throw error;
        }
      }
    } catch (error: any) {
      if (error.code === 'PGRST116') {
        // Session doesn't exist, create it
        const { error: insertError } = await supabase
          .from('sessions')
          .insert({ 
            session_id: sessionId,
            user_id: user.id
          });

        if (insertError) {
          console.error('Error creating session:', insertError);
          throw insertError;
        }
      } else {
        throw error;
      }
    }
  };

  const saveChatRecord = async (question: string, response: string, sessionId: string): Promise<boolean> => {
    if (!user) {
      console.error('User must be authenticated to save chat records');
      return false;
    }

    try {
      // Ensure session exists
      await ensureSession(sessionId);

      // Save user message
      const { error: userError } = await supabase
        .from('session_messages')
        .insert({
          session_id: sessionId,
          message: question,
          type: 'user',
          user_id: user.id
        });

      if (userError) {
        console.error('Error saving user message:', userError);
        return false;
      }

      // Save agent response
      const { error: agentError } = await supabase
        .from('session_messages')
        .insert({
          session_id: sessionId,
          message: response,
          type: 'agent',
          user_id: user.id
        });

      if (agentError) {
        console.error('Error saving agent message:', agentError);
        return false;
      }

      // Update session timestamp
      const { error: updateError } = await supabase
        .from('sessions')
        .update({ updated_at: new Date().toISOString() })
        .eq('session_id', sessionId)
        .eq('user_id', user.id);

      if (updateError) {
        console.error('Error updating session timestamp:', updateError);
      }

      return true;
    } catch (error) {
      console.error('Error saving chat record:', error);
      return false;
    }
  };

  const getChatHistory = async (sessionId: string): Promise<ChatRecord[]> => {
    if (!user) {
      return [];
    }

    try {
      const { data: messages, error } = await supabase
        .from('session_messages')
        .select('*')
        .eq('session_id', sessionId)
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error getting chat history:', error);
        return [];
      }

      if (!messages || messages.length === 0) return [];

      // Group messages into pairs (user question + agent response)
      const records: ChatRecord[] = [];
      for (let i = 0; i < messages.length; i += 2) {
        const userMessage = messages[i];
        const agentMessage = messages[i + 1];

        if (userMessage && agentMessage && userMessage.type === 'user' && agentMessage.type === 'agent') {
          records.push({
            id: userMessage.id,
            timestamp: userMessage.created_at,
            question: userMessage.message,
            response: agentMessage.message,
            session_id: userMessage.session_id
          });
        }
      }

      return records;
    } catch (error) {
      console.error('Error getting chat history:', error);
      return [];
    }
  };

  const getAllChatHistory = async (): Promise<ChatRecord[]> => {
    if (!user) {
      return [];
    }

    try {
      const { data: messages, error } = await supabase
        .from('session_messages')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error getting all chat history:', error);
        return [];
      }

      if (!messages || messages.length === 0) return [];

      // Group messages by session and create records
      const sessionGroups: { [key: string]: any[] } = {};
      messages.forEach(message => {
        if (!sessionGroups[message.session_id]) {
          sessionGroups[message.session_id] = [];
        }
        sessionGroups[message.session_id].push(message);
      });

      const records: ChatRecord[] = [];
      Object.values(sessionGroups).forEach(sessionMessages => {
        sessionMessages.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        
        for (let i = 0; i < sessionMessages.length; i += 2) {
          const userMessage = sessionMessages[i];
          const agentMessage = sessionMessages[i + 1];

          if (userMessage && agentMessage && userMessage.type === 'user' && agentMessage.type === 'agent') {
            records.push({
              id: userMessage.id,
              timestamp: userMessage.created_at,
              question: userMessage.message,
              response: agentMessage.message,
              session_id: userMessage.session_id
            });
          }
        }
      });

      return records;
    } catch (error) {
      console.error('Error getting all chat history:', error);
      return [];
    }
  };

  const getSessionSummaries = async (): Promise<SessionSummary[]> => {
    if (!user) {
      return [];
    }

    try {
      const { data: sessions, error } = await supabase
        .from('sessions')
        .select(`
          session_id,
          created_at,
          updated_at,
          session_messages (
            message,
            type,
            created_at
          )
        `)
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('Error getting session summaries:', error);
        return [];
      }

      if (!sessions || sessions.length === 0) return [];

      const summaries: SessionSummary[] = sessions.map(session => {
        const messages = session.session_messages || [];
        const userMessages = messages.filter((m: any) => m.type === 'user');
        const lastUserMessage = userMessages[userMessages.length - 1];
        
        return {
          session_id: session.session_id,
          last_timestamp: session.updated_at,
          message_count: Math.floor(messages.length / 2), // Divide by 2 since we have user + agent pairs
          last_question: lastUserMessage?.message || 'No messages',
          first_timestamp: session.created_at
        };
      });

      return summaries;
    } catch (error) {
      console.error('Error getting session summaries:', error);
      return [];
    }
  };

  const clearChatHistory = async (): Promise<boolean> => {
    if (!user) {
      return false;
    }

    try {
      const { error: messagesError } = await supabase
        .from('session_messages')
        .delete()
        .eq('user_id', user.id);

      const { error: feedbacksError } = await supabase
        .from('feedbacks')
        .delete()
        .eq('user_id', user.id);

      const { error: sessionsError } = await supabase
        .from('sessions')
        .delete()
        .eq('user_id', user.id);

      if (messagesError || feedbacksError || sessionsError) {
        console.error('Error clearing data:', { messagesError, feedbacksError, sessionsError });
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error clearing chat history:', error);
      return false;
    }
  };

  const clearSession = async (sessionId: string): Promise<boolean> => {
    if (!user) {
      return false;
    }

    try {
      const { error } = await supabase
        .from('sessions')
        .delete()
        .eq('session_id', sessionId)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error clearing session:', error);
        return false;
      }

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
    if (!user) {
      console.error('User must be authenticated to save feedback');
      return false;
    }

    try {
      // Ensure session exists
      await ensureSession(sessionId);

      const { error } = await supabase
        .from('feedbacks')
        .insert({
          session_id: sessionId,
          feedback_rate: rating,
          feedback_text: feedbackText,
          user_id: user.id
        });

      if (error) {
        console.error('Error saving feedback:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error saving feedback:', error);
      return false;
    }
  };

  const getFeedbackBySession = async (sessionId: string): Promise<Feedback[]> => {
    if (!user) {
      return [];
    }

    try {
      const { data: feedbacks, error } = await supabase
        .from('feedbacks')
        .select('*')
        .eq('session_id', sessionId)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error getting feedback by session:', error);
        return [];
      }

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

  const getAllFeedbacks = async (): Promise<Feedback[]> => {
    if (!user) {
      return [];
    }

    try {
      const { data: feedbacks, error } = await supabase
        .from('feedbacks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error getting all feedbacks:', error);
        return [];
      }

      return (feedbacks || []).map(f => ({
        id: f.id,
        session_id: f.session_id,
        rating: f.feedback_rate,
        feedback_text: f.feedback_text || '',
        timestamp: f.created_at
      }));
    } catch (error) {
      console.error('Error getting all feedbacks:', error);
      return [];
    }
  };

  const exportAllData = async (): Promise<{ chatHistory: ChatRecord[], feedbacks: Feedback[], exportedAt: string }> => {
    const chatHistory = await getAllChatHistory();
    const feedbacks = await getAllFeedbacks();
    
    return {
      chatHistory,
      feedbacks,
      exportedAt: new Date().toISOString()
    };
  };

  return {
    isReady,
    user,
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
    exportAllData
  };
};