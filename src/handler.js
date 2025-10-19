const cheerio = require('cheerio');
const fetch = require('node-fetch');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  ScanCommand,
} = require('@aws-sdk/lib-dynamodb');
const crypto = require('crypto');

// Initialize DynamoDB client
const dynamoClient = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
});
const docClient = DynamoDBDocumentClient.from(dynamoClient);

const locations = [
  'newyork',
  'losangeles',
  'dallas',
  'denver',
  'phoenix',
  'sanfrancisco',
  'seattle',
  'washington',
  'boston',
  'miami',
  'orlando',
  'tampa',
  'charlotte',
  'atlanta',
  'nashville',
  'chicago',
  'newyork',
  'losangeles',
  'dallas',
  'denver',
  'phoenix',
  'sanfrancisco',
  'seattle',
  'washington',
  'boston',
  'miami',
  'orlando',
  'tampa',
  'charlotte',
  'atlanta',
  'nashville',
];

// Function to create hot tub record in DynamoDB
async function createHotTub(hotTubData) {
  try {
    // Create a unique ID based on the link to prevent duplicates
    const id = crypto.createHash('md5').update(hotTubData.link).digest('hex');

    // Check if this listing already exists
    const existingItem = await docClient.send(
      new GetCommand({
        TableName: process.env.HOT_TUBS_TABLE,
        Key: { id },
      })
    );

    if (existingItem.Item) {
      console.log(`Hot tub listing already exists: ${hotTubData.title}`);
      return { ...hotTubData, id, exists: true };
    }

    // Prepare the item for DynamoDB
    const item = {
      id,
      ...hotTubData,
      scrapedAt: new Date().toISOString(),
      ttl: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60, // 30 days TTL
    };

    // Save to DynamoDB
    await docClient.send(
      new PutCommand({
        TableName: process.env.HOT_TUBS_TABLE,
        Item: item,
      })
    );

    console.log(`Created new hot tub record: ${hotTubData.title}`);
    return { ...hotTubData, id, exists: false };
  } catch (error) {
    console.error('Error creating hot tub record:', error);
    throw error;
  }
}

async function scrapeHotTubs() {
  const fhts = [];

  for (const location of locations) {
    const url = `https://${location}.craigslist.org/search/zip?query=hot+tub`;

    try {
      console.log(`Scraping ${location}...`);
      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      const listings = $('li.cl-static-search-result');

      console.log(`Found ${listings.length} listings in ${location}`);

      for (let i = 0; i < listings.length; i++) {
        const listing = listings[i];
        const title = $(listing).find('.title').text().trim();
        const price = $(listing).find('.price').text().trim();
        const listingLocation = $(listing).find('.location').text().trim();
        const link = $(listing).find('a').attr('href');

        if (!link) continue;

        try {
          console.log(`Processing listing ${i + 1}: ${title}`);

          const pageResponse = await fetch(link, {
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            },
          });

          if (!pageResponse.ok) {
            console.warn(`Failed to fetch listing page: ${link}`);
            continue;
          }

          const pageHtml = await pageResponse.text();
          const page$ = cheerio.load(pageHtml);

          const imageLink =
            page$('img').length > 0 ? page$('img').first().attr('src') : '';
          const description = page$('section#postingbody')
            .text()
            .replace('QR Code Link to This Post', '')
            .trim();

          const hotTubData = {
            link: link.trim(),
            imageLink: imageLink.trim(),
            title: title.trim(),
            description: description.trim(),
            location: listingLocation.trim(),
            price: price.trim(),
          };

          fhts.push(hotTubData);
          await createHotTub(hotTubData);

          // Add delay to be respectful to Craigslist
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          console.error(`Error processing listing ${link}:`, error);
        }
      }
    } catch (error) {
      console.error(`Error scraping ${location}:`, error);
    }
  }

  return fhts;
}

// AWS Lambda handler
exports.handler = async (event, _context) => {
  console.log('Starting scheduled Craigslist hot tub scraper...');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    const results = await scrapeHotTubs();

    console.log(
      `Scraping completed successfully. Found ${results.length} hot tub listings.`
    );

    return {
      success: true,
      message: 'Scraping completed successfully',
      count: results.length,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Error in Lambda handler:', error);

    return {
      success: false,
      error: 'Scraping failed',
      message: error.message,
      timestamp: new Date().toISOString(),
    };
  }
};

