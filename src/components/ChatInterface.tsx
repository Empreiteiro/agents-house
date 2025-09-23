import { ChatSidebar } from '@/components/ChatSidebar';
import { ExampleCard } from "@/components/ExampleCard";
import { FeedbackForm } from "@/components/FeedbackForm";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLanguage } from "@/contexts/LanguageContext";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SidebarInset,
  SidebarProvider
} from "@/components/ui/sidebar";
import { useDatabase } from '@/hooks/useDatabase';
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';
import { v4 as uuidv4 } from 'uuid';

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
  const [showFeedback, setShowFeedback] = useState(false);
  
  // Hooks
  const { t, getExampleQuestions } = useLanguage();
  const { isReady: dbReady, saveChatRecord, getChatHistory, getMostRecentSessionId, getFeedbackBySession, saveBrowserSession } = useDatabase();

  // Generate or retrieve sessionId on component mount
  useEffect(() => {
    if (dbReady) {
      const initializeSession = async () => {
        // First check if there's already a session in localStorage (current conversation)
        let currentSessionId = localStorage.getItem('langflow_current_session_id');
        
        if (!currentSessionId) {
          // If no current session, try to get the most recent session or create a new one
          const recentSessionId = await getMostRecentSessionId();
          currentSessionId = recentSessionId || uuidv4();
          localStorage.setItem('langflow_current_session_id', currentSessionId);
        }
        
        setSessionId(currentSessionId);
        
        // Load messages for this session
        if (currentSessionId) {
          await loadsessionMessages(currentSessionId);
        }
      };
      
      initializeSession();
    }
  }, [dbReady]);

  const loadsessionMessages = async (sessionId: string) => {
    try {
      const chatHistory = await getChatHistory(sessionId);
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
      
      // Mark this session as belonging to this browser
      if (sessionId) {
        saveBrowserSession(sessionId);
      }
    } catch (error) {
      console.error('Error loading session messages:', error);
    }
  };

  const handleSessionSelect = async (newSessionId: string) => {
    setSessionId(newSessionId);
    localStorage.setItem('langflow_current_session_id', newSessionId);
    await loadsessionMessages(newSessionId);
    
    // Check if this session already has feedback
    const existingFeedback = await getFeedbackBySession(newSessionId);
    setShowFeedback(existingFeedback.length === 0); // Show feedback only if none exists
  };

  const handleNewSession = () => {
    const newSessionId = uuidv4();
    setSessionId(newSessionId);
    localStorage.setItem('langflow_current_session_id', newSessionId);
    setMessages([]);
    setShowFeedback(false); // Reset feedback for new session
  };

  // Show feedback after some messages are exchanged and there's no loading
  useEffect(() => {
    if (messages.length >= 2 && !isLoading && sessionId) {
      const checkFeedback = async () => {
        const existingFeedback = await getFeedbackBySession(sessionId);
        setShowFeedback(existingFeedback.length === 0);
      };
      checkFeedback();
    }
  }, [messages.length, isLoading, sessionId]);

  const handleFeedbackSubmitted = () => {
    setShowFeedback(false);
  };

  const callLangflowAPI = async (inputValue: string): Promise<string> => {
    console.log('🔧 Calling secure Langflow API via Edge Function');
    
    try {
      const { data, error } = await supabase.functions.invoke('langflow-chat', {
        body: {
          message: inputValue,
          sessionId: sessionId
        }
      });

      if (error) {
        console.error('❌ Edge Function error:', error);
        throw new Error(`Edge Function error: ${error.message}`);
      }

      console.log('📥 Edge Function response:', data);
      
      // Extract the response text from the simplified response
      if (data.message) {
        return data.message;
      } else if (data.outputs && data.outputs[0] && data.outputs[0].outputs && data.outputs[0].outputs[0]) {
        return data.outputs[0].outputs[0].messages[0].message || data.outputs[0].outputs[0].results?.message?.text || "No response from API";
      } else if (typeof data === 'string') {
        return data;
      } else {
        return JSON.stringify(data);
      }
    } catch (error) {
      console.error("❌ Error calling secure Langflow API:", error);
      throw error;
    }
  };

  const simulateTyping = (
    text: string,
    messageId: string,
    onComplete?: () => void
  ): void => {
    const words = text.split(' ');
    let currentText = '';
    let wordIndex = 0;

    const typeNextWord = () => {
      if (wordIndex < words.length) {
        currentText += (wordIndex > 0 ? ' ' : '') + words[wordIndex];
        
        setMessages(prev => prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, text: currentText }
            : msg
        ));
        
        wordIndex++;
        // Fast typing - 30ms between words
        setTimeout(typeNextWord, 30);
      } else {
        onComplete?.();
      }
    };

    typeNextWord();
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
        // Call Langflow API to get complete response
        const apiResponse = await callLangflowAPI(currentMessage);
        
        // Create initial assistant message with empty text
        const assistantMessageId = uuidv4();
        const assistantMessage: Message = {
          id: assistantMessageId,
          text: "",
          sender: 'assistant',
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, assistantMessage]);
        
        // Simulate typing effect with the complete response
        simulateTyping(apiResponse, assistantMessageId, () => {
          // Typing complete - save to database
          if (dbReady && sessionId) {
            saveChatRecord(currentMessage, apiResponse, sessionId)
              .then(() => {
                saveBrowserSession(sessionId);
                console.log('Chat record saved to database');
              })
              .catch(error => {
                console.error('Error saving chat record:', error);
              });
          }
          setIsLoading(false);
        });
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
            // Mark this session as belonging to this browser
            saveBrowserSession(sessionId);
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
    <SidebarProvider 
      defaultOpen
      style={{
        "--sidebar-width": "350px"
      } as React.CSSProperties}
    >
      <ChatSidebar
        currentSessionId={sessionId}
        onSessionSelect={handleSessionSelect}
        onNewSession={handleNewSession}
      />
      
      <SidebarInset>
        <div className="flex h-screen flex-col">
          {/* Fixed Header */}
          <header className="flex h-16 shrink-0 items-center justify-between px-4">
            <div></div>
            <LanguageSelector />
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
                        className="w-20 h-20 dark:hidden"
                      />
                      <img
                        src="/lovable-uploads/langflow-logo-white.png" 
                        alt="Langflow" 
                        className="w-20 h-20 hidden dark:block"
                      />
                    </div>
                    <h1 className="text-2xl font-semibold text-foreground mb-2">{t('appTitle')}</h1>
                    {sessionId && (
                      <p className="text-sm text-muted-foreground">
                        {t('appDescription')}
                      </p>
                    )}
                  </div>

                  {/* Example questions */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
                    {getExampleQuestions().map((question, index) => (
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
                                  ),
                                  // Custom code block component with syntax highlighting
                                  code: ({ className, children, ...props }) => {
                                    const match = /language-(\w+)/.exec(className || '');
                                    const language = match ? match[1] : '';
                                    
                                    return match ? (
                                      <SyntaxHighlighter
                                        style={oneDark}
                                        language={language}
                                        PreTag="div"
                                        className="rounded-md"
                                        showLineNumbers={false}
                                        wrapLines={true}
                                        customStyle={{
                                          margin: 0,
                                          borderRadius: '6px',
                                          fontSize: '14px'
                                        }}
                                      >
                                        {String(children).replace(/\n$/, '')}
                                      </SyntaxHighlighter>
                                    ) : (
                                      <code className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
                                        {children}
                                      </code>
                                    );
                                  }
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
                            <span>{t('thinking')}</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Feedback Form */}
                    {showFeedback && sessionId && !isLoading && (
                      <div className="mt-8">
                        <FeedbackForm 
                          sessionId={sessionId} 
                          onFeedbackSubmitted={handleFeedbackSubmitted}
                        />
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
                  placeholder={t('sendMessage')}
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
                      t('send')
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