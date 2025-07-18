import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExampleCard } from "@/components/ExampleCard";
import { Send, Mic } from "lucide-react";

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
    <div className="min-h-screen bg-background flex flex-col">
      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 max-w-4xl mx-auto w-full">
        {/* Logo and title */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center">
              <div className="text-white text-2xl font-bold">≋</div>
            </div>
          </div>
          <h1 className="text-3xl font-semibold text-foreground mb-2">New chat</h1>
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
            <div className="flex items-center gap-2 ml-2">
              <Button variant="ghost" size="sm" className="p-2">
                <Mic className="h-4 w-4" />
              </Button>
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