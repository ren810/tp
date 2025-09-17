require('dotenv').config();
const axios = require('axios');

const API_BASE_URL = 'http://localhost:5000/api';

// Test admin user credentials
const ADMIN_USER = {
  email: 'admin@netflix.com',
  password: 'AdminPassword123!',
  isAdmin: true
};

async function testAuthentication() {
  try {
    console.log('🔐 Testing Authentication Flow...\n');

    // Test 1: Try to register admin user
    console.log('1. 📝 Registering admin user...');
    try {
      const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, ADMIN_USER);
      console.log('✅ Admin user registered successfully');
      console.log('📧 Email:', ADMIN_USER.email);
    } catch (error) {
      if (error.response?.status === 400 && error.response.data.message?.includes('already exists')) {
        console.log('ℹ️  Admin user already exists, proceeding to login...');
      } else {
        console.error('❌ Registration failed:', error.response?.data?.message || error.message);
        throw error;
      }
    }

    // Test 2: Login as admin
    console.log('\n2. 🚪 Logging in as admin...');
    const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, {
      email: ADMIN_USER.email,
      password: ADMIN_USER.password
    });

    if (loginResponse.data.success) {
      console.log('✅ Login successful!');
      const token = loginResponse.data.data.token;
      const user = loginResponse.data.data.user;
      
      console.log('👤 User Info:');
      console.log(`   - ID: ${user.id}`);
      console.log(`   - Email: ${user.email}`);
      console.log(`   - Admin: ${user.isAdmin}`);
      console.log(`   - Token: ${token.substring(0, 20)}...`);

      // Test 3: Verify admin access
      console.log('\n3. 🛡️  Verifying admin access...');
      const adminTestResponse = await axios.get(`${API_BASE_URL}/admin/dashboard`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (adminTestResponse.data.success) {
        console.log('✅ Admin access verified!');
        console.log('📊 Dashboard stats available');
        
        // Save token for use in other tests
        require('fs').writeFileSync('admin-token.txt', token);
        console.log('💾 Token saved to admin-token.txt');

        return {
          success: true,
          token,
          user
        };
      }
    }

  } catch (error) {
    console.error('\n❌ Authentication test failed:');
    console.error('Error:', error.response?.data?.message || error.message);
    
    if (error.response?.status === 401) {
      console.log('🔍 This might be due to incorrect credentials or admin privileges');
    }
    
    return {
      success: false,
      error: error.message
    };
  }
}

// Export for use in other scripts
module.exports = { testAuthentication, ADMIN_USER, API_BASE_URL };

// Run if this file is executed directly
if (require.main === module) {
  testAuthentication();
}