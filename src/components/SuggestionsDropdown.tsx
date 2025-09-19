import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Clock, HelpCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Suggestion {
  id: string;
  text: string;
  type: 'example' | 'history';
}

interface SuggestionsDropdownProps {
  suggestions: Suggestion[];
  isOpen: boolean;
  onSelect: (suggestion: string) => void;
  onClose: () => void;
  children: React.ReactNode;
}

export const SuggestionsDropdown = ({ 
  suggestions, 
  isOpen, 
  onSelect, 
  onClose, 
  children 
}: SuggestionsDropdownProps) => {
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const suggestionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Reset selected index when suggestions change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [suggestions]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen || suggestions.length === 0) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex(prev => 
            prev < suggestions.length - 1 ? prev + 1 : prev
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
          break;
        case 'Enter':
          if (selectedIndex >= 0) {
            e.preventDefault();
            onSelect(suggestions[selectedIndex].text);
            onClose();
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, suggestions, selectedIndex, onSelect, onClose]);

  // Focus management
  useEffect(() => {
    if (selectedIndex >= 0 && suggestionRefs.current[selectedIndex]) {
      suggestionRefs.current[selectedIndex]?.focus();
    }
  }, [selectedIndex]);

  if (suggestions.length === 0) {
    return <>{children}</>;
  }

  return (
    <Popover open={isOpen} onOpenChange={onClose}>
      <PopoverTrigger asChild>
        {children}
      </PopoverTrigger>
      <PopoverContent 
        className="p-0 w-full min-w-[400px] max-w-[600px]" 
        align="start"
        side="top"
        sideOffset={8}
      >
        <div className="py-2">
          <div className="px-3 py-1 text-xs font-medium text-muted-foreground border-b">
            Suggestions
          </div>
          <div className="max-h-48 overflow-y-auto">
            {suggestions.map((suggestion, index) => (
              <Button
                key={suggestion.id}
                ref={el => suggestionRefs.current[index] = el}
                variant="ghost"
                className={`w-full justify-start px-3 py-2 h-auto text-left hover:bg-muted/50 ${
                  selectedIndex === index ? 'bg-muted' : ''
                }`}
                onClick={() => {
                  onSelect(suggestion.text);
                  onClose();
                }}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                <div className="flex items-center gap-2 w-full">
                  {suggestion.type === 'example' ? (
                    <HelpCircle className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  )}
                  <span className="text-sm truncate flex-1">
                    {suggestion.text}
                  </span>
                </div>
              </Button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};