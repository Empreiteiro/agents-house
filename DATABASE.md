# SQLite Persistence System

This project implements a local persistence system using SQLite in the browser to save all conversations between the user and the Langflow Support Agent. **The system automatically recovers user sessions without requiring login**, allowing users to continue previous conversations seamlessly.

## 🗄️ Database Structure

### Table `chat_history`

| Field | Type | Description |
|-------|------|-------------|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT | Unique record ID |
| `timestamp` | TEXT NOT NULL | Conversation date and time (ISO string) |
| `question` | TEXT NOT NULL | User's question |
| `response` | TEXT NOT NULL | Response provided by Langflow API |
| `session_id` | TEXT NOT NULL | Session ID (UUID v4) |

## ⚙️ Features

### ✅ Automatic Session Recovery
- **No login required**: Sessions are automatically recovered on browser reload
- **Persistent session storage**: Session IDs stored in localStorage (not sessionStorage)
- **Smart session detection**: Automatically loads the most recent session
- **Continue conversations**: Pick up exactly where you left off

### 🔄 Session Management
- **View all sessions**: Browse and switch between previous conversations
- **Session previews**: See last question and message count for each session
- **Create new sessions**: Start fresh conversations anytime
- **Delete individual sessions**: Remove specific conversations while keeping others

### ✅ Automatic Saving
- All questions and responses are automatically saved to database
- Includes precise timestamp for each interaction
- Session ID is maintained throughout browser session

### 📊 History Visualization
- Complete interface to view all saved conversations
- Sorted by date (most recent first)
- Markdown rendering of responses
- Grouped by session

### 📥 Data Export
- Complete export in JSON format
- File named with current date
- Includes all metadata (timestamp, session_id, etc.)

### 🗑️ Data Cleanup
- Option to clear all history
- Option to delete individual sessions
- Confirmation before permanent deletion
- Smart handling when deleting current session

## 🔧 Technical Implementation

### Technologies Used
- **sql.js**: SQLite in the browser
- **localStorage**: Persistence between sessions (both for data and session IDs)
- **React Hooks**: State management
- **TypeScript**: Typing and safety

### Custom Hook
The system uses the `useDatabase` hook that provides:

```typescript
interface DatabaseHook {
  isReady: boolean;
  saveChatRecord: (question: string, response: string, sessionId: string) => Promise<boolean>;
  getChatHistory: (sessionId?: string) => ChatRecord[];
  getAllChatHistory: () => ChatRecord[];
  getSessionSummaries: () => SessionSummary[];
  clearChatHistory: () => boolean;
  clearSession: (sessionId: string) => boolean;
  exportChatHistory: () => string;
  getMostRecentSessionId: () => string | null;
}
```

### Session Management
- **Session IDs**: Stored in `localStorage` with key `langflow_current_session_id`
- **Auto-recovery**: On app load, checks for existing sessions and loads the most recent
- **Session switching**: Users can switch between sessions without losing data
- **New session creation**: Generates new UUID v4 for each new conversation

### Local Persistence
- Data saved in browser's `localStorage`
- Database automatically recreated on page reload
- Session IDs persist between browser sessions
- Data persists between browser sessions

## 🚀 How to Use

### Automatic Session Recovery
1. **First visit**: System creates a new session automatically
2. **Return visits**: System loads your most recent conversation
3. **Continue**: Pick up exactly where you left off

### Manual Session Management
1. **View sessions**: Click the "Sessions" button in the top right corner
2. **Switch sessions**: Click on any previous conversation to continue it
3. **New conversation**: Click "New Chat" to start fresh
4. **Delete sessions**: Use the trash icon to remove specific conversations

### Additional Features
1. **View all history**: Click "History" to see chronological view of all conversations
2. **Export data**: Use "Export" in the history modal
3. **Clear data**: Use "Clear" to remove all data

## 🔄 Session Workflow

```mermaid
graph TD
    A[App Loads] --> B{Database Ready?}
    B -->|Yes| C{Recent Session Exists?}
    B -->|No| D[Wait for DB]
    C -->|Yes| E[Load Recent Session]
    C -->|No| F[Create New Session]
    E --> G[Load Chat History]
    F --> H[Start Fresh]
    G --> I[User Can Chat]
    H --> I
    I --> J{User Action}
    J -->|Switch Session| K[Load Selected Session]
    J -->|New Session| L[Create New Session]
    J -->|Continue Chat| M[Save to Current Session]
    K --> G
    L --> H
    M --> I
```

## 💾 Backup and Recovery

### Creating Backup
1. Open conversation history
2. Click "Export"
3. Save the generated JSON file

### Restore (Manual)
To restore data, you'll need to import the JSON via browser console:

```javascript
// In browser console
const jsonData = '...'; // Paste the exported file content here
localStorage.setItem('langflow_chat_db', jsonData);
location.reload(); // Reload the page
```

## 🔒 Privacy and Security

- **Local Data**: All data stays in user's browser
- **No Server**: No data is sent to external servers
- **Full Control**: User can export/clear data anytime
- **Session ID**: Each session has unique ID for organization
- **No Authentication**: No personal data required - works completely offline

## 📝 Export Format

```json
[
  {
    "id": 1,
    "timestamp": "2024-01-15T10:30:00.000Z",
    "question": "How do I install Langflow?",
    "response": "To install Langflow, you can use pip...",
    "session_id": "550e8400-e29b-41d4-a716-446655440000"
  }
]
```

## 🎯 User Experience

### Session Recovery Benefits
- **Seamless experience**: No need to remember or manually restore conversations
- **Cross-device limitations**: Sessions are device-specific (browser localStorage)
- **Privacy-first**: No account needed, no data tracking
- **Instant access**: Immediate access to conversation history

### UI Elements
- **Session indicator**: Shows current session ID (truncated)
- **Session manager**: Modal interface for browsing conversations
- **Smart defaults**: Always loads most recent conversation
- **Visual feedback**: Current session highlighted, message counts shown

## 🔧 Development

To modify the database schema:

1. Edit the `useDatabase.ts` hook
2. Update the table creation query
3. Consider migration for existing data

To modify session handling:

1. Edit session management logic in `ChatInterface.tsx`
2. Update `SessionManager.tsx` for UI changes
3. Test cross-session data integrity

---

**Note**: This persistence system is ideal for local use and development. Sessions are device-specific and stored in browser localStorage. For cross-device session synchronization, consider implementing cloud storage or user accounts. 