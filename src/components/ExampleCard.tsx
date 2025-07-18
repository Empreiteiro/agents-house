import { Card } from "@/components/ui/card";

interface ExampleCardProps {
  question: string;
  onClick: (question: string) => void;
}

export const ExampleCard = ({ question, onClick }: ExampleCardProps) => {
  return (
    <Card 
      className="p-4 cursor-pointer transition-colors hover:bg-example-card-hover border-example-card-border bg-example-card text-left"
      onClick={() => onClick(question)}
    >
      <p className="text-sm text-foreground font-medium">{question}</p>
    </Card>
  );
};