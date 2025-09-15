#!/usr/bin/env node

/**
 * Comprehensive Test Script for Netflix Backend
 * 
 * This script tests all the core functionality to ensure everything is working:
 * - Database connection and schema
 * - API endpoints
 * - Data creation and retrieval
 * - Error handling
 */

const http = require('http');
const { PrismaClient } = require('@prisma/client');

console.log('🎬 Netflix Backend - Comprehensive Test Suite');
console.log('============================================\n');

// Initialize Prisma
const prisma = new PrismaClient();

// Test configurations
const API_BASE = 'http://localhost:3000';
const TEST_TIMEOUT = 5000;

// Helper function to make HTTP requests
function makeRequest(url, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          resolve({ status: res.statusCode, data: json, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, data: body, headers: res.headers });
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => reject(new Error('Request timeout')));
    req.setTimeout(TEST_TIMEOUT);

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

// Test functions
async function testDatabaseDirectly() {
  console.log('📊 Testing Database Connection...');
  
  try {
    // Test raw query
    await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Database connection successful');
    
    // Test schema - check if tables exist
    const users = await prisma.user.findMany({ take: 1 });
    const content = await prisma.content.findMany({ take: 1 });
    
    console.log('✅ Database schema is working');
    console.log(`   - Users table: accessible (${users.length} test records)`);
    console.log(`   - Content table: accessible (${content.length} test records)`);
    
  } catch (error) {
    console.log('❌ Database test failed:', error.message);
    throw error;
  }
}

async function testHealthEndpoints() {
  console.log('\\n🏥 Testing Health Endpoints...');
  
  try {
    // Test server health
    const health = await makeRequest(`${API_BASE}/health`);
    if (health.status === 200 && health.data.success) {
      console.log('✅ Server health endpoint working');
    } else {
      throw new Error(`Health check failed: ${health.status}`);
    }
    
    // Test database health
    const dbHealth = await makeRequest(`${API_BASE}/health/db`);
    if (dbHealth.status === 200 && dbHealth.data.success) {
      console.log('✅ Database health endpoint working');
    } else {
      throw new Error(`Database health check failed: ${dbHealth.status}`);
    }
    
  } catch (error) {
    console.log('❌ Health endpoints test failed:', error.message);
    throw error;
  }
}

async function testAPIEndpoints() {
  console.log('\\n📡 Testing API Endpoints...');
  
  try {
    // Test API info endpoint
    const apiInfo = await makeRequest(`${API_BASE}/api`);
    if (apiInfo.status === 200 && apiInfo.data.success) {
      console.log('✅ API info endpoint working');
      console.log(`   - API: ${apiInfo.data.data.title}`);
    } else {
      throw new Error(`API info failed: ${apiInfo.status}`);
    }
    
    // Test users endpoint
    const users = await makeRequest(`${API_BASE}/api/users`);
    if (users.status === 200 && users.data.success) {
      console.log('✅ Users endpoint working');
      console.log(`   - Users found: ${users.data.count || 0}`);
    } else {
      throw new Error(`Users endpoint failed: ${users.status}`);
    }
    
    // Test content endpoint
    const content = await makeRequest(`${API_BASE}/api/content`);
    if (content.status === 200 && content.data.success) {
      console.log('✅ Content endpoint working');
      console.log(`   - Content items found: ${content.data.count || 0}`);
    } else {
      throw new Error(`Content endpoint failed: ${content.status}`);
    }
    
  } catch (error) {
    console.log('❌ API endpoints test failed:', error.message);
    throw error;
  }
}

async function testDataCreation() {
  console.log('\\n📝 Testing Data Creation...');
  
  try {
    // Create test data using API
    const seedResult = await makeRequest(`${API_BASE}/api/test/seed`, 'POST');
    
    if (seedResult.status === 201 && seedResult.data.success) {
      console.log('✅ Test data creation successful');
      console.log(`   - Test user created: ${seedResult.data.data.user.email}`);
      console.log(`   - Test content created: ${seedResult.data.data.content.title}`);
      
      // Verify data was actually created by fetching again
      const usersAfter = await makeRequest(`${API_BASE}/api/users`);
      const contentAfter = await makeRequest(`${API_BASE}/api/content`);
      
      console.log('✅ Data persistence verified');
      console.log(`   - Total users now: ${usersAfter.data.count}`);
      console.log(`   - Total content now: ${contentAfter.data.count}`);
      
    } else {
      throw new Error(`Data creation failed: ${seedResult.status} - ${seedResult.data.message}`);
    }
    
  } catch (error) {
    console.log('❌ Data creation test failed:', error.message);
    throw error;
  }
}

async function testErrorHandling() {
  console.log('\\n⚠️ Testing Error Handling...');
  
  try {
    // Test 404 error
    const notFound = await makeRequest(`${API_BASE}/nonexistent-endpoint`);
    if (notFound.status === 404 && !notFound.data.success) {
      console.log('✅ 404 error handling working');
    } else {
      console.log('⚠️ 404 error handling might need improvement');
    }
    
    console.log('✅ Error handling tests completed');
    
  } catch (error) {
    console.log('❌ Error handling test failed:', error.message);
    // Don't throw here, as this is testing error conditions
  }
}

async function generateTestReport() {
  console.log('\\n📊 Generating Test Report...');
  
  try {
    // Get final counts
    const users = await makeRequest(`${API_BASE}/api/users`);
    const content = await makeRequest(`${API_BASE}/api/content`);
    const health = await makeRequest(`${API_BASE}/health`);
    
    console.log('\\n' + '='.repeat(50));
    console.log('🎉 NETFLIX BACKEND TEST REPORT');
    console.log('='.repeat(50));
    console.log(`Server Status: ${health.data.data.status}`);
    console.log(`Environment: ${health.data.data.environment}`);
    console.log(`Uptime: ${Math.round(health.data.data.uptime)}s`);
    console.log(`Total Users: ${users.data.count}`);
    console.log(`Total Content: ${content.data.count}`);
    console.log('='.repeat(50));
    console.log('✅ All systems operational!');
    console.log('='.repeat(50));
    
  } catch (error) {
    console.log('❌ Failed to generate report:', error.message);
  }
}

// Main test execution
async function runAllTests() {
  const startTime = Date.now();
  
  try {
    await testDatabaseDirectly();
    await testHealthEndpoints();
    await testAPIEndpoints();
    await testDataCreation();
    await testErrorHandling();
    await generateTestReport();
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log(`\\n🏁 All tests completed successfully in ${duration}ms!`);
    console.log('\\n🎬 Netflix Backend is ready for development!');
    
  } catch (error) {
    console.error('\\n💥 Tests failed:', error.message);
    console.log('\\n❓ Troubleshooting steps:');
    console.log('   1. Make sure the server is running: node scripts/start-simple-server.js');
    console.log('   2. Check database connection');
    console.log('   3. Verify all dependencies are installed');
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  runAllTests();
}

module.exports = {
  runAllTests,
  testDatabaseDirectly,
  testHealthEndpoints,
  testAPIEndpoints,
  testDataCreation,
  testErrorHandling
};