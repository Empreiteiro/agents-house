import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useDatabase } from '@/hooks/useDatabase';
import { Download, History, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatRecord {
  id?: string;
  timestamp: string;
  question: string;
  response: string;
  session_id: string;
}

interface ChatHistoryProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChatHistory = ({ isOpen, onClose }: ChatHistoryProps) => {
  const { getAllChatHistory, clearChatHistory, exportChatHistory, isReady } = useDatabase();
  const [history, setHistory] = useState<ChatRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && isReady) {
      loadHistory();
    }
  }, [isOpen, isReady]);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const records = await getAllChatHistory();
      setHistory(records);
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const jsonData = await exportChatHistory();
      const blob = new Blob([jsonData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `langflow_chat_history_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting history:', error);
      alert('Error exporting history. Please try again.');
    }
  };

  const handleClear = async () => {
    if (window.confirm('Are you sure you want to clear all chat history? This action cannot be undone.')) {
      try {
        const success = await clearChatHistory();
        if (success) {
          setHistory([]);
          alert('Chat history cleared successfully.');
        } else {
          alert('Error clearing chat history. Please try again.');
        }
      } catch (error) {
        console.error('Error clearing history:', error);
        alert('Error clearing chat history. Please try again.');
      }
    }
  };

  const formatTimestamp = (timestamp: string) => {
    try {
      return new Date(timestamp).toLocaleString();
    } catch {
      return timestamp;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-background rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5" />
            <h2 className="text-xl font-semibold">Chat History</h2>
            <span className="text-sm text-muted-foreground">
              ({history.length} records)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={history.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClear}
              disabled={history.length === 0}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Clear
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Loading history...</div>
            </div>
          ) : history.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center text-muted-foreground">
                <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No chat history found.</p>
                <p className="text-sm mt-2">Start a conversation to see your history here.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {history.map((record, index) => (
                <Card key={record.id || index} className="p-4">
                  <div className="space-y-4">
                    {/* Metadata */}
                    <div className="flex items-center justify-between text-xs text-muted-foreground border-b pb-2">
                      <span>Session: {record.session_id.slice(0, 8)}...</span>
                      <span>{formatTimestamp(record.timestamp)}</span>
                    </div>

                    {/* Question */}
                    <div>
                      <div className="flex justify-end">
                        <div className="bg-primary text-primary-foreground px-4 py-2 rounded-lg max-w-[80%]">
                          <p className="whitespace-pre-wrap">{record.question}</p>
                        </div>
                      </div>
                    </div>

                    {/* Response */}
                    <div>
                      <div className="flex justify-start">
                        <div className="bg-muted text-muted-foreground px-4 py-2 rounded-lg max-w-[80%]">
                          <div className="markdown-content">
                            <ReactMarkdown 
                              remarkPlugins={[remarkGfm]}
                              components={{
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
                              {record.response}
                            </ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}; 