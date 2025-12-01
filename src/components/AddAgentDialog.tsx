import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Agent, useLangflowConfig } from '@/contexts/LangflowConfigContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { api } from '@/lib/api';
import { Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AddAgentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent?: Agent | null;
}

export const AddAgentDialog = ({ open, onOpenChange, agent }: AddAgentDialogProps) => {
  const { addAgent, updateAgent } = useLangflowConfig();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [description, setDescription] = useState('');
  const [exampleQuestions, setExampleQuestions] = useState<string[]>(['']);
  const [error, setError] = useState('');
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (agent) {
      setName(agent.name);
      setUrl(agent.url);
      setApiKey(agent.apiKey);
      setDescription(agent.description || '');
      setExampleQuestions(agent.exampleQuestions && agent.exampleQuestions.length > 0 
        ? agent.exampleQuestions 
        : ['']);
    } else {
      setName('');
      setUrl('');
      setApiKey('');
      setDescription('');
      setExampleQuestions(['']);
    }
    setError('');
  }, [agent, open]);

  const handleSave = () => {
    if (!name.trim() || !url.trim() || !apiKey.trim()) {
      setError(t('nameUrlApiKeyRequired'));
      return;
    }

    // Basic URL validation
    try {
      new URL(url);
    } catch {
      setError(t('invalidUrlFormat'));
      return;
    }

    // Filter out empty example questions
    const filteredQuestions = exampleQuestions.filter(q => q.trim() !== '');

    if (agent) {
      updateAgent(agent.id, { 
        name: name.trim(), 
        url: url.trim(), 
        apiKey: apiKey.trim(), 
        description: description.trim() || undefined,
        exampleQuestions: filteredQuestions.length > 0 ? filteredQuestions : undefined
      });
    } else {
      addAgent({ 
        name: name.trim(), 
        url: url.trim(), 
        apiKey: apiKey.trim(), 
        description: description.trim() || undefined,
        exampleQuestions: filteredQuestions.length > 0 ? filteredQuestions : undefined
      });
    }
    
    onOpenChange(false);
    setError('');
  };

  const handleTest = async () => {
    if (!url.trim() || !apiKey.trim()) {
      setError(t('urlApiKeyRequired'));
      return;
    }

    setTesting(true);
    setError('');

    try {
      // First check if backend is accessible
      try {
        await api.health();
      } catch (healthError) {
        setError(`Backend não está acessível. Certifique-se de que o servidor está rodando em ${import.meta.env.VITE_API_URL || 'http://localhost:3001'}`);
        setTesting(false);
        return;
      }

      // Use backend as proxy to avoid CORS issues
      await api.testConnection(url.trim(), apiKey.trim());
      setError('');
      alert(t('connectionSuccessful'));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      console.error('Test connection error:', err);
      setError(`${t('connectionError')}: ${errorMessage}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{agent ? t('editAgent') : t('addNewAgent')}</DialogTitle>
          <DialogDescription>
            {t('configureAgent')}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="agent-name">{t('agentName')}</Label>
            <Input
              id="agent-name"
              placeholder={t('agentNamePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {t('agentNameDescription')}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="agent-description">{t('description')}</Label>
            <Textarea
              id="agent-description"
              placeholder={t('descriptionPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="langflow-url">{t('langflowFlowUrl')}</Label>
            <Input
              id="langflow-url"
              placeholder={t('langflowUrlPlaceholder')}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {t('langflowUrlDescription')}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="langflow-api-key">{t('apiKey')}</Label>
            <Input
              id="langflow-api-key"
              type="password"
              placeholder={t('apiKeyPlaceholder')}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {t('apiKeyDescription')}
            </p>
          </div>
          <div className="space-y-2">
            <Label>{t('exampleQuestionsLabel')}</Label>
            <p className="text-xs text-muted-foreground mb-2">
              {t('exampleQuestionsDescription')}
            </p>
            <div className="space-y-2">
              {exampleQuestions.map((question, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    placeholder={t('exampleQuestionPlaceholder')}
                    value={question}
                    onChange={(e) => {
                      const newQuestions = [...exampleQuestions];
                      newQuestions[index] = e.target.value;
                      setExampleQuestions(newQuestions);
                    }}
                  />
                  {exampleQuestions.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        const newQuestions = exampleQuestions.filter((_, i) => i !== index);
                        setExampleQuestions(newQuestions.length > 0 ? newQuestions : ['']);
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setExampleQuestions([...exampleQuestions, ''])}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                {t('addExampleQuestion')}
              </Button>
            </div>
          </div>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t('cancel')}
            </Button>
            <Button variant="outline" onClick={handleTest} disabled={testing}>
              {testing ? t('testing') : t('testConnection')}
            </Button>
            <Button onClick={handleSave}>{t('save')}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

