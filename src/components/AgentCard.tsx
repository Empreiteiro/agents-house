import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Agent, useLangflowConfig } from '@/contexts/LangflowConfigContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Edit, MessageSquare, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface AgentCardProps {
  agent: Agent;
  onEdit: (agent: Agent) => void;
}

export const AgentCard = ({ agent, onEdit }: AgentCardProps) => {
  const { deleteAgent, setSelectedAgentId } = useLangflowConfig();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleDelete = () => {
    if (window.confirm(`${t('deleteAgentConfirm')} "${agent.name}"${t('deleteAgentConfirmEnd')}`)) {
      deleteAgent(agent.id);
    }
  };

  const handleStartChat = () => {
    setSelectedAgentId(agent.id);
    navigate(`/chat/${agent.id}`);
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{agent.name}</span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(agent)}
              className="h-8 w-8"
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDelete}
              className="h-8 w-8 text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardTitle>
        {agent.description && (
          <CardDescription>{agent.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <div className="text-sm text-muted-foreground space-y-1">
          <p className="truncate">
            <span className="font-medium">URL:</span> {agent.url}
          </p>
          <p className="text-xs">
            {t('created')} {new Date(agent.createdAt).toLocaleDateString()}
          </p>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleStartChat} className="w-full" size="sm">
          <MessageSquare className="h-4 w-4 mr-2" />
          {t('startChat')}
        </Button>
      </CardFooter>
    </Card>
  );
};

