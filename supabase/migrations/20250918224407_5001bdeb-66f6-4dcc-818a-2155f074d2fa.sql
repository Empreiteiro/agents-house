-- First, let's enable authentication and update the tables to support user-based access

-- Add user_id columns to existing tables (referencing auth.users)
ALTER TABLE public.sessions ADD COLUMN user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.session_messages ADD COLUMN user_id UUID REFERENCES auth.users(id);  
ALTER TABLE public.feedbacks ADD COLUMN user_id UUID REFERENCES auth.users(id);

-- Create indexes for better performance with user-based queries
CREATE INDEX idx_sessions_user_id ON public.sessions(user_id);
CREATE INDEX idx_session_messages_user_id ON public.session_messages(user_id);
CREATE INDEX idx_feedbacks_user_id ON public.feedbacks(user_id);

-- Drop the insecure public access policies
DROP POLICY "Allow public access to sessions" ON public.sessions;
DROP POLICY "Allow public access to session_messages" ON public.session_messages;
DROP POLICY "Allow public access to feedbacks" ON public.feedbacks;

-- Create secure RLS policies that restrict access to authenticated users' own data
CREATE POLICY "Users can view their own sessions" 
ON public.sessions FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions" 
ON public.sessions FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions" 
ON public.sessions FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions" 
ON public.sessions FOR DELETE 
USING (auth.uid() = user_id);

-- Session messages policies - users can only access their own messages
CREATE POLICY "Users can view their own session messages" 
ON public.session_messages FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own session messages" 
ON public.session_messages FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own session messages" 
ON public.session_messages FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own session messages" 
ON public.session_messages FOR DELETE 
USING (auth.uid() = user_id);

-- Feedback policies - users can only access their own feedback
CREATE POLICY "Users can view their own feedback" 
ON public.feedbacks FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own feedback" 
ON public.feedbacks FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own feedback" 
ON public.feedbacks FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own feedback" 
ON public.feedbacks FOR DELETE 
USING (auth.uid() = user_id);

-- Create a profiles table for additional user information
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) NOT NULL UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile" 
ON public.profiles FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = user_id);

-- Add trigger for profiles timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();