-- Primeiro, limpar dados existentes que não têm user_id
DELETE FROM public.feedbacks WHERE user_id IS NULL;
DELETE FROM public.session_messages WHERE user_id IS NULL;
DELETE FROM public.sessions WHERE user_id IS NULL;

-- Remover políticas antigas que permitem acesso público
DROP POLICY IF EXISTS "Allow public access to feedbacks" ON public.feedbacks;
DROP POLICY IF EXISTS "Allow public access to session_messages" ON public.session_messages;
DROP POLICY IF EXISTS "Allow public access to sessions" ON public.sessions;

-- Tornar user_id obrigatório agora que não há dados NULL
ALTER TABLE public.feedbacks ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE public.session_messages ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE public.sessions ALTER COLUMN user_id SET NOT NULL;

-- Criar políticas RLS seguras para feedbacks
CREATE POLICY "Users can view their own feedback" 
ON public.feedbacks 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own feedback" 
ON public.feedbacks 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own feedback" 
ON public.feedbacks 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own feedback" 
ON public.feedbacks 
FOR DELETE 
USING (auth.uid() = user_id);

-- Criar políticas RLS seguras para session_messages
CREATE POLICY "Users can view their own session messages" 
ON public.session_messages 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own session messages" 
ON public.session_messages 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own session messages" 
ON public.session_messages 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own session messages" 
ON public.session_messages 
FOR DELETE 
USING (auth.uid() = user_id);

-- Criar políticas RLS seguras para sessions
CREATE POLICY "Users can view their own sessions" 
ON public.sessions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions" 
ON public.sessions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions" 
ON public.sessions 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions" 
ON public.sessions 
FOR DELETE 
USING (auth.uid() = user_id);