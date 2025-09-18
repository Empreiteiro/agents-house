import 'dotenv/config';
import pkg from 'pg';
const { Pool } = pkg;

// Configuração da conexão
const pool = new Pool({
  connectionString: process.env.SUPPORT_DATABASE_URL,
  ssl: process.env.SUPPORT_DATABASE_URL ? { rejectUnauthorized: false } : false,
});

// Função principal para executar query
async function query(sql, params = []) {
  let client;
  try {
    client = await pool.connect();
    const result = await client.query(sql, params);
    
    console.log('\n📊 Query Results:');
    console.log('='.repeat(50));
    
    if (result.rows.length === 0) {
      console.log('No results found.');
    } else {
      console.table(result.rows);
      console.log(`\n✅ Total rows: ${result.rows.length}`);
    }
    
    return result.rows;
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

// Queries pré-definidas úteis
const queries = {
  // Todos os registros
  all: () => query('SELECT * FROM analytics_events ORDER BY created_at DESC'),
  
  // Por tipo
  byType: (type) => query('SELECT * FROM analytics_events WHERE type = $1 ORDER BY created_at DESC', [type]),
  
  // Chat messages
  chats: () => query(`
    SELECT created_at, anonymous_user_id, session_id, 
           LEFT(question, 50) as question, LEFT(response, 50) as response 
    FROM analytics_events 
    WHERE type = 'chat_message' 
    ORDER BY created_at DESC LIMIT 20
  `),
  
  // Feedback
  feedback: () => query(`
    SELECT created_at, anonymous_user_id, rating, feedback_text, session_id 
    FROM analytics_events 
    WHERE type = 'feedback' 
    ORDER BY created_at DESC
  `),
  
  // Contagem por tipo
  count: () => query(`
    SELECT type, COUNT(*) as total 
    FROM analytics_events 
    GROUP BY type
  `),
  
  // Usuários únicos
  users: () => query(`
    SELECT anonymous_user_id, COUNT(*) as interactions, MAX(created_at) as last_seen
    FROM analytics_events 
    GROUP BY anonymous_user_id 
    ORDER BY interactions DESC
  `),
  
  // Últimos registros
  recent: (limit = 10) => query(`
    SELECT * FROM analytics_events 
    ORDER BY created_at DESC 
    LIMIT $1
  `, [limit]),
  
  // Por usuário específico
  user: (userId) => query(`
    SELECT * FROM analytics_events 
    WHERE anonymous_user_id = $1 
    ORDER BY created_at DESC
  `, [userId]),
  
  // Por sessão
  session: (sessionId) => query(`
    SELECT * FROM analytics_events 
    WHERE session_id = $1 
    ORDER BY created_at ASC
  `, [sessionId])
};

// Obter parâmetros da linha de comando
const [,, command, ...args] = process.argv;

// Executar query baseada no comando
async function main() {
  console.log('🔍 Querying analytics_events table...\n');
  
  if (!command) {
    console.log('📖 Available commands:');
    console.log('  npm run query all              - All records');
    console.log('  npm run query chats            - Chat messages');
    console.log('  npm run query feedback         - Feedback records');
    console.log('  npm run query count            - Count by type');
    console.log('  npm run query users            - Unique users');
    console.log('  npm run query recent [limit]   - Recent records (default: 10)');
    console.log('  npm run query user <user_id>   - Records for specific user');
    console.log('  npm run query session <id>     - Records for specific session');
    console.log('  npm run query custom "SQL"     - Custom SQL query');
    return;
  }

  switch (command) {
    case 'all':
      await queries.all();
      break;
    case 'chats':
      await queries.chats();
      break;
    case 'feedback':
      await queries.feedback();
      break;
    case 'count':
      await queries.count();
      break;
    case 'users':
      await queries.users();
      break;
    case 'recent':
      await queries.recent(parseInt(args[0]) || 10);
      break;
    case 'user':
      if (!args[0]) {
        console.log('❌ Please provide user ID');
        return;
      }
      await queries.user(args[0]);
      break;
    case 'session':
      if (!args[0]) {
        console.log('❌ Please provide session ID');
        return;
      }
      await queries.session(args[0]);
      break;
    case 'custom':
      if (!args[0]) {
        console.log('❌ Please provide SQL query');
        return;
      }
      await query(args[0]);
      break;
    default:
      console.log(`❌ Unknown command: ${command}`);
      console.log('Use "npm run query" to see available commands');
  }
}

main(); 