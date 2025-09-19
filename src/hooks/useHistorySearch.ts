import { useState, useMemo, useCallback } from 'react';

interface ChatRecord {
  id?: string;
  timestamp: string;
  question: string;
  response: string;
  session_id: string;
}

interface SearchFilters {
  dateRange?: {
    start: Date;
    end: Date;
  };
  sessionId?: string;
  minLength?: number;
}

interface SearchOptions {
  caseSensitive?: boolean;
  matchWholeWords?: boolean;
  searchInQuestions?: boolean;
  searchInResponses?: boolean;
}

export const useHistorySearch = (records: ChatRecord[]) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<SearchFilters>({});
  const [options, setOptions] = useState<SearchOptions>({
    caseSensitive: false,
    matchWholeWords: false,
    searchInQuestions: true,
    searchInResponses: true,
  });

  const searchResults = useMemo(() => {
    if (!searchQuery.trim() && !filters.dateRange && !filters.sessionId) {
      return records;
    }

    let filtered = records;

    // Apply date range filter
    if (filters.dateRange) {
      filtered = filtered.filter(record => {
        const recordDate = new Date(record.timestamp);
        return recordDate >= filters.dateRange!.start && recordDate <= filters.dateRange!.end;
      });
    }

    // Apply session filter
    if (filters.sessionId) {
      filtered = filtered.filter(record => record.session_id === filters.sessionId);
    }

    // Apply search query
    if (searchQuery.trim()) {
      const query = options.caseSensitive ? searchQuery : searchQuery.toLowerCase();
      
      filtered = filtered.filter(record => {
        let searchText = '';
        
        if (options.searchInQuestions) {
          searchText += ' ' + record.question;
        }
        if (options.searchInResponses) {
          searchText += ' ' + record.response;
        }
        
        if (!options.caseSensitive) {
          searchText = searchText.toLowerCase();
        }

        if (options.matchWholeWords) {
          const words = query.split(/\s+/);
          return words.every(word => {
            const regex = new RegExp(`\\b${word}\\b`, 'g');
            return regex.test(searchText);
          });
        } else {
          return searchText.includes(query);
        }
      });
    }

    return filtered;
  }, [records, searchQuery, filters, options]);

  const highlightText = useCallback((text: string, query: string): string => {
    if (!query.trim()) return text;
    
    const searchQuery = options.caseSensitive ? query : query.toLowerCase();
    const searchText = options.caseSensitive ? text : text.toLowerCase();
    
    if (options.matchWholeWords) {
      const words = searchQuery.split(/\s+/);
      let highlightedText = text;
      
      words.forEach(word => {
        const regex = new RegExp(`\\b(${word})\\b`, options.caseSensitive ? 'g' : 'gi');
        highlightedText = highlightedText.replace(regex, '<mark class="bg-yellow-200 dark:bg-yellow-800">$1</mark>');
      });
      
      return highlightedText;
    } else {
      const index = searchText.indexOf(searchQuery);
      if (index === -1) return text;
      
      const before = text.substring(0, index);
      const match = text.substring(index, index + query.length);
      const after = text.substring(index + query.length);
      
      return `${before}<mark class="bg-yellow-200 dark:bg-yellow-800">${match}</mark>${after}`;
    }
  }, [options]);

  const getSearchStats = useMemo(() => {
    const totalRecords = records.length;
    const filteredCount = searchResults.length;
    const uniqueSessions = new Set(searchResults.map(r => r.session_id)).size;
    
    return {
      totalRecords,
      filteredCount,
      uniqueSessions,
      hasFilters: searchQuery.trim() !== '' || !!filters.dateRange || !!filters.sessionId
    };
  }, [records, searchResults, searchQuery, filters]);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setFilters({});
  }, []);

  const setDateRangeFilter = useCallback((start: Date, end: Date) => {
    setFilters(prev => ({
      ...prev,
      dateRange: { start, end }
    }));
  }, []);

  const setSessionFilter = useCallback((sessionId: string | undefined) => {
    setFilters(prev => ({
      ...prev,
      sessionId
    }));
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    filters,
    setFilters,
    options,
    setOptions,
    highlightText,
    getSearchStats,
    clearSearch,
    setDateRangeFilter,
    setSessionFilter,
  };
};