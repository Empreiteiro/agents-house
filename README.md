# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/f74b3b86-ea6e-4e8a-a8e2-9ed6f1a23bd8

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/f74b3b86-ea6e-4e8a-a8e2-9ed6f1a23bd8) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Configure environment variables.
# Create a .env file in the root directory with the following variables:
# SUPPORT_LANGFLOW_API_KEY=your_api_key_here
# SUPPORT_LANGFLOW_URL=http://your-server:7860/api/v1/run/your-flow-id

# Step 5: Start the development server with auto-reloading and an instant preview.
npm run dev
```

## Running the Project

### Development Mode

To start the development server with hot reload:

```bash
npm run dev
```

The application will be available at `http://localhost:8080` (or another port if 8080 is in use).

### Production Build

To build the project for production:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

### Build Options

- **Standard production build**: `npm run build`
- **Development build** (with source maps): `npm run build:dev`
- **Lint check**: `npm run lint`

The production build will be output to the `dist/` directory.

## Environment Configuration

This project requires the following environment variables to be set in a `.env` file:

```env
# Langflow API Configuration
SUPPORT_LANGFLOW_API_KEY=your_api_key_here
SUPPORT_LANGFLOW_URL=http://34.121.141.105:7860/api/v1/run/7313c9ad-eb5e-439b-ba01-3dbc56210383

# Analytics Configuration (Optional) - Auto-collects usage data from all users
SUPPORT_ANALYTICS_SERVER_URL=https://your-analytics-server.com/api/analytics
```

### Environment Variables:

- **SUPPORT_LANGFLOW_API_KEY**: Your Langflow API key for authentication
- **SUPPORT_LANGFLOW_URL**: Complete URL to your Langflow API endpoint including the flow ID
- **SUPPORT_ANALYTICS_SERVER_URL** (Optional): URL for automatic usage data collection from all users

**Note**: Replace the values with your actual Langflow server details and API credentials.

## Data Management & Analytics

This application includes comprehensive data management with both local storage and server-side analytics:

### **Local Storage (User Experience)**
- All chat sessions and feedback stored locally in browser SQLite
- Data persists between browser sessions
- Users maintain full access to their conversation history
- Automatic backup to localStorage
- No login required - anonymous usage

### **Automatic Analytics Collection (Your Data Insights)**
- **Real-time data streaming** to your analytics server
- **Every message and feedback** automatically sent to your database
- **Anonymous user tracking** with unique identifiers
- **Retry logic** with exponential backoff for reliability
- **Non-blocking operation** - doesn't affect user experience
- **Simple payload** with essential data only

### **Data Export**
- Users can download complete backup as JSON

### **Analytics Data Format**
Each interaction automatically sends:
```json
{
  "type": "chat_message" | "feedback",
  "data": {
    "timestamp": "2024-01-15T14:30:45.123Z",
    "question": "How do I install Langflow?",
    "response": "To install Langflow...",
    "session_id": "uuid"
  },
  "anonymous_user_id": "user_abc123_1705331045123",
  "timestamp": "2024-01-15T14:30:45.123Z"
}
```

### **Server Setup for Analytics Collection**

Your analytics server receives POST requests with:
- **Real-time streaming** of all user interactions
- **Automatic retry** if server is temporarily down
- **Anonymous user tracking** (no personal data)
- **Session tracking** across conversations
- **Clean JSON payload** with essential data only

**Example PostgreSQL server included**: See `postgres-analytics-example.js` for a complete Node.js + PostgreSQL implementation with:
- Automatic table creation
- Performance indexes
- Analytics dashboard endpoints
- Health monitoring

Benefits:
- 📊 **Usage Analytics**: Track popular questions, response quality
- 👥 **User Behavior**: Understand conversation patterns
- 📈 **Performance Metrics**: Monitor engagement and satisfaction  
- 🔍 **Content Insights**: Identify knowledge gaps
- 🚀 **Product Improvement**: Data-driven enhancements

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Support
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/f74b3b86-ea6e-4e8a-a8e2-9ed6f1a23bd8) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/tips-tricks/custom-domain#step-by-step-guide)
