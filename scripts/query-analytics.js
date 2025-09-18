import 'dotenv/config';
import pkg from 'pg';
const { Pool } = pkg;

// Configuração do banco usando a connection string do .env
const pool = new Pool({
  connectionString: process.env.SUPPORT_DATABASE_URL,
  ssl: process.env.SUPPORT_DATABASE_URL ? {
    rejectUnauthorized: false
  } : false,
  connectionTimeoutMillis: 10000,
});

// Função para executar queries
async function executeQuery(query, params = []) {
  try {
    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();
    return result;
  } catch (error) {
    console.error('❌ Query error:', error.message);
    return null;
  }
}

// Função para exibir resultados formatados
function displayResults(title, result) {
  console.log(`\n📊 ${title}`);
  console.log('='.repeat(50));
  
  if (!result || result.rows.length === 0) {
    console.log('No data found.');
    return;
  }
  
  result.rows.forEach((row, index) => {
    console.log(`\n${index + 1}. Record:`);
    Object.entries(row).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        console.log(`   ${key}: ${value}`);
      }
    });
  });
  
  console.log(`\nTotal records: ${result.rows.length}`);
}

// Queries principais
async function runQueries() {
  console.log('🔍 Querying Analytics Database...');
  console.log('Using connection:', process.env.SUPPORT_DATABASE_URL ? 'Custom URL' : 'Not configured');

  // 1. Verificar se a tabela existe
  const tableExists = await executeQuery(`
    SELECT EXISTS (
      SELECT FROM information_schema.tables 
      WHERE table_name = 'analytics_events'
    );
  `);
  
  if (!tableExists || !tableExists.rows[0].exists) {
    console.log('❌ Table analytics_events does not exist!');
    return;
  }
  
  console.log('✅ Table analytics_events found!');

  // 2. Contar total de registros
  const totalCount = await executeQuery('SELECT COUNT(*) as total FROM analytics_events');
  if (totalCount) {
    console.log(`\n📈 Total Records: ${totalCount.rows[0].total}`);
  }

  // 3. Últimos 10 registros
  const latestRecords = await executeQuery(`
    SELECT * FROM analytics_events 
    ORDER BY created_at DESC 
    LIMIT 10
  `);
  displayResults('Latest 10 Records', latestRecords);

  // 4. Resumo por tipo
  const typeSummary = await executeQuery(`
    SELECT 
      type,
      COUNT(*) as count,
      COUNT(DISTINCT anonymous_user_id) as unique_users,
      COUNT(DISTINCT session_id) as unique_sessions
    FROM analytics_events 
    GROUP BY type 
    ORDER BY count DESC
  `);
  displayResults('Summary by Type', typeSummary);

  // 5. Atividade por dia (últimos 7 dias)
  const dailyActivity = await executeQuery(`
    SELECT 
      DATE(created_at) as date,
      COUNT(*) as events,
      COUNT(DISTINCT anonymous_user_id) as unique_users
    FROM analytics_events 
    WHERE created_at >= NOW() - INTERVAL '7 days'
    GROUP BY DATE(created_at)
    ORDER BY date DESC
  `);
  displayResults('Daily Activity (Last 7 Days)', dailyActivity);

  // 6. Mensagens de chat mais recentes
  const recentChats = await executeQuery(`
    SELECT 
      created_at,
      anonymous_user_id,
      session_id,
      LEFT(question, 100) as question_preview,
      LEFT(response, 100) as response_preview
    FROM analytics_events 
    WHERE type = 'chat_message'
    ORDER BY created_at DESC 
    LIMIT 5
  `);
  displayResults('Recent Chat Messages', recentChats);

  // 7. Feedback recebido
  const recentFeedback = await executeQuery(`
    SELECT 
      created_at,
      rating,
      feedback_text,
      session_id
    FROM analytics_events 
    WHERE type = 'feedback' AND rating IS NOT NULL
    ORDER BY created_at DESC 
    LIMIT 5
  `);
  displayResults('Recent Feedback', recentFeedback);

  // 8. Usuários mais ativos
  const activeUsers = await executeQuery(`
    SELECT 
      anonymous_user_id,
      COUNT(*) as total_interactions,
      COUNT(CASE WHEN type = 'chat_message' THEN 1 END) as chat_messages,
      COUNT(CASE WHEN type = 'feedback' THEN 1 END) as feedback_given,
      MAX(created_at) as last_activity
    FROM analytics_events 
    GROUP BY anonymous_user_id
    HAVING COUNT(*) > 1
    ORDER BY total_interactions DESC 
    LIMIT 5
  `);
  displayResults('Most Active Users', activeUsers);
}

// Função para query customizada
async function customQuery(queryString) {
  console.log(`\n🔍 Custom Query: ${queryString}`);
  const result = await executeQuery(queryString);
  displayResults('Custom Query Results', result);
}

// Função principal
async function main() {
  try {
    // Testar conexão
    const testConnection = await executeQuery('SELECT NOW() as current_time');
    if (!testConnection) {
      console.log('❌ Failed to connect to database!');
      process.exit(1);
    }
    
    console.log('✅ Connected to database successfully!');
    console.log(`⏰ Current database time: ${testConnection.rows[0].current_time}`);
    
    // Executar queries padrão
    await runQueries();
    
    // Exemplo de query customizada
    // Descomente a linha abaixo para testar:
    // await customQuery("SELECT type, COUNT(*) FROM analytics_events GROUP BY type");
    
  } catch (error) {
    console.error('❌ Script error:', error.message);
  } finally {
    await pool.end();
    console.log('\n✅ Database connection closed.');
  }
}

// Executar o script
main(); 