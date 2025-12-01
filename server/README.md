# Backend Server

Servidor Node.js/Express com SQLite para o Langflow Agent.

## Instalação

```bash
npm install
```

## Uso

### Desenvolvimento
```bash
npm run dev
```

### Produção
```bash
npm start
```

## Variáveis de Ambiente

- `PORT` - Porta do servidor (padrão: 3001)

## Endpoints

- `GET /api/health` - Health check
- `POST /api/sessions` - Criar ou atualizar sessão
- `GET /api/sessions` - Listar todas as sessões do usuário
- `GET /api/sessions/:sessionId/messages` - Obter mensagens de uma sessão
- `POST /api/messages` - Salvar mensagem
- `DELETE /api/sessions/:sessionId` - Deletar sessão
- `DELETE /api/user/data` - Limpar todos os dados do usuário
- `POST /api/feedback` - Salvar feedback
- `GET /api/sessions/:sessionId/feedback` - Obter feedback de uma sessão
- `POST /api/langflow/chat` - Proxy para API do Langflow

## Banco de Dados

O banco de dados SQLite é criado automaticamente em `database.sqlite` na primeira execução.

### Estrutura

- **sessions**: Armazena sessões de chat
- **session_messages**: Armazena mensagens (user e agent)
- **feedbacks**: Armazena feedbacks dos usuários

