import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { useDatabase } from "@/hooks/useDatabase";
import { api } from "@/lib/api";
import { ArrowLeft, MessageSquare, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

interface Feedback {
  id: string;
  session_id: string;
  feedback_rate: number;
  feedback_text: string | null;
  created_at: string;
  last_question?: string;
}

const FeedbacksPage = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { isReady } = useDatabase();
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    average: 0,
    poor: 0,
    average_rating: 0,
    good: 0
  });

  useEffect(() => {
    if (isReady) {
      loadFeedbacks();
    }
  }, [isReady]);

  const loadFeedbacks = async () => {
    try {
      setIsLoading(true);
      const { feedbacks: feedbacksData } = await api.getAllFeedbacks();
      setFeedbacks(feedbacksData || []);
      
      // Calculate statistics
      if (feedbacksData && feedbacksData.length > 0) {
        const total = feedbacksData.length;
        const poor = feedbacksData.filter((f: Feedback) => f.feedback_rate === 1).length;
        const average_rating = feedbacksData.filter((f: Feedback) => f.feedback_rate === 2).length;
        const good = feedbacksData.filter((f: Feedback) => f.feedback_rate === 3).length;
        const average = feedbacksData.reduce((sum: number, f: Feedback) => sum + f.feedback_rate, 0) / total;
        
        setStats({
          total,
          average: Math.round(average * 10) / 10,
          poor,
          average_rating,
          good
        });
      }
    } catch (error) {
      console.error('Error loading feedbacks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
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

  const getRatingLabel = (rating: number): string => {
    switch(rating) {
      case 1: return t('ratingPoor');
      case 2: return t('ratingAverage');
      case 3: return t('ratingGood');
      default: return '';
    }
  };

  const getRatingColor = (rating: number): string => {
    switch(rating) {
      case 1: return 'text-red-600';
      case 2: return 'text-yellow-600';
      case 3: return 'text-green-600';
      default: return '';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading feedbacks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Feedbacks</h1>
            <p className="text-muted-foreground">
              View and analyze all conversation feedbacks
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

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Feedbacks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Average Rating
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center gap-2">
                {stats.average.toFixed(1)}
                <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Positive (3 stars)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.good}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Negative (1 star)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.poor}</div>
            </CardContent>
          </Card>
        </div>

        {/* Feedbacks List */}
        {feedbacks.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No feedbacks yet</h3>
              <p className="text-muted-foreground">
                Feedbacks will appear here once users rate their conversations.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {feedbacks.map((feedback) => (
              <Card key={feedback.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className={`flex items-center gap-1 ${getRatingColor(feedback.feedback_rate)}`}>
                          {[1, 2, 3].map((star) => (
                            <Star
                              key={star}
                              className={`h-5 w-5 ${
                                star <= feedback.feedback_rate
                                  ? 'fill-current'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className={`font-semibold ${getRatingColor(feedback.feedback_rate)}`}>
                          {getRatingLabel(feedback.feedback_rate)}
                        </span>
                      </div>
                      {feedback.last_question && (
                        <CardDescription className="flex items-center gap-2 mt-2">
                          <MessageSquare className="h-4 w-4" />
                          {feedback.last_question.length > 100
                            ? `${feedback.last_question.substring(0, 100)}...`
                            : feedback.last_question}
                        </CardDescription>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {formatDate(feedback.created_at)}
                    </div>
                  </div>
                </CardHeader>
                {feedback.feedback_text && (
                  <CardContent>
                    <div className="bg-muted rounded-lg p-4">
                      <p className="text-sm whitespace-pre-wrap">{feedback.feedback_text}</p>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedbacksPage;

