import { useDatabase } from '@/hooks/useDatabase';
import { useEffect, useMemo, useState } from 'react';

const exampleQuestions = [
  "How do I install Langflow?",
  "How can I create a custom component?",
  "Are there any reported issues with the Google AI/Gemini component?",
  "How do I install custom packages on my Langflow Desktop on Windows?",
];

interface Suggestion {
  id: string;
  text: string;
  type: 'example' | 'history';
}

export const useSuggestions = (input: string, sessionId: string) => {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { getChatHistory, isReady } = useDatabase();

  // Debounced input processing
  const debouncedInput = useMemo(() => {
    const trimmed = input.trim().toLowerCase();
    return trimmed.length >= 2 ? trimmed : '';
  }, [input]);

  useEffect(() => {
    if (!debouncedInput || !isReady) {
      setSuggestions([]);
      return;
    }

    const getSuggestions = async () => {
      setIsLoading(true);
      try {
        // Get example suggestions (always show these first)
        const exampleSuggestions = exampleQuestions
          .filter(question => 
            question.toLowerCase().includes(debouncedInput) ||
            question.toLowerCase().startsWith(debouncedInput)
          )
          .slice(0, 3)
          .map((text, index) => ({
            id: `example-${index}`,
            text,
            type: 'example' as const
          }));

        // Get historical suggestions if we have a session
        let historySuggestions: Suggestion[] = [];
        if (sessionId) {
          try {
            const chatHistory = await getChatHistory(sessionId);
            const uniqueQuestions = new Set<string>();
            
            // Get unique questions that match the input
            chatHistory.forEach(record => {
              const question = record.question.toLowerCase();
              if ((question.includes(debouncedInput) || question.startsWith(debouncedInput)) &&
                  question !== debouncedInput) {
                uniqueQuestions.add(record.question);
              }
            });

            historySuggestions = Array.from(uniqueQuestions)
              .slice(0, 4)
              .map((text, index) => ({
                id: `history-${index}`,
                text,
                type: 'history' as const
              }));
          } catch (error) {
            console.error('Error fetching chat history for suggestions:', error);
          }
        }

        // Combine suggestions (examples first, then history)
        const allSuggestions = [...exampleSuggestions, ...historySuggestions].slice(0, 5);
        setSuggestions(allSuggestions);
      } catch (error) {
        console.error('Error getting suggestions:', error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    };

    // Debounce the suggestions call
    const timeoutId = setTimeout(getSuggestions, 300);
    return () => clearTimeout(timeoutId);
  }, [debouncedInput, sessionId, isReady, getChatHistory]);

  return { suggestions, isLoading };
};