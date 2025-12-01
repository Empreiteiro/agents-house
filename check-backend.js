// Quick script to check if backend is running
const API_BASE_URL = process.env.VITE_API_URL || 'http://localhost:3001';

async function checkBackend() {
  try {
    console.log(`Checking backend at ${API_BASE_URL}...`);
    const response = await fetch(`${API_BASE_URL}/api/health`);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Backend is running!', data);
      return true;
    } else {
      console.error('❌ Backend returned error:', response.status, response.statusText);
      return false;
    }
  } catch (error) {
    console.error('❌ Cannot connect to backend:', error.message);
    console.log('\n💡 Make sure the backend server is running:');
    console.log('   cd server');
    console.log('   npm start');
    return false;
  }
}

checkBackend();

