# Database Query Scripts

Scripts para fazer queries na tabela `analytics_events` usando a connection string do arquivo `.env`.

## 🚀 Como usar

### 1. Script Completo de Analytics
Executa várias queries úteis automaticamente:
```bash
npm run analytics:query
```

**Mostra:**
- ✅ Total de registros
- 📋 Últimos 10 registros  
- 📊 Resumo por tipo (chat_message, feedback)
- 📅 Atividade diária (últimos 7 dias)
- 💬 Mensagens de chat recentes
- ⭐ Feedback recebido
- 👥 Usuários mais ativos

### 2. Script Simples para Queries Específicas
Para queries rápidas e direcionadas:
```bash
npm run query [comando] [parâmetros]
```

## 📖 Comandos Disponíveis

### Comandos Básicos
```bash
# Ver todos os comandos disponíveis
npm run query

# Todos os registros
npm run query all

# Últimos registros (padrão: 10)
npm run query recent
npm run query recent 5

# Contagem por tipo
npm run query count
```

### Queries por Tipo
```bash
# Apenas mensagens de chat
npm run query chats

# Apenas feedback
npm run query feedback

# Usuários únicos e suas atividades
npm run query users
```

### Queries Específicas
```bash
# Por usuário específico
npm run query user user_abc123_1705331045123

# Por sessão específica
npm run query session session-uuid-here

# Query SQL customizada
npm run query custom "SELECT COUNT(*) FROM analytics_events WHERE type = 'feedback'"
```

## 📊 Exemplos de Output

### Contagem por Tipo
```
📊 Query Results:
==================================================
┌─────────┬──────────────┬───────┐
│ (index) │     type     │ total │
├─────────┼──────────────┼───────┤
│    0    │ chat_message │  245  │
│    1    │  feedback    │   18  │
└─────────┴──────────────┴───────┘

✅ Total rows: 2
```

### Chat Messages
```
📊 Query Results:
==================================================
┌─────────┬─────────────────────────┬─────────────────────┬─────────────────┬────────────────────────────────────────────────┐
│ (index) │       created_at        │  anonymous_user_id  │   session_id    │                   question                     │
├─────────┼─────────────────────────┼─────────────────────┼─────────────────┼────────────────────────────────────────────────┤
│    0    │ 2024-01-15T14:30:45.123Z│ user_abc123_1234567 │ session-uuid-1  │ How do I install Langflow?                     │
│    1    │ 2024-01-15T14:28:12.456Z│ user_def456_7890123 │ session-uuid-2  │ What are the requirements for deployment?      │
└─────────┴─────────────────────────┴─────────────────────┴─────────────────┴────────────────────────────────────────────────┘
```

## ⚙️ Configuração

Os scripts usam automaticamente:
- ✅ **Connection string** do `process.env.SUPPORT_DATABASE_URL`
- ✅ **Configuração SSL** para bancos na nuvem (DigitalOcean, etc.)
- ✅ **Tratamento de erro** com conexão segura

## 🔧 Troubleshooting

### Erro de Conexão
```bash
❌ Failed to connect to database!
```
**Solução:** Verifique se `SUPPORT_DATABASE_URL` está configurado no `.env`

### Tabela Não Existe
```bash
❌ Table analytics_events does not exist!
```
**Solução:** Execute o analytics server primeiro para criar as tabelas:
```bash
npm run server:dev
```

### Query Error
```bash
❌ Query error: syntax error at or near...
```
**Solução:** Verifique a sintaxe SQL ao usar `custom` queries.

## 💡 Dicas

1. **Start small**: Use `npm run query count` para verificar se há dados
2. **Check recent**: Use `npm run query recent 5` para ver os últimos registros
3. **Custom queries**: Teste queries complexas com `npm run query custom "SQL"`
4. **User tracking**: Use `npm run query users` para ver atividade dos usuários
5. **Session analysis**: Use `npm run query session <id>` para analisar conversas completas 