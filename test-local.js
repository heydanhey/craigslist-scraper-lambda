const { scrapeHotTubs, getHotTubsFunction } = require('./src/handler');

async function testScraper() {
  console.log('Testing Craigslist scraper locally...');
  console.log('=====================================');

  try {
    const results = await scrapeHotTubs();

    console.log('\n✅ Scraping completed successfully!');
    console.log(`📊 Found ${results.length} hot tub listings`);

    if (results.length > 0) {
      console.log('\n📋 Sample listing:');
      console.log('Title:', results[0].title);
      console.log('Price:', results[0].price);
      console.log('Location:', results[0].location);
      console.log('Link:', results[0].link);
      console.log(
        'Description preview:',
        `${results[0].description.substring(0, 100)}...`
      );
    }

    return results;
  } catch (error) {
    console.error('❌ Error during testing:', error);
    throw error;
  }
}

// Run the test if this file is executed directly
if (require.main === module) {
  testScraper()
    .then(() => {
      console.log('\n🎉 Test completed successfully!');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n💥 Test failed:', error.message);
      process.exit(1);
    });
}

// Test the GET endpoint locally
async function testGetEndpoint() {
  console.log('Testing GET endpoint locally...');
  console.log('=====================================');

  try {
    // Set up environment for testing
    process.env.HOT_TUBS_TABLE = 'craigslist-scraper-lambda-dev-hot-tubs';
    process.env.AWS_REGION = 'us-east-1';

    const results = await getHotTubsFunction();

    console.log('\n✅ GET endpoint test completed successfully!');
    console.log(`📊 Found ${results.count} active hot tub listings`);

    if (results.listings && results.listings.length > 0) {
      console.log('\n📋 Sample listing:');
      console.log('Title:', results.listings[0].title);
      console.log('Price:', results.listings[0].price);
      console.log('Location:', results.listings[0].location);
      console.log('Scraped at:', results.listings[0].scrapedAt);
    }

    return results;
  } catch (error) {
    console.error('❌ Error during GET endpoint testing:', error);
    throw error;
  }
}

// Test the HTTP handler function
async function testHttpHandler() {
  console.log('Testing HTTP handler locally...');
  console.log('=====================================');

  try {
    // Mock event and context
    const mockEvent = {
      requestContext: {
        identity: {
          sourceIp: '127.0.0.1',
        },
      },
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Content-Type': 'application/json',
      },
    };

    const mockContext = {
      functionName: 'test-function',
      functionVersion: '1',
      invokedFunctionArn: 'arn:aws:lambda:us-east-1:123456789012:function:test',
      memoryLimitInMB: '512',
      awsRequestId: 'test-request-id',
    };

    // Set up environment
    process.env.HOT_TUBS_TABLE = 'craigslist-scraper-lambda-dev-hot-tubs';
    process.env.AWS_REGION = 'us-east-1';

    const handler = require('./src/handler');
    const response = await handler.getHotTubs(mockEvent, mockContext);

    console.log('\n✅ HTTP handler test completed successfully!');
    console.log('Response:', response);
    console.log('Status Code:', response?.statusCode);
    console.log('Headers:', response?.headers);
    console.log('Body:', response?.body);

    if (response?.body) {
      const body = JSON.parse(response.body);
      console.log('Response Body:', JSON.stringify(body, null, 2));
    }

    return response;
  } catch (error) {
    console.error('❌ Error during HTTP handler testing:', error);
    throw error;
  }
}

// Test rate limiting
async function testRateLimit() {
  console.log('Testing rate limiting...');
  console.log('=====================================');

  try {
    const mockEvent = {
      requestContext: {
        identity: {
          sourceIp: '127.0.0.1',
        },
      },
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    };

    const mockContext = {
      functionName: 'test-function',
      awsRequestId: 'test-request-id',
    };

    process.env.HOT_TUBS_TABLE = 'craigslist-scraper-lambda-dev-hot-tubs';
    process.env.AWS_REGION = 'us-east-1';

    const { getHotTubs: httpHandler } = require('./src/handler');

    // Make multiple requests to test rate limiting
    console.log(
      'Making 12 requests to test rate limiting (limit is 10/min)...'
    );

    for (let i = 1; i <= 12; i++) {
      const response = await httpHandler(mockEvent, mockContext);
      console.log(`Request ${i}: Status ${response.statusCode}`);

      if (response.statusCode === 429) {
        console.log('✅ Rate limiting working! Request blocked.');
        break;
      }

      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    return true;
  } catch (error) {
    console.error('❌ Error during rate limit testing:', error);
    throw error;
  }
}

module.exports = {
  testScraper,
  testGetEndpoint,
  testHttpHandler,
  testRateLimit,
};
