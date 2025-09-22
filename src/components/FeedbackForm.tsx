import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useDatabase } from '@/hooks/useDatabase';
import { useLanguage } from "@/contexts/LanguageContext";
import { Star } from 'lucide-react';
import { useState } from 'react';

interface FeedbackFormProps {
  sessionId: string;
  onFeedbackSubmitted?: () => void;
}

export const FeedbackForm = ({ sessionId, onFeedbackSubmitted }: FeedbackFormProps) => {
  const [rating, setRating] = useState<number>(0);
  const [feedbackText, setFeedbackText] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  
  const { saveFeedback } = useDatabase();
  const { t } = useLanguage();

  const getRatingLabel = (ratingValue: number): string => {
    switch(ratingValue) {
      case 1: return t('ratingPoor');
      case 2: return t('ratingAverage'); 
      case 3: return t('ratingGood');
      default: return '';
    }
  };

  const handleStarClick = (selectedRating: number) => {
    setRating(selectedRating);
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      alert(t('selectRating'));
      return;
    }

    setIsSubmitting(true);
    
    try {
      const success = await saveFeedback(sessionId, rating, feedbackText);
      
      if (success) {
        setIsSubmitted(true);
        onFeedbackSubmitted?.();
      } else {
        alert(t('errorSavingFeedback'));
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
      alert(t('errorSavingFeedback'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
        <p className="text-green-800 font-medium">{t('thankYouFeedback')}</p>
        <p className="text-green-600 text-sm mt-1">{t('ratingHelps')}</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
      <div className="text-center">
        <h3 className="font-medium text-slate-800 mb-2">{t('howWasExperience')}</h3>
        <p className="text-sm text-slate-600 mb-4">{t('rateConversation')}</p>
        
        {/* Rating Stars */}
        <div className="flex items-center justify-center gap-2 mb-2">
          {[1, 2, 3].map((star) => (
            <button
              key={star}
              onClick={() => handleStarClick(star)}
              className={`p-1 rounded transition-colors ${
                star <= rating 
                  ? 'text-yellow-500 hover:text-yellow-600' 
                  : 'text-slate-300 hover:text-slate-400'
              }`}
            >
              <Star 
                className="w-8 h-8" 
                fill={star <= rating ? 'currentColor' : 'none'}
              />
            </button>
          ))}
        </div>
        
        {/* Rating Label */}
        {rating > 0 && (
          <p className="text-sm font-medium text-slate-700">
            {getRatingLabel(rating)}
          </p>
        )}
      </div>

      {/* Feedback Text - Only show after rating is selected */}
      {rating > 0 && (
        <>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {t('feedbackOptional')}
            </label>
            <Textarea
              placeholder={t('feedbackPlaceholder')}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              className="min-h-[80px] resize-none"
              maxLength={500}
            />
            <p className="text-xs text-slate-500 mt-1">
              {feedbackText.length}/500 {t('characters')}
            </p>
          </div>

          {/* Submit Button - Only show after rating is selected */}
          <div className="flex justify-end">
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSubmitting ? t('submitting') : t('submitRating')}
            </Button>
          </div>
        </>
      )}
    </div>
  );
};