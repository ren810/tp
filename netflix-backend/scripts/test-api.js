const { spawn } = require('child_process');
const http = require('http');

console.log('🚀 Starting Netflix Backend API Test');

// Function to test an endpoint
async function testEndpoint(url, expectedStatus = 200) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          console.log(`✅ ${url} - Status: ${res.statusCode}, Success: ${json.success}`);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          console.log(`❌ ${url} - Status: ${res.statusCode}, Invalid JSON`);
          reject(e);
        }
      });
    });
    
    req.on('error', (err) => {
      console.log(`❌ ${url} - Connection failed: ${err.message}`);
      reject(err);
    });
  });
}

// Function to test POST endpoint
async function testPostEndpoint(path, data = {}) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => responseData += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(responseData);
          console.log(`✅ POST ${path} - Status: ${res.statusCode}, Success: ${json.success}`);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          console.log(`❌ POST ${path} - Status: ${res.statusCode}, Invalid JSON`);
          reject(e);
        }
      });
    });

    req.on('error', (err) => {
      console.log(`❌ POST ${path} - Connection failed: ${err.message}`);
      reject(err);
    });

    req.write(postData);
    req.end();
  });
}

async function runTests() {
  console.log('📊 Running API Tests...\n');

  try {
    // Test basic endpoints
    await testEndpoint('http://localhost:3000/health');
    await testEndpoint('http://localhost:3000/health/db');
    await testEndpoint('http://localhost:3000/api');
    
    // Test API endpoints
    await testEndpoint('http://localhost:3000/api/users');
    await testEndpoint('http://localhost:3000/api/content');
    
    // Test POST endpoint to create test data
    await testPostEndpoint('/api/test/seed');
    
    // Test users and content again to see if we have data now
    console.log('\n📈 Testing after data creation...');
    await testEndpoint('http://localhost:3000/api/users');
    await testEndpoint('http://localhost:3000/api/content');
    
    console.log('\n🎉 All API tests completed successfully!');
    
  } catch (error) {
    console.error('\n❌ API tests failed:', error.message);
  }
}

// Wait for server to start, then run tests
console.log('⏳ Waiting for server to start...');
setTimeout(runTests, 3000);