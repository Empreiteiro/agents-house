# Agents House - Langflow Multi-Agent Platform

A powerful, configurable multi-agent chat platform built with Langflow. Create, manage, and interact with multiple Langflow agents from a single interface. Each agent can have its own Flow configuration, API key, and personalized settings.

## 🚀 Features

### Multi-Agent Management
- **Multiple Agents**: Create and manage unlimited Langflow agents
- **Agent Configuration**: Each agent has its own Flow URL, API Key, description, and example questions
- **Agent Cards**: Visual interface to browse and manage all your agents
- **Individual Chat Pages**: Each agent has its own dedicated chat interface

### Core Features
- **Configurable Agents**: Configure Flow URL and API Key for each agent independently
- **SQLite Database**: Local database using SQLite (no external services required)
- **Modern Interface**: UI built with React, TypeScript, and shadcn/ui
- **Multi-language Support**: Full internationalization support
- **Chat History**: Automatically stores all conversations locally
- **Session Management**: Seamlessly continue conversations across browser sessions
- **Feedback System**: Integrated feedback collection and rating system

### Analytics & Insights
- **Dashboard**: Comprehensive analytics dashboard with statistics
  - Total conversations and messages
  - Average messages per session
  - Conversation trends over time
  - Recent activity overview
- **Feedbacks Page**: View and analyze all user feedbacks with statistics

### User Experience
- **Example Questions**: Configure example questions for each agent to help users get started
- **Theme Support**: Light, dark, and system theme options
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Export Functionality**: Export chat history in JSON format

## 📋 Prerequisites

- Node.js 18+ and npm
- Langflow instance with configured Flows
- Langflow API Keys for each agent

## 🛠️ Installation

1. **Clone the repository**
```bash
git clone https://github.com/Empreiteiro/agents-house.git
cd agents-house
```

2. **Install frontend dependencies**
```bash
npm install
```

3. **Install backend dependencies**
```bash
cd server
npm install
cd ..
```

## ⚙️ Configuration

### Backend

1. **Start the backend server**
```bash
cd server
npm start
```

The server will run on `http://localhost:3001` by default.

You can configure the port using the `PORT` environment variable:
```bash
PORT=3001 npm start
```

### Frontend

1. **Configure the backend API URL** (optional)

Create a `.env` file in the project root:
```env
VITE_API_URL=http://localhost:3001
```

If not specified, the frontend will use `http://localhost:3001` by default.

2. **Start the development server**
```bash
npm run dev
```

The application will be available at `http://localhost:8080` (or another port if 8080 is in use).

## 🔧 Configuring Langflow Agents

1. **Start the application** and navigate to the home page
2. **Click "Add Agent"** to create a new agent
3. **Fill in the agent details**:
   - **Agent Name**: A friendly name for your agent
   - **Description** (optional): Brief description of the agent's purpose
   - **Langflow Flow URL**: Format `http://your-server:7860/api/v1/run/your-flow-id`
     - Example: `http://localhost:7860/api/v1/run/abc123-def456-ghi789`
   - **API Key**: Your Langflow API key
   - **Example Questions** (optional): Add example questions to help users get started
4. **Click "Test Connection"** to verify the configuration
5. **Click "Save"** to create the agent

### Managing Agents

- **Edit Agent**: Click the edit icon on any agent card to modify its configuration
- **Delete Agent**: Click the delete icon to remove an agent
- **Start Chat**: Click "Start Chat" on an agent card to begin a conversation

All agent configurations are stored locally in your browser and are not shared.

## 📦 Project Structure

```
agents-house/
├── server/                 # Backend Node.js/Express with SQLite
│   ├── index.js           # Main server file
│   ├── package.json        # Backend dependencies
│   └── database.sqlite     # SQLite database (created automatically)
├── src/                    # Frontend React application
│   ├── components/         # React components
│   │   ├── AddAgentDialog.tsx
│   │   ├── AgentCard.tsx
│   │   ├── ChatInterface.tsx
│   │   └── ...
│   ├── contexts/           # React contexts
│   │   ├── LangflowConfigContext.tsx  # Agent management
│   │   └── LanguageContext.tsx        # Internationalization
│   ├── hooks/              # Custom React hooks
│   │   ├── useDatabase.ts
│   │   └── ...
│   ├── lib/                # Utilities and API client
│   │   ├── api.ts
│   │   └── translations.ts
│   └── pages/              # Page components
│       ├── HomePage.tsx           # Agent management home
│       ├── ChatPage.tsx           # Individual chat pages
│       ├── DashboardPage.tsx      # Analytics dashboard
│       └── FeedbacksPage.tsx      # Feedback viewing
└── package.json            # Frontend dependencies
```

## 🗄️ Database

The project uses SQLite to store:
- **Sessions**: Conversation history with session IDs
- **Messages**: User and agent messages with timestamps
- **Feedback**: User ratings and feedback comments

The database is automatically created on first server run at `server/database.sqlite`.

### Database Features

- **Automatic Session Recovery**: Sessions are automatically recovered on browser reload
- **Persistent Storage**: All conversations are stored locally
- **Session Management**: View, switch, and delete individual sessions
- **Data Export**: Export complete chat history in JSON format

## 📱 Pages & Features

### Home Page (`/`)
- View all configured agents as cards
- Add new agents
- Edit or delete existing agents
- Navigate to Dashboard and Feedbacks pages
- Language selector

### Chat Page (`/chat/:agentId`)
- Individual chat interface for each agent
- Chat history sidebar
- Session management
- Feedback form after conversations
- Export functionality

### Dashboard (`/dashboard`)
- Total conversations and messages statistics
- Average messages per session
- Conversation trends by day
- Recent sessions overview
- Date range filtering

### Feedbacks (`/feedbacks`)
- View all user feedbacks
- Statistics: total, average rating, positive/negative counts
- Detailed feedback with ratings and comments
- Organized by date

## 🚢 Deployment

### Backend

The backend can be deployed on any service that supports Node.js:
- Heroku
- Railway
- Render
- DigitalOcean
- AWS EC2
- etc.

Make sure to:
- Configure the `PORT` environment variable if needed
- Ensure the `database.sqlite` file is persistent (use a volume or cloud storage)

### Frontend

The frontend can be deployed on:
- Vercel
- Netlify
- GitHub Pages
- Any static hosting service

**Important**: Configure the `VITE_API_URL` environment variable pointing to your backend URL in production.

## 🔒 Security

- Agent configurations (Flow URLs and API Keys) are stored only in the user's browser (localStorage)
- The backend acts as a proxy for Langflow API calls to avoid CORS issues
- No user authentication required - each browser has its own automatically generated user ID
- All sensitive data stays in the browser and is never shared with external services

## 📝 Available Scripts

### Frontend
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run linter

### Backend
- `npm start` - Start the server
- `npm run dev` - Start server with watch mode (auto-restart)

## 🌐 Internationalization

The application supports multiple languages. Current supported languages include:
- English (en)
- Portuguese (pt)
- Spanish (es)

You can add more languages by updating `src/lib/translations.ts`.

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or pull requests.

## 📄 License

This project is open source and available under the MIT License.

## 🆘 Support

If you encounter problems or have questions:
1. Verify that the backend server is running
2. Check that Langflow Flow URLs and API Keys are correct
3. Check browser console and server logs
4. Open an issue in the repository

## 🔗 Links

- **Repository**: [GitHub](https://github.com/Empreiteiro/agents-house)
- **Langflow**: [Official Website](https://langflow.org/)
