import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ChatHistory } from "@/components/ChatHistory";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem
} from "@/components/ui/sidebar";
import { useDatabase } from '@/hooks/useDatabase';
import { Download, MessageCircle, MoreHorizontal, Plus, Trash2, Search } from 'lucide-react';
import { useEffect, useState } from 'react';


interface SessionSummary {
  session_id: string;
  last_timestamp: string;
  message_count: number;
  last_question: string;
  first_timestamp: string;
}

interface ChatSidebarProps {
  currentSessionId: string;
  onSessionSelect: (sessionId: string) => void;
  onNewSession: () => void;
}

export const ChatSidebar = ({ currentSessionId, onSessionSelect, onNewSession }: ChatSidebarProps) => {
  const { getSessionSummaries, clearSession, exportChatHistory, isReady } = useDatabase();
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (isReady) {
      loadSessions();
    }
  }, [isReady, currentSessionId]);

  const loadSessions = async () => {
    try {
      const sessionSummaries = await getSessionSummaries();
      setSessions(sessionSummaries);
    } catch (error) {
      console.error('Error loading sessions:', error);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (window.confirm('Are you sure you want to delete this conversation? This action cannot be undone.')) {
      try {
        const success = await clearSession(sessionId);
        if (success) {
          setSessions(prev => prev.filter(s => s.session_id !== sessionId));
          
          // If deleted session was current session, create new one
          if (sessionId === currentSessionId) {
            onNewSession();
          }
        } else {
          alert('Error deleting conversation. Please try again.');
        }
      } catch (error) {
        console.error('Error deleting session:', error);
        alert('Error deleting conversation. Please try again.');
      }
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

  const truncateText = (text: string, maxLength: number = 30) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const formatTimestamp = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - date.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        return 'Today';
      } else if (diffDays === 2) {
        return 'Yesterday';
      } else if (diffDays <= 7) {
        return `${diffDays - 1}d ago`;
      } else {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
    } catch {
      return timestamp.slice(0, 10);
    }
  };

  return (
    <Sidebar className="w-[350px]">
      <SidebarHeader>
        <div className="flex items-center px-4 h-16">
          <span className="font-semibold text-sidebar-foreground">Support Agent</span>
        </div>
      </SidebarHeader>

      <SidebarContent className="pt-4">
        <SidebarGroup>
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-sidebar-foreground/70" />
              <span className="text-sm font-medium text-sidebar-foreground/70">Chat</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5"
                onClick={() => setShowHistory(true)}
                title="Search chat history"
              >
                <Search className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5"
                onClick={handleExport}
                disabled={sessions.length === 0}
                title="Export chat history"
              >
                <Download className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5"
                onClick={onNewSession}
                title="New chat"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <SidebarGroupContent className="px-2 pt-2">
            <SidebarMenu>
              {sessions.map((session) => (
                <SidebarMenuItem key={session.session_id}>
                  <SidebarMenuButton
                    isActive={session.session_id === currentSessionId}
                    onClick={() => onSessionSelect(session.session_id)}
                    className="justify-start px-2 py-1.5 h-auto"
                  >
                    <div className="flex w-full flex-col items-start gap-1">
                      <div className="flex w-full items-center justify-between">
                        <span className="text-sm font-medium">
                          {truncateText(session.last_question)}
                        </span>
                        <span className="text-xs text-sidebar-foreground/50">
                          {formatTimestamp(session.last_timestamp)}
                        </span>
                      </div>
                      <div className="text-xs text-sidebar-foreground/70 w-full">
                        {session.message_count} messages
                      </div>
                    </div>
                  </SidebarMenuButton>
                  
                  <SidebarMenuAction>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          className="text-red-600 cursor-pointer"
                          onClick={() => handleDeleteSession(session.session_id)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Session
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </SidebarMenuAction>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>


      </SidebarContent>

      <SidebarFooter className="relative">
        <div className="absolute top-0 left-0 right-0 h-px bg-border"></div>
        <div className="flex flex-col gap-8 px-2 py-3 pt-6">
          <div className="mx-3">
            <ThemeToggle />
          </div>
          <div className="mx-3">
            <button
              onClick={() => window.open('https://www.langflow.org/', '_blank')}
              className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 flex items-center justify-center gap-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
            >
              <img 
                src="/lovable-uploads/2c513df2-54d7-43b1-9bd7-ff54bad5c224.png" 
                alt="Langflow" 
                className="w-4 h-4"
              />
              Built with Langflow
            </button>
          </div>
        </div>
      </SidebarFooter>

      {/* Chat History Modal */}
      <ChatHistory 
        isOpen={showHistory} 
        onClose={() => setShowHistory(false)} 
      />
    </Sidebar>
  );
};