import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SettingsDialogProps {
  onSettingsChange?: (url: string, apiKey: string) => void;
}

export const SettingsDialog = ({ onSettingsChange }: SettingsDialogProps) => {
  const [langflowUrl, setLangflowUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Load saved settings from localStorage
    const savedUrl = localStorage.getItem('langflow_url');
    const savedApiKey = localStorage.getItem('langflow_api_key');
    
    if (savedUrl) setLangflowUrl(savedUrl);
    if (savedApiKey) setApiKey(savedApiKey);
  }, []);

  const handleSave = () => {
    if (!langflowUrl.trim()) {
      toast({
        title: "URL obrigatória",
        description: "Por favor, insira a URL do Langflow",
        variant: "destructive",
      });
      return;
    }

    if (!apiKey.trim()) {
      toast({
        title: "API Key obrigatória", 
        description: "Por favor, insira a API Key",
        variant: "destructive",
      });
      return;
    }

    // Save to localStorage
    localStorage.setItem('langflow_url', langflowUrl.trim());
    localStorage.setItem('langflow_api_key', apiKey.trim());

    // Notify parent component
    if (onSettingsChange) {
      onSettingsChange(langflowUrl.trim(), apiKey.trim());
    }

    toast({
      title: "Configurações salvas",
      description: "URL e API Key foram atualizadas com sucesso",
    });

    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Settings className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Configurações do Langflow</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="langflow-url">URL do Langflow</Label>
            <Input
              id="langflow-url"
              value={langflowUrl}
              onChange={(e) => setLangflowUrl(e.target.value)}
              placeholder="http://localhost:7860/api/v1/run/flow-id"
              className="col-span-3"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="api-key">API Key</Label>
            <Input
              id="api-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Sua API Key do Langflow"
              className="col-span-3"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave}>
            Salvar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};