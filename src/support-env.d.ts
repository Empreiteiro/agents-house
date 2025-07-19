/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly SUPPORT_LANGFLOW_API_KEY: string;
  readonly SUPPORT_LANGFLOW_URL: string;
  readonly SUPPORT_SYNC_SERVER_URL?: string;
  readonly SUPPORT_ANALYTICS_SERVER_URL?: string;
  // Add other environment variables as needed
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
} 