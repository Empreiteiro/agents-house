import { AddAgentDialog } from '@/components/AddAgentDialog';
import { AgentCard } from '@/components/AgentCard';
import { LanguageSelector } from '@/components/LanguageSelector';
import { Button } from '@/components/ui/button';
import { Agent, useLangflowConfig } from '@/contexts/LangflowConfigContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { BarChart3, Bot, MessageSquare, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export const HomePage = () => {
  const { agents } = useLangflowConfig();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);

  const handleEdit = (agent: Agent) => {
    setEditingAgent(agent);
    setShowAddDialog(true);
  };

  const handleCloseDialog = () => {
    setShowAddDialog(false);
    setEditingAgent(null);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="h-6 w-6" />
            <h1 className="text-2xl font-bold">{t('langflowAgents')}</h1>
          </div>
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2"
            >
              <BarChart3 className="h-4 w-4" />
              Dashboard
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/feedbacks')}
              className="flex items-center gap-2"
            >
              <MessageSquare className="h-4 w-4" />
              Feedbacks
            </Button>
            <LanguageSelector />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-3xl font-semibold mb-2">{t('yourAgents')}</h2>
            <p className="text-muted-foreground">
              {t('manageAgents')}
            </p>
          </div>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t('addAgent')}
          </Button>
        </div>

        {agents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed rounded-lg">
            <Bot className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">{t('noAgentsYet')}</h3>
            <p className="text-muted-foreground mb-6 text-center max-w-md">
              {t('getStartedMessage')}
            </p>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              {t('addFirstAgent')}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {agents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                onEdit={handleEdit}
              />
            ))}
          </div>
        )}
      </main>

      <AddAgentDialog
        open={showAddDialog}
        onOpenChange={handleCloseDialog}
        agent={editingAgent}
      />
    </div>
  );
};

