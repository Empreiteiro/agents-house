import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/contexts/LanguageContext";
import { useLangflowConfig } from "@/contexts/LangflowConfigContext";
import { useDatabase } from "@/hooks/useDatabase";
import { api } from "@/lib/api";
import { ArrowLeft, BarChart3, MessageSquare, Star, TrendingUp, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

interface DashboardStats {
  totalSessions: number;
  totalMessages: number;
  totalFeedbacks: number;
  averageMessagesPerSession: number;
  sessionsByDay: Array<{ date: string; count: number }>;
  recentSessions: Array<{
    session_id: string;
    created_at: string;
    updated_at: string;
    message_count: number;
    last_question: string | null;
  }>;
}

const DashboardPage = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { isReady } = useDatabase();
  const { agents } = useLangflowConfig();
  const [selectedAgent, setSelectedAgent] = useState<string>("all");
  const [dateRange, setDateRange] = useState<string>("30");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isReady) {
      loadStats();
    }
  }, [isReady, dateRange]);

  const loadStats = async () => {
    try {
      setIsLoading(true);
      
      let startDate: string | undefined;
      const endDate = new Date().toISOString();
      
      if (dateRange !== "all") {
        const days = parseInt(dateRange);
        const start = new Date();
        start.setDate(start.getDate() - days);
        startDate = start.toISOString();
      }

      const { stats: statsData } = await api.getDashboardStats(startDate, endDate);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const formatFullDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        year: 'numeric',
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
            <p className="text-muted-foreground">
              Analytics and insights for your conversations
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate('/')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Agents
          </Button>
        </div>

        {/* Filters */}
        <div className="flex gap-4 mb-8">
          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">Agent</label>
            <Select value={selectedAgent} onValueChange={setSelectedAgent}>
              <SelectTrigger>
                <SelectValue placeholder="Select agent" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Agents</SelectItem>
                {agents.map((agent) => (
                  <SelectItem key={agent.id} value={agent.id}>
                    {agent.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">Date Range</label>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger>
                <SelectValue placeholder="Select date range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="all">All time</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Total Conversations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats.totalSessions}</div>
                  <CardDescription className="mt-1">
                    Active sessions
                  </CardDescription>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Total Messages
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats.totalMessages}</div>
                  <CardDescription className="mt-1">
                    {stats.averageMessagesPerSession.toFixed(1)} avg per conversation
                  </CardDescription>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Star className="h-4 w-4" />
                    Total Feedbacks
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats.totalFeedbacks}</div>
                  <CardDescription className="mt-1">
                    User ratings received
                  </CardDescription>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Avg Messages
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats.averageMessagesPerSession.toFixed(1)}</div>
                  <CardDescription className="mt-1">
                    Per conversation
                  </CardDescription>
                </CardContent>
              </Card>
            </div>

            {/* Charts and Recent Sessions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Sessions by Day */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Conversations by Day
                  </CardTitle>
                  <CardDescription>
                    Last 30 days activity
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {stats.sessionsByDay.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No data available
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {stats.sessionsByDay.slice(0, 10).map((day, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <span className="text-sm">{formatDate(day.date)}</span>
                          <div className="flex items-center gap-2 flex-1 mx-4">
                            <div className="flex-1 bg-muted rounded-full h-2">
                              <div
                                className="bg-primary h-2 rounded-full"
                                style={{
                                  width: `${(day.count / Math.max(...stats.sessionsByDay.map(d => d.count))) * 100}%`
                                }}
                              />
                            </div>
                          </div>
                          <span className="text-sm font-medium w-8 text-right">{day.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Recent Sessions */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Conversations</CardTitle>
                  <CardDescription>
                    Latest activity
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {stats.recentSessions.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No conversations yet
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {stats.recentSessions.map((session) => (
                        <div key={session.session_id} className="border-b last:border-0 pb-4 last:pb-0">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              {session.last_question && (
                                <p className="text-sm font-medium mb-1 line-clamp-2">
                                  {session.last_question.length > 60
                                    ? `${session.last_question.substring(0, 60)}...`
                                    : session.last_question}
                                </p>
                              )}
                              <p className="text-xs text-muted-foreground">
                                {Math.floor(session.message_count / 2)} messages
                              </p>
                            </div>
                            <p className="text-xs text-muted-foreground ml-4">
                              {formatFullDate(session.updated_at)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;

