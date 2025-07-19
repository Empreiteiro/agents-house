import { ChatSidebar } from '@/components/ChatSidebar';
import { ExampleCard } from "@/components/ExampleCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useDatabase } from '@/hooks/useDatabase';
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { v4 as uuidv4 } from 'uuid';

const exampleQuestions = [
  "How do I install Langflow?",
  "How can I create a custom component?",
  "Are there any reported issues with the Google AI/Gemini component?",
  "How do I install custom packages on my Langflow Desktop on Windows?",
];

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'assistant';
  timestamp: Date;
}

export const ChatInterface = () => {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  
  // Database hook
  const { isReady: dbReady, saveChatRecord, getChatHistory, getMostRecentSessionId } = useDatabase();

  // Generate or retrieve sessionId on component mount
  useEffect(() => {
    if (dbReady) {
      // Try to get the most recent session or create a new one
      const recentSessionId = getMostRecentSessionId();
      let currentSessionId = localStorage.getItem('langflow_current_session_id');
      
      if (!currentSessionId || (recentSessionId && currentSessionId !== recentSessionId)) {
        // Use most recent session or create new one
        currentSessionId = recentSessionId || uuidv4();
        localStorage.setItem('langflow_current_session_id', currentSessionId);
      }
      
      setSessionId(currentSessionId);
      
      // Load messages for this session
      if (currentSessionId) {
        loadSessionMessages(currentSessionId);
      }
    }
  }, [dbReady]);

  const loadSessionMessages = (sessionId: string) => {
    try {
      const chatHistory = getChatHistory(sessionId);
      const loadedMessages: Message[] = chatHistory.map((record, index) => ([
        {
          id: `user-${record.id || index}`,
          text: record.question,
          sender: 'user' as const,
          timestamp: new Date(record.timestamp)
        },
        {
          id: `assistant-${record.id || index}`,
          text: record.response,
          sender: 'assistant' as const,
          timestamp: new Date(record.timestamp)
        }
      ])).flat();
      
      setMessages(loadedMessages);
    } catch (error) {
      console.error('Error loading session messages:', error);
    }
  };

  const handleSessionSelect = (newSessionId: string) => {
    setSessionId(newSessionId);
    localStorage.setItem('langflow_current_session_id', newSessionId);
    loadSessionMessages(newSessionId);
  };

  const handleNewSession = () => {
    const newSessionId = uuidv4();
    setSessionId(newSessionId);
    localStorage.setItem('langflow_current_session_id', newSessionId);
    setMessages([]);
  };

  const callLangflowAPI = async (inputValue: string): Promise<string> => {
    const apiKey = import.meta.env.VITE_LANGFLOW_API_KEY;
    const url = "http://34.121.141.105:7860/api/v1/run/7313c9ad-eb5e-439b-ba01-3dbc56210383";
    
    if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
      throw new Error('API key not configured. Please set VITE_LANGFLOW_API_KEY in your .env file.');
    }

    const payload = {
      output_type: "chat",
      input_type: "chat",
      input_value: inputValue,
      session_id: sessionId
    };

    const headers = {
      "x-api-key": apiKey,
      "Content-Type": "application/json"
    };

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }

      const data = await response.json();
      
      // Extract the response text from the Langflow API response
      // The structure might vary, so we'll handle different possible formats
      if (data.outputs && data.outputs[0] && data.outputs[0].outputs && data.outputs[0].outputs[0]) {
        return data.outputs[0].outputs[0].messages[0].message || data.outputs[0].outputs[0].results?.message?.text || "No response from API";
      } else if (data.message) {
        return data.message;
      } else if (typeof data === 'string') {
        return data;
      } else {
        return JSON.stringify(data);
      }
    } catch (error) {
      console.error("Error calling Langflow API:", error);
      throw error;
    }
  };

  const handleSend = async () => {
    if (message.trim() && !isLoading) {
      const userMessage: Message = {
        id: uuidv4(),
        text: message.trim(),
        sender: 'user',
        timestamp: new Date()
      };

      // Add user message to chat
      setMessages(prev => [...prev, userMessage]);
      const currentMessage = message.trim();
      setMessage("");
      setIsLoading(true);

      try {
        // Call Langflow API
        const apiResponse = await callLangflowAPI(currentMessage);
        
        // Add assistant response to chat
        const assistantMessage: Message = {
          id: uuidv4(),
          text: apiResponse,
          sender: 'assistant',
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, assistantMessage]);

        // Save to database if ready
        if (dbReady && sessionId) {
          try {
            await saveChatRecord(currentMessage, apiResponse, sessionId);
            console.log('Chat record saved to database');
          } catch (error) {
            console.error('Error saving chat record:', error);
          }
        }
      } catch (error) {
        // Add error message to chat
        const errorMessage: Message = {
          id: uuidv4(),
          text: error instanceof Error ? error.message : "An error occurred while processing your request.",
          sender: 'assistant',
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, errorMessage]);

        // Save error to database if ready
        if (dbReady && sessionId) {
          try {
            await saveChatRecord(currentMessage, errorMessage.text, sessionId);
            console.log('Error chat record saved to database');
          } catch (dbError) {
            console.error('Error saving error chat record:', dbError);
          }
        }
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleExampleClick = (question: string) => {
    setMessage(question);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <SidebarProvider defaultOpen>
      <ChatSidebar
        currentSessionId={sessionId}
        onSessionSelect={handleSessionSelect}
        onNewSession={handleNewSession}
      />
      
      <SidebarInset>
        <div className="flex h-screen flex-col">
          {/* Fixed Header */}
          <header className="flex h-16 shrink-0 items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <h1 className="text-sm font-medium text-muted-foreground">
              {sessionId ? `Session: ${sessionId}` : 'Langflow Support Agent'}
            </h1>
          </header>

          {/* Scrollable Content Area */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-4xl mx-auto w-full px-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center min-h-full py-12">
                  {/* Logo and title */}
                  <div className="text-center mb-12">
                    <div className="flex justify-center mb-2">
                      <img
                        src="/lovable-uploads/2c513df2-54d7-43b1-9bd7-ff54bad5c224.png" 
                        alt="Langflow" 
                        className="w-20 h-20"
                      />
                    </div>
                    <h1 className="text-2xl font-semibold text-foreground mb-2">Langflow Support Agent</h1>
                    {sessionId && (
                      <p className="text-sm text-muted-foreground">
                        Continue your conversation or start a new one
                      </p>
                    )}
                  </div>

                  {/* Example questions */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
                    {exampleQuestions.map((question, index) => (
                      <ExampleCard
                        key={index}
                        question={question}
                        onClick={handleExampleClick}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                /* Chat messages */
                <div className="py-8">
                  <div className="space-y-6">
                    {messages.map((msg) => (
                      <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-3xl px-4 py-3 rounded-lg ${
                          msg.sender === 'user' 
                            ? 'bg-primary text-primary-foreground' 
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          {msg.sender === 'assistant' ? (
                            <div className="markdown-content">
                              <ReactMarkdown 
                                remarkPlugins={[remarkGfm]}
                                components={{
                                  // Custom link component to open in new tab
                                  a: ({ href, children, ...props }) => (
                                    <a 
                                      href={href} 
                                      target="_blank" 
                                      rel="noopener noreferrer" 
                                      {...props}
                                    >
                                      {children}
                                    </a>
                                  )
                                }}
                              >
                                {msg.text}
                              </ReactMarkdown>
                            </div>
                          ) : (
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                          )}
                          <span className="text-xs opacity-70 mt-1 block">
                            {msg.timestamp.toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="bg-muted text-muted-foreground px-4 py-3 rounded-lg">
                          <div className="flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Thinking...</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Fixed Input Area */}
          <div className="shrink-0 bg-background px-4 py-4">
            <div className="max-w-4xl mx-auto">
              <div className="relative flex items-center bg-chat-input border border-chat-input-border rounded-lg p-3">
                <Input
                  placeholder="Send a message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isLoading}
                  className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-base"
                />
                <div className="flex items-center ml-2">
                  <Button 
                    onClick={handleSend}
                    disabled={!message.trim() || isLoading}
                    size="sm"
                    className="bg-primary text-primary-foreground hover:bg-primary/90 px-4"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      "Send"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
};