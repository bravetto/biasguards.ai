/**
 * 🧪 BIASGUARD API TEST SCRIPT
 * Tests the REST API endpoints to ensure proper functionality
 */

import fetch from 'node-fetch';

const API_BASE = 'http://localhost:3002';
const DEMO_API_KEY = 'demo-free-key-12345';

// Test data
const testTexts = [
  {
    name: 'Clean Text',
    text: 'This is a simple example of neutral text without bias patterns.',
    expectedLevel: 'clean'
  },
  {
    name: 'Planning Fallacy',
    text: 'We should complete this comprehensive framework in 2 weeks with a robust timeline.',
    expectedLevel: 'high'
  },
  {
    name: 'Multiple Biases',
    text: 'Obviously, we must implement this enterprise system quickly. The standards require comprehensive compliance.',
    expectedLevel: 'high'
  }
];

// Helper function to make API requests
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': DEMO_API_KEY,
      ...options.headers
    },
    ...options
  };

  try {
    const response = await fetch(url, config);
    const data = await response.json();
    return { status: response.status, data, ok: response.ok };
  } catch (error) {
    return { status: 0, data: { error: error.message }, ok: false };
  }
}

// Test functions
async function testHealthEndpoint() {
  console.log('🏥 Testing Health Endpoint...');
  const result = await apiRequest('/api/v1/health');
  
  if (result.ok && result.data.status === 'healthy') {
    console.log('✅ Health check passed');
    console.log(`   Version: ${result.data.version}`);
    console.log(`   Uptime: ${Math.round(result.data.uptime)}s`);
  } else {
    console.log('❌ Health check failed');
    console.log('   Response:', result.data);
  }
  console.log();
}

async function testPatternsEndpoint() {
  console.log('🧩 Testing Patterns Endpoint...');
  const result = await apiRequest('/api/v1/patterns');
  
  if (result.ok && result.data.patterns) {
    console.log('✅ Patterns endpoint working');
    console.log(`   Found ${result.data.total} patterns`);
    console.log(`   User: ${result.data.apiKey} (${result.data.tier} tier)`);
    
    // Show first few patterns
    result.data.patterns.slice(0, 2).forEach(pattern => {
      console.log(`   • ${pattern.name}: ${pattern.description}`);
    });
  } else {
    console.log('❌ Patterns endpoint failed');
    console.log('   Response:', result.data);
  }
  console.log();
}

async function testAnalyzeEndpoint() {
  console.log('🔍 Testing Analyze Endpoint...');
  
  for (const test of testTexts) {
    console.log(`\n   Testing: ${test.name}`);
    console.log(`   Text: "${test.text.substring(0, 50)}..."`);
    
    const result = await apiRequest('/api/v1/analyze', {
      method: 'POST',
      body: JSON.stringify({ text: test.text })
    });
    
    if (result.ok && result.data.analysis) {
      const analysis = result.data.analysis;
      console.log(`   ✅ Analysis complete`);
      console.log(`   Level: ${analysis.level} (Score: ${analysis.totalScore}%)`);
      console.log(`   Patterns: ${analysis.detectedPatterns.length}`);
      console.log(`   Processing: ${result.data.metadata.processingTime}ms`);
      console.log(`   Confidence: ${analysis.confidence}%`);
      
      if (analysis.detectedPatterns.length > 0) {
        console.log(`   Detected:`);
        analysis.detectedPatterns.forEach(pattern => {
          console.log(`     • ${pattern.type} (${pattern.severity}, ${pattern.score} points)`);
        });
      }
    } else {
      console.log(`   ❌ Analysis failed`);
      console.log(`   Response:`, result.data);
    }
  }
  console.log();
}

async function testRateLimit() {
  console.log('⚡ Testing Rate Limiting...');
  
  // Make multiple requests quickly to test rate limiting
  const promises = Array(12).fill().map(() => 
    apiRequest('/api/v1/analyze', {
      method: 'POST',
      body: JSON.stringify({ text: 'Test rate limiting' })
    })
  );
  
  const results = await Promise.all(promises);
  const successful = results.filter(r => r.ok).length;
  const rateLimited = results.filter(r => r.status === 429).length;
  
  console.log(`   Requests: 12 total`);
  console.log(`   Successful: ${successful}`);
  console.log(`   Rate Limited: ${rateLimited}`);
  
  if (rateLimited > 0) {
    console.log('   ✅ Rate limiting working correctly');
  } else {
    console.log('   ⚠️ Rate limiting may not be working');
  }
  console.log();
}

async function testInvalidApiKey() {
  console.log('🔐 Testing API Key Validation...');
  
  const result = await apiRequest('/api/v1/patterns', {
    headers: { 'X-API-Key': 'invalid-key' }
  });
  
  if (result.status === 403) {
    console.log('   ✅ Invalid API key correctly rejected');
  } else {
    console.log('   ❌ Invalid API key not handled properly');
    console.log('   Response:', result.data);
  }
  console.log();
}

async function testMissingApiKey() {
  console.log('🚫 Testing Missing API Key...');
  
  const result = await apiRequest('/api/v1/patterns', {
    headers: {} // No API key
  });
  
  if (result.status === 401) {
    console.log('   ✅ Missing API key correctly rejected');
  } else {
    console.log('   ❌ Missing API key not handled properly');
    console.log('   Response:', result.data);
  }
  console.log();
}

// Main test runner
async function runTests() {
  console.log('🚀 BiasGuard API Test Suite');
  console.log('============================');
  console.log(`Testing API at: ${API_BASE}`);
  console.log(`Using demo key: ${DEMO_API_KEY}`);
  console.log();

  // Wait a moment for server to be ready
  await new Promise(resolve => setTimeout(resolve, 1000));

  try {
    await testHealthEndpoint();
    await testPatternsEndpoint();
    await testAnalyzeEndpoint();
    await testRateLimit();
    await testInvalidApiKey();
    await testMissingApiKey();
    
    console.log('🎉 Test Suite Complete!');
    console.log('📚 API Documentation: http://localhost:3001/api/docs');
    console.log();
  } catch (error) {
    console.error('❌ Test suite failed:', error.message);
  }
}

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runTests();
}

export { runTests };