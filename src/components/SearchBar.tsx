import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
  Search, 
  X, 
  Filter, 
  Calendar as CalendarIcon,
  Settings 
} from "lucide-react";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";

interface SearchFilters {
  dateRange?: {
    start: Date;
    end: Date;
  };
  sessionId?: string;
}

interface SearchOptions {
  caseSensitive?: boolean;
  matchWholeWords?: boolean;
  searchInQuestions?: boolean;
  searchInResponses?: boolean;
}

interface SearchStats {
  totalRecords: number;
  filteredCount: number;
  uniqueSessions: number;
  hasFilters: boolean;
}

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  options: SearchOptions;
  onOptionsChange: (options: SearchOptions) => void;
  stats: SearchStats;
  onClearSearch: () => void;
  availableSessions?: Array<{ session_id: string; last_question: string }>;
}

export const SearchBar = ({
  searchQuery,
  onSearchChange,
  filters,
  onFiltersChange,
  options,
  onOptionsChange,
  stats,
  onClearSearch,
  availableSessions = []
}: SearchBarProps) => {
  const hasActiveFilters = filters.dateRange || filters.sessionId || searchQuery.trim();

  const handleDateRangeChange = (range: DateRange | undefined) => {
    if (range?.from && range?.to) {
      onFiltersChange({
        ...filters,
        dateRange: {
          start: range.from,
          end: range.to
        }
      });
    } else {
      const { dateRange, ...restFilters } = filters;
      onFiltersChange(restFilters);
    }
  };

  const handleSessionFilter = (sessionId: string) => {
    if (filters.sessionId === sessionId) {
      const { sessionId: _, ...restFilters } = filters;
      onFiltersChange(restFilters);
    } else {
      onFiltersChange({
        ...filters,
        sessionId
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Main Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder="Search in your chat history..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10 pr-12"
        />
        {searchQuery && (
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
            onClick={() => onSearchChange('')}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Filter Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Date Range Filter */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              <CalendarIcon className="h-4 w-4 mr-2" />
              {filters.dateRange ? (
                `${format(filters.dateRange.start, "MMM dd")} - ${format(filters.dateRange.end, "MMM dd")}`
              ) : (
                "Date Range"
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={filters.dateRange ? {
                from: filters.dateRange.start,
                to: filters.dateRange.end
              } : undefined}
              onSelect={handleDateRangeChange}
              numberOfMonths={1}
            />
          </PopoverContent>
        </Popover>

        {/* Session Filter */}
        {availableSessions.length > 0 && (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-8">
                <Filter className="h-4 w-4 mr-2" />
                {filters.sessionId ? (
                  `Session: ${filters.sessionId.slice(0, 8)}...`
                ) : (
                  "All Sessions"
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="start">
              <div className="space-y-2">
                <div className="font-medium text-sm">Filter by Session</div>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {availableSessions.map((session) => (
                    <div
                      key={session.session_id}
                      className={`p-2 rounded-md cursor-pointer text-sm ${
                        filters.sessionId === session.session_id
                          ? 'bg-primary text-primary-foreground'
                          : 'hover:bg-muted'
                      }`}
                      onClick={() => handleSessionFilter(session.session_id)}
                    >
                      <div className="font-medium">
                        {session.session_id.slice(0, 8)}...
                      </div>
                      <div className="text-xs opacity-70 truncate">
                        {session.last_question}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </PopoverContent>
          </Popover>
        )}

        {/* Search Options */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              <Settings className="h-4 w-4 mr-2" />
              Options
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64" align="start">
            <div className="space-y-4">
              <div className="font-medium text-sm">Search Options</div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="case-sensitive" className="text-sm">
                    Case Sensitive
                  </Label>
                  <Switch
                    id="case-sensitive"
                    checked={options.caseSensitive}
                    onCheckedChange={(checked) =>
                      onOptionsChange({ ...options, caseSensitive: checked })
                    }
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="whole-words" className="text-sm">
                    Match Whole Words
                  </Label>
                  <Switch
                    id="whole-words"
                    checked={options.matchWholeWords}
                    onCheckedChange={(checked) =>
                      onOptionsChange({ ...options, matchWholeWords: checked })
                    }
                  />
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <div className="text-sm font-medium">Search In:</div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="search-questions" className="text-sm">
                      Questions
                    </Label>
                    <Switch
                      id="search-questions"
                      checked={options.searchInQuestions}
                      onCheckedChange={(checked) =>
                        onOptionsChange({ ...options, searchInQuestions: checked })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="search-responses" className="text-sm">
                      Responses
                    </Label>
                    <Switch
                      id="search-responses"
                      checked={options.searchInResponses}
                      onCheckedChange={(checked) =>
                        onOptionsChange({ ...options, searchInResponses: checked })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* Clear All Filters */}
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" className="h-8" onClick={onClearSearch}>
            <X className="h-4 w-4 mr-2" />
            Clear All
          </Button>
        )}
      </div>

      {/* Search Stats */}
      {stats.hasFilters && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary">
            {stats.filteredCount} of {stats.totalRecords} results
          </Badge>
          <Badge variant="outline">
            {stats.uniqueSessions} sessions
          </Badge>
        </div>
      )}
    </div>
  );
};