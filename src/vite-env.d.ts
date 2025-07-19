/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LANGFLOW_API_KEY: string;
  // Adicione outras variáveis de ambiente conforme necessário
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
