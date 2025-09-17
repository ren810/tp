require('dotenv').config();
const cloudinary = require('cloudinary').v2;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Test Cloudinary connection
async function testCloudinary() {
  try {
    console.log('🧪 Testing Cloudinary connection...');
    console.log(`📋 Cloud Name: ${process.env.CLOUDINARY_CLOUD_NAME}`);
    console.log(`🔑 API Key: ${process.env.CLOUDINARY_API_KEY}`);
    
    // Test API connection
    const result = await cloudinary.api.ping();
    console.log('✅ Cloudinary connection successful!');
    console.log('📊 Response:', result);
    
    // Test resources (optional - shows your upload quota)
    try {
      const usage = await cloudinary.api.usage();
      console.log('💾 Storage Usage:');
      console.log(`   - Credits used: ${usage.credits.used || 0}/${usage.credits.limit || 'unlimited'}`);
      console.log(`   - Storage used: ${Math.round((usage.storage.used || 0) / 1024 / 1024)} MB`);
      console.log(`   - Bandwidth used: ${Math.round((usage.bandwidth.used || 0) / 1024 / 1024)} MB`);
    } catch (usageError) {
      console.log('ℹ️  Usage info not available (this is normal for free accounts)');
    }
    
  } catch (error) {
    console.error('❌ Cloudinary connection failed:');
    console.error('Error:', error.message);
    
    if (error.message.includes('Invalid API key')) {
      console.log('🔍 Please check your API Key and API Secret');
    } else if (error.message.includes('Not authorized')) {
      console.log('🔍 Please check your Cloud Name');
    }
  }
}

testCloudinary();