// Function to get all active hot tub listings
async function getHotTubs() {
  try {
    console.log('Fetching active hot tub listings...');

    // Scan the table to get all active records (not expired by TTL)
    const result = await docClient.send(
      new ScanCommand({
        TableName: process.env.HOT_TUBS_TABLE,
        FilterExpression: '#ttl > :currentTime',
        ExpressionAttributeNames: {
          '#ttl': 'ttl',
        },
        ExpressionAttributeValues: {
          ':currentTime': Math.floor(Date.now() / 1000),
        },
      })
    );

    console.log(`Found ${result.Items.length} active hot tub listings`);

    return {
      success: true,
      count: result.Items.length,
      listings: result.Items,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Error fetching hot tub listings:', error);
    throw error;
  }
}

// Simple in-memory rate limiting (for demo purposes)
// In production, consider using DynamoDB or Redis for distributed rate limiting
const rateLimitStore = new Map();

function checkRateLimit(clientId) {
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute window
  const maxRequests = 10; // 10 requests per minute

  if (!rateLimitStore.has(clientId)) {
    rateLimitStore.set(clientId, { count: 1, resetTime: now + windowMs });
    return true;
  }

  const clientData = rateLimitStore.get(clientId);

  if (now > clientData.resetTime) {
    // Reset the window
    rateLimitStore.set(clientId, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (clientData.count >= maxRequests) {
    return false; // Rate limit exceeded
  }

  clientData.count++;
  return true;
}

// HTTP GET handler for API Gateway
exports.getHotTubs = async (event, _context) => {
  console.log('GET /hot-tubs endpoint called');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    // Extract client identifier (IP address or user agent)
    const clientId =
      event.requestContext?.identity?.sourceIp ||
      event.headers?.['X-Forwarded-For'] ||
      event.headers?.['User-Agent'] ||
      'unknown';

    // Check rate limit
    if (!checkRateLimit(clientId)) {
      console.log('Rate limit exceeded for client:', clientId);
      return {
        statusCode: 429,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Retry-After': '60',
        },
        body: JSON.stringify({
          success: false,
          error: 'Rate limit exceeded',
          message: 'Too many requests. Please try again later.',
          timestamp: new Date().toISOString(),
        }),
      };
    }

    const result = await getHotTubs();

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
      },
      body: JSON.stringify(result),
    };
  } catch (error) {
    console.error('Error in GET handler:', error);

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        success: false,
        error: 'Failed to fetch hot tub listings',
        message: error.message,
        timestamp: new Date().toISOString(),
      }),
    };
  }
};

// Simple authorizer function
exports.authorizer = async (event, _context) => {
  console.log('Authorizer called');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    const headers = event.headers || {};
    const userAgent = headers['User-Agent'] || headers['user-agent'] || '';
    const authorization = headers['Authorization'] || headers['authorization'] || '';

    // Check for valid authorization header (optional)
    if (authorization && authorization !== 'free-hot-tub') {
      console.log('Invalid authorization token:', authorization);
      return generatePolicy('user', 'Deny', event.methodArn);
    }

    // Block obvious bots and crawlers
    const botPatterns = [
      'bot',
      'crawler',
      'spider',
      'scraper',
      'curl',
      'wget',
      'python-requests',
      'node-fetch',
      'axios',
      'postman',
    ];

    const isBot = botPatterns.some(pattern =>
      userAgent.toLowerCase().includes(pattern)
    );

    if (isBot) {
      console.log('Blocked bot request:', userAgent);
      return generatePolicy('user', 'Deny', event.methodArn);
    }

    // Allow requests with proper browser headers
    const hasValidBrowserHeaders =
      userAgent.includes('Mozilla') ||
      userAgent.includes('Chrome') ||
      userAgent.includes('Safari') ||
      userAgent.includes('Firefox');

    if (!hasValidBrowserHeaders) {
      console.log('Blocked non-browser request:', userAgent);
      return generatePolicy('user', 'Deny', event.methodArn);
    }

    // Optional: Check referer/origin (uncomment if you want to restrict to specific domains)
    // const allowedDomains = ['yourdomain.com', 'localhost:3000'];
    // const isValidDomain = allowedDomains.some(domain =>
    //   referer.includes(domain) || origin.includes(domain)
    // );
    //
    // if (!isValidDomain) {
    //   console.log('Blocked request from unauthorized domain:', { referer, origin });
    //   return generatePolicy('user', 'Deny', event.methodArn);
    // }

    console.log('Request authorized');
    return generatePolicy('user', 'Allow', event.methodArn);
  } catch (error) {
    console.error('Error in authorizer:', error);
    return generatePolicy('user', 'Deny', event.methodArn);
  }
};

// Helper function to generate IAM policy
function generatePolicy(principalId, effect, resource) {
  const authResponse = {
    principalId,
  };

  if (effect && resource) {
    const policyDocument = {
      Version: '2012-10-17',
      Statement: [
        {
          Action: 'execute-api:Invoke',
          Effect: effect,
          Resource: resource,
        },
      ],
    };
    authResponse.policyDocument = policyDocument;
  }

  return authResponse;
}

// Export for local testing
module.exports.scrapeHotTubs = scrapeHotTubs;
module.exports.getHotTubs = exports.getHotTubs; // HTTP handler
module.exports.getHotTubsFunction = getHotTubs; // Raw function
module.exports.authorizer = exports.authorizer;
