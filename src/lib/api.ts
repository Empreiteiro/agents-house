// API client for backend communication

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Get or create user ID from localStorage
function getUserId(): string {
  let userId = localStorage.getItem('agent_user_id');
  if (!userId) {
    userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('agent_user_id', userId);
  }
  return userId;
}

// Helper function to mask API keys in strings
function maskApiKey(text: string): string {
  return text
    .replace(/x-api-key=[^&\s]*/gi, 'x-api-key=***')
    .replace(/api[_-]?key[=:][^&\s]*/gi, 'api-key=***')
    .replace(/apikey[=:][^&\s]*/gi, 'apikey=***')
    .replace(/x-langflow-api-key[=:][^&\s]*/gi, 'x-langflow-api-key=***');
}

async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const userId = getUserId();
  const url = `${API_BASE_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': userId,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: `HTTP ${response.status} ${response.statusText}` }));
      const errorMessage = error.error || `HTTP ${response.status}`;
      throw new Error(maskApiKey(errorMessage));
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error(`Não foi possível conectar ao servidor backend em ${API_BASE_URL}. Certifique-se de que o servidor está rodando.`);
    }
    if (error instanceof Error) {
      throw new Error(maskApiKey(error.message));
    }
    throw error;
  }
}

export const api = {
  // Health check
  health: () => apiRequest('/api/health'),

  // Sessions
  createSession: (sessionId: string) =>
    apiRequest('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),

  getSessions: () => apiRequest('/api/sessions'),

  deleteSession: (sessionId: string) =>
    apiRequest(`/api/sessions/${sessionId}`, {
      method: 'DELETE',
    }),

  // Messages
  saveMessage: (sessionId: string, message: string, type: 'user' | 'agent') =>
    apiRequest('/api/messages', {
      method: 'POST',
      body: JSON.stringify({ sessionId, message, type }),
    }),

  getMessages: (sessionId: string) =>
    apiRequest(`/api/sessions/${sessionId}/messages`),

  // Feedback
  saveFeedback: (sessionId: string, rating: number, feedbackText?: string) =>
    apiRequest('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ sessionId, rating, feedbackText }),
    }),

  getFeedback: (sessionId: string) =>
    apiRequest(`/api/sessions/${sessionId}/feedback`),

  getAllFeedbacks: () => apiRequest('/api/feedbacks'),

  // Dashboard
  getDashboardStats: (startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    const query = params.toString();
    return apiRequest(`/api/dashboard/stats${query ? `?${query}` : ''}`);
  },

  // Langflow chat
  chat: (message: string, sessionId: string, langflowUrl: string, langflowApiKey: string) =>
    apiRequest('/api/langflow/chat', {
      method: 'POST',
      headers: {
        'x-langflow-url': langflowUrl,
        'x-langflow-api-key': langflowApiKey,
      },
      body: JSON.stringify({ message, sessionId }),
    }),

  // Test Langflow connection
  testConnection: (langflowUrl: string, langflowApiKey: string) =>
    apiRequest('/api/langflow/chat', {
      method: 'POST',
      headers: {
        'x-langflow-url': langflowUrl,
        'x-langflow-api-key': langflowApiKey,
      },
      body: JSON.stringify({ message: 'test', sessionId: 'test-connection' }),
    }),

  // Clear all user data
  clearUserData: () =>
    apiRequest('/api/user/data', {
      method: 'DELETE',
    }),
};

