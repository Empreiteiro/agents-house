# Langflow Agent - Open Source

Um agente de chat inteligente e configurável construído com Langflow. Este projeto permite que você crie e configure seu próprio agente usando qualquer Flow do Langflow.

## 🚀 Características

- **Configurável**: Configure sua própria URL do Flow e API Key do Langflow
- **SQLite**: Banco de dados local usando SQLite (sem necessidade de serviços externos)
- **Interface Moderna**: UI construída com React, TypeScript e shadcn/ui
- **Multi-idioma**: Suporte para múltiplos idiomas
- **Histórico de Chat**: Armazena todas as conversas localmente
- **Feedback**: Sistema de feedback integrado

## 📋 Pré-requisitos

- Node.js 18+ e npm
- Um Flow do Langflow configurado e rodando
- API Key do Langflow

## 🛠️ Instalação

1. **Clone o repositório**
```bash
git clone <seu-repo-url>
cd langflow-support-agent
```

2. **Instale as dependências do frontend**
```bash
npm install
```

3. **Instale as dependências do backend**
```bash
cd server
npm install
cd ..
```

## ⚙️ Configuração

### Backend

1. **Inicie o servidor backend**
```bash
cd server
npm start
```

O servidor estará rodando em `http://localhost:3001` por padrão.

Você pode configurar a porta usando a variável de ambiente `PORT`:
```bash
PORT=3001 npm start
```

### Frontend

1. **Configure a URL da API do backend** (opcional)

Crie um arquivo `.env` na raiz do projeto:
```env
VITE_API_URL=http://localhost:3001
```

Se não especificar, o frontend usará `http://localhost:3001` por padrão.

2. **Inicie o servidor de desenvolvimento**
```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:8080` (ou outra porta se 8080 estiver em uso).

## 🔧 Configurando o Langflow

1. **Inicie a aplicação** e clique no ícone de configurações (⚙️) no canto superior direito
2. **Insira sua URL do Flow do Langflow**:
   - Formato: `http://seu-servidor:7860/api/v1/run/seu-flow-id`
   - Exemplo: `http://localhost:7860/api/v1/run/abc123-def456-ghi789`
3. **Insira sua API Key do Langflow**
4. **Clique em "Test & Save"** para testar a conexão e salvar

A configuração é armazenada localmente no navegador e não é compartilhada.

## 📦 Estrutura do Projeto

```
langflow-support-agent/
├── server/                 # Backend Node.js/Express com SQLite
│   ├── index.js           # Servidor principal
│   ├── package.json        # Dependências do backend
│   └── database.sqlite     # Banco de dados SQLite (criado automaticamente)
├── src/                    # Frontend React
│   ├── components/         # Componentes React
│   ├── contexts/           # Contextos React (Language, LangflowConfig)
│   ├── hooks/              # Hooks customizados
│   ├── lib/                # Utilitários e API client
│   └── pages/              # Páginas
└── package.json            # Dependências do frontend
```

## 🗄️ Banco de Dados

O projeto usa SQLite para armazenar:
- **Sessões**: Histórico de conversas
- **Mensagens**: Mensagens de usuário e agente
- **Feedback**: Avaliações e comentários dos usuários

O banco de dados é criado automaticamente na primeira execução do servidor em `server/database.sqlite`.

## 🚢 Deploy

### Backend

O backend pode ser deployado em qualquer serviço que suporte Node.js:
- Heroku
- Railway
- Render
- DigitalOcean
- AWS EC2
- etc.

Certifique-se de:
- Configurar a variável de ambiente `PORT` se necessário
- Garantir que o arquivo `database.sqlite` seja persistente (ou use um volume)

### Frontend

O frontend pode ser deployado em:
- Vercel
- Netlify
- GitHub Pages
- Qualquer serviço de hospedagem estática

**Importante**: Configure a variável de ambiente `VITE_API_URL` apontando para a URL do seu backend em produção.

## 🔒 Segurança

- As configurações do Langflow (URL e API Key) são armazenadas apenas no navegador do usuário
- O backend atua como proxy para as chamadas da API do Langflow
- Não há autenticação de usuário - cada navegador tem seu próprio ID de usuário gerado automaticamente

## 📝 Scripts Disponíveis

### Frontend
- `npm run dev` - Inicia servidor de desenvolvimento
- `npm run build` - Build para produção
- `npm run preview` - Preview do build de produção
- `npm run lint` - Executa o linter

### Backend
- `npm start` - Inicia o servidor
- `npm run dev` - Inicia o servidor com watch mode (reinicia automaticamente)

## 🤝 Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para abrir issues ou pull requests.

## 📄 Licença

Este projeto é open source e está disponível sob a licença MIT.

## 🆘 Suporte

Se você encontrar problemas ou tiver dúvidas:
1. Verifique se o backend está rodando
2. Verifique se a URL do Langflow e a API Key estão corretas
3. Verifique os logs do console do navegador e do servidor
4. Abra uma issue no repositório
