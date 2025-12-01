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
import { useLangflowConfig } from '@/contexts/LangflowConfigContext';
import { useState } from 'react';

interface LangflowConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const LangflowConfigDialog = ({ open, onOpenChange }: LangflowConfigDialogProps) => {
  const { config, setConfig } = useLangflowConfig();
  const [url, setUrl] = useState(config?.url || '');
  const [apiKey, setApiKey] = useState(config?.apiKey || '');
  const [error, setError] = useState('');
  const [testing, setTesting] = useState(false);

  const handleSave = () => {
    if (!url.trim() || !apiKey.trim()) {
      setError('Both URL and API Key are required');
      return;
    }

    // Basic URL validation
    try {
      new URL(url);
    } catch {
      setError('Invalid URL format');
      return;
    }

    setConfig({ url: url.trim(), apiKey: apiKey.trim() });
    onOpenChange(false);
    setError('');
  };

  const handleTest = async () => {
    if (!url.trim() || !apiKey.trim()) {
      setError('Both URL and API Key are required');
      return;
    }

    setTesting(true);
    setError('');

    try {
      const apiUrl = `${url}${url.includes('?') ? '&' : '?'}x-api-key=${apiKey}`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input_value: 'test',
          output_type: 'chat',
          input_type: 'chat',
        }),
      });

      if (response.ok) {
        setError('');
        alert('✅ Connection successful! Configuration saved.');
        handleSave();
      } else {
        setError(`Connection failed: ${response.status} ${response.statusText}`);
      }
    } catch (err) {
      setError(`Connection error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Configure Langflow Agent</DialogTitle>
          <DialogDescription>
            Enter your Langflow Flow URL and API Key to connect to your agent.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="langflow-url">Langflow Flow URL</Label>
            <Input
              id="langflow-url"
              placeholder="http://your-server:7860/api/v1/run/your-flow-id"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              The complete URL to your Langflow Flow API endpoint
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="langflow-api-key">API Key</Label>
            <Input
              id="langflow-api-key"
              type="password"
              placeholder="Your Langflow API Key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Your Langflow API key for authentication
            </p>
          </div>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button variant="outline" onClick={handleTest} disabled={testing}>
              {testing ? 'Testing...' : 'Test & Save'}
            </Button>
            <Button onClick={handleSave}>Save</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

