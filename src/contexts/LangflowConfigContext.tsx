import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export interface Agent {
  id: string;
  name: string;
  url: string;
  apiKey: string;
  description?: string;
  exampleQuestions?: string[];
  createdAt: string;
  updatedAt: string;
}

interface LangflowConfigContextType {
  agents: Agent[];
  addAgent: (agent: Omit<Agent, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateAgent: (id: string, agent: Partial<Omit<Agent, 'id' | 'createdAt'>>) => void;
  deleteAgent: (id: string) => void;
  getAgent: (id: string) => Agent | undefined;
  selectedAgentId: string | null;
  setSelectedAgentId: (id: string | null) => void;
  selectedAgent: Agent | null;
}

const LangflowConfigContext = createContext<LangflowConfigContextType | undefined>(undefined);

const AGENTS_STORAGE_KEY = 'langflow_agents';
const SELECTED_AGENT_KEY = 'langflow_selected_agent_id';

export const LangflowConfigProvider = ({ children }: { children: ReactNode }) => {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgentId, setSelectedAgentIdState] = useState<string | null>(null);

  useEffect(() => {
    // Load agents from localStorage
    const stored = localStorage.getItem(AGENTS_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setAgents(parsed);
      } catch (error) {
        console.error('Error loading agents:', error);
      }
    }

    // Load selected agent
    const storedSelected = localStorage.getItem(SELECTED_AGENT_KEY);
    if (storedSelected) {
      setSelectedAgentIdState(storedSelected);
    }
  }, []);

  const saveAgents = (newAgents: Agent[]) => {
    setAgents(newAgents);
    localStorage.setItem(AGENTS_STORAGE_KEY, JSON.stringify(newAgents));
  };

  const addAgent = (agentData: Omit<Agent, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newAgent: Agent = {
      ...agentData,
      id: `agent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const newAgents = [...agents, newAgent];
    saveAgents(newAgents);
    return newAgent.id;
  };

  const updateAgent = (id: string, agentData: Partial<Omit<Agent, 'id' | 'createdAt'>>) => {
    const newAgents = agents.map(agent => 
      agent.id === id 
        ? { ...agent, ...agentData, updatedAt: new Date().toISOString() }
        : agent
    );
    saveAgents(newAgents);
  };

  const deleteAgent = (id: string) => {
    const newAgents = agents.filter(agent => agent.id !== id);
    saveAgents(newAgents);
    if (selectedAgentId === id) {
      setSelectedAgentId(null);
    }
  };

  const getAgent = (id: string) => {
    return agents.find(agent => agent.id === id);
  };

  const setSelectedAgentId = (id: string | null) => {
    setSelectedAgentIdState(id);
    if (id) {
      localStorage.setItem(SELECTED_AGENT_KEY, id);
    } else {
      localStorage.removeItem(SELECTED_AGENT_KEY);
    }
  };

  const selectedAgent = selectedAgentId ? getAgent(selectedAgentId) : null;

  return (
    <LangflowConfigContext.Provider value={{
      agents,
      addAgent,
      updateAgent,
      deleteAgent,
      getAgent,
      selectedAgentId,
      setSelectedAgentId,
      selectedAgent,
    }}>
      {children}
    </LangflowConfigContext.Provider>
  );
};

export const useLangflowConfig = () => {
  const context = useContext(LangflowConfigContext);
  if (context === undefined) {
    throw new Error('useLangflowConfig must be used within a LangflowConfigProvider');
  }
  return context;
};
