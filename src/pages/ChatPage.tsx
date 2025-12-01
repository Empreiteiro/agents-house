import { ChatInterface } from "@/components/ChatInterface";
import { useLangflowConfig } from "@/contexts/LangflowConfigContext";
import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";

const ChatPage = () => {
  const { agentId } = useParams<{ agentId: string }>();
  const { agents, getAgent, setSelectedAgentId, selectedAgent } = useLangflowConfig();
  const [isLoading, setIsLoading] = useState(true);
  const [agentNotFound, setAgentNotFound] = useState(false);

  useEffect(() => {
    if (!agentId) {
      setIsLoading(false);
      return;
    }

    // Set selected agent ID immediately
    setSelectedAgentId(agentId);

    // Check if agents are loaded
    if (agents.length > 0) {
      const agent = getAgent(agentId);
      if (agent) {
        setIsLoading(false);
        setAgentNotFound(false);
      } else {
        setIsLoading(false);
        setAgentNotFound(true);
      }
    } else {
      // Wait for agents to load from localStorage
      // Try multiple times as localStorage is synchronous but React state updates are async
      let attempts = 0;
      const checkAgent = setInterval(() => {
        attempts++;
        const agent = getAgent(agentId);
        if (agent) {
          setIsLoading(false);
          setAgentNotFound(false);
          clearInterval(checkAgent);
        } else if (attempts > 10) {
          // After 1 second (10 * 100ms), give up
          setIsLoading(false);
          setAgentNotFound(true);
          clearInterval(checkAgent);
        }
      }, 100);

      return () => clearInterval(checkAgent);
    }
  }, [agentId, agents, getAgent, setSelectedAgentId]);

  if (!agentId) {
    return <Navigate to="/" replace />;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading agent...</p>
        </div>
      </div>
    );
  }

  if (agentNotFound || !selectedAgent) {
    return <Navigate to="/" replace />;
  }

  return <ChatInterface />;
};

export default ChatPage;
