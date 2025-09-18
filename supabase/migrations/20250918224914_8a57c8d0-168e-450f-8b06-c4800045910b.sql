-- Temporarily disable authentication requirements and allow public access
-- Update RLS policies to allow public access again (but keep user_id for future use)

-- Drop the current user-specific policies
DROP POLICY "Users can view their own sessions" ON public.sessions;
DROP POLICY "Users can create their own sessions" ON public.sessions;
DROP POLICY "Users can update their own sessions" ON public.sessions;
DROP POLICY "Users can delete their own sessions" ON public.sessions;

DROP POLICY "Users can view their own session messages" ON public.session_messages;
DROP POLICY "Users can create their own session messages" ON public.session_messages;
DROP POLICY "Users can update their own session messages" ON public.session_messages;
DROP POLICY "Users can delete their own session messages" ON public.session_messages;

DROP POLICY "Users can view their own feedback" ON public.feedbacks;
DROP POLICY "Users can create their own feedback" ON public.feedbacks;
DROP POLICY "Users can update their own feedback" ON public.feedbacks;
DROP POLICY "Users can delete their own feedback" ON public.feedbacks;

-- Create public access policies (temporary)
CREATE POLICY "Allow public access to sessions" 
ON public.sessions FOR ALL 
USING (true);

CREATE POLICY "Allow public access to session_messages" 
ON public.session_messages FOR ALL 
USING (true);

CREATE POLICY "Allow public access to feedbacks" 
ON public.feedbacks FOR ALL 
USING (true);

-- Make user_id columns nullable for now (so we can store data without authentication)
ALTER TABLE public.sessions ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.session_messages ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.feedbacks ALTER COLUMN user_id DROP NOT NULL;