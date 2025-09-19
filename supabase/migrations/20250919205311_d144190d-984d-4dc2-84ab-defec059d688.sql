-- Atualizar políticas RLS para usar autenticação segura em vez de acesso público

-- Remover políticas antigas que permitem acesso público
DROP POLICY IF EXISTS "Allow public access to feedbacks" ON public.feedbacks;
DROP POLICY IF EXISTS "Allow public access to session_messages" ON public.session_messages;
DROP POLICY IF EXISTS "Allow public access to sessions" ON public.sessions;

-- Criar novas políticas RLS seguras para feedbacks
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

-- Tornar user_id obrigatório onde necessário para garantir segurança
ALTER TABLE public.feedbacks ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE public.session_messages ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE public.sessions ALTER COLUMN user_id SET NOT NULL;