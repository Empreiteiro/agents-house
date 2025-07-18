import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExampleCard } from "@/components/ExampleCard";
import { Send } from "lucide-react";

const exampleQuestions = [
  "How do I install Langflow?",
  "How can I create a custom component?",
  "Are there any reported issues with the Google AI/Gemini component?",
  "How do I install custom packages on my Langflow Desktop on Windows?",
];

export const ChatInterface = () => {
  const [message, setMessage] = useState("");

  const handleSend = () => {
    if (message.trim()) {
      console.log("Sending message:", message);
      setMessage("");
    }
  };

  const handleExampleClick = (question: string) => {
    setMessage(question);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col relative">
      {/* Built with Langflow button */}
      <button
        onClick={() => window.open('https://www.langflow.org/', '_blank')}
        className="absolute top-4 left-4 bg-white border border-gray-200 rounded-lg px-3 py-2 flex items-center gap-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
      >
        <img 
          src="/lovable-uploads/2c513df2-54d7-43b1-9bd7-ff54bad5c224.png" 
          alt="Langflow" 
          className="w-4 h-4"
        />
        Built with Langflow
      </button>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 max-w-4xl mx-auto w-full">
        {/* Logo and title */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <img 
              src="/lovable-uploads/2c513df2-54d7-43b1-9bd7-ff54bad5c224.png" 
              alt="Langflow" 
              className="w-20 h-20"
            />
          </div>
          <h1 className="text-2xl font-semibold text-foreground mb-2">Langflow Support Agent</h1>
        </div>

        {/* Example questions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl mb-12">
          {exampleQuestions.map((question, index) => (
            <ExampleCard
              key={index}
              question={question}
              onClick={handleExampleClick}
            />
          ))}
        </div>
      </div>

      {/* Input area */}
      <div className="border-t bg-background px-4 py-4">
        <div className="max-w-4xl mx-auto">
          <div className="relative flex items-center bg-chat-input border border-chat-input-border rounded-lg p-3">
            <Input
              placeholder="Send a message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-base"
            />
            <div className="flex items-center ml-2">
              <Button 
                onClick={handleSend}
                disabled={!message.trim()}
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90 px-4"
              >
                Send
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};