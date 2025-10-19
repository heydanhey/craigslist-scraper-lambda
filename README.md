# Craigslist Hot Tub Scraper - AWS Lambda

A serverless AWS Lambda function that scrapes Craigslist for hot tub listings and provides a secure HTTP API to access the data.

## Features

- 🏊 **Automated Scraping**: Daily scheduled scraping of Craigslist hot tub listings
- 🌍 **Configurable Locations**: Currently set to Chicago (easily expandable)
- 🔒 **Secure API**: HTTP GET endpoint with rate limiting and bot protection
- 📊 **Structured Data**: Returns JSON with listings, prices, locations, and descriptions
- 💾 **DynamoDB Storage**: Automatic data persistence with 30-day TTL
- 🚀 **Easy Deployment**: One-command deployment to AWS with Serverless Framework
- 🔄 **Built-in Security**: Rate limiting (10 requests/minute) and bot detection
- 📈 **Cost Effective**: ~$0.76/year estimated cost

## Project Structure

```
craigslist-scraper-lambda/
├── src/
│   └── handler.js          # Main Lambda function
├── package.json            # Dependencies and scripts
├── serverless.yml          # Serverless Framework config
├── test-local.js           # Local testing script
├── .gitignore              # Git ignore rules
└── README.md               # This file
```

## Prerequisites

- **Node.js 20.x** (required for compatibility)
- npm or yarn
- AWS CLI configured with appropriate credentials
- Serverless Framework installed globally

## Installation

1. **Clone or navigate to the project directory:**

   ```bash
   cd craigslist-scraper-lambda
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Install Serverless Framework globally (if not already installed):**

   ```bash
   npm install -g serverless
   ```

4. **Configure AWS credentials:**
   ```bash
   aws configure
   ```
   Or set environment variables:
   ```bash
   export AWS_ACCESS_KEY_ID=your_access_key
   export AWS_SECRET_ACCESS_KEY=your_secret_key
   export AWS_DEFAULT_REGION=us-east-1
   ```

## Local Development

### Quick Test

Run the scraper locally without AWS:

```bash
npm test
```

### Function Testing

Test individual functions:

```bash
npm run test:scraper    # Test scraper function
npm run test:get        # Test GET function
npm run test:http       # Test HTTP handler
npm run test:rate       # Test rate limiting
```

### Local Serverless Testing

Start the local serverless environment:

```bash
npm start
```

This will start a local server at `http://localhost:3000` with the following endpoints:

- `GET http://localhost:3000/dev/hot-tubs` - Get hot tub listings (requires browser User-Agent)

**Note**: Serverless-offline may have compatibility issues. Use direct function testing for reliable results.

### Invoke Function Locally

Test the Lambda function directly:

```bash
npm run invoke:local
```

## Deployment

### Deploy to Development

```bash
npm run deploy:dev
```

### Deploy to Production

```bash
npm run deploy:prod
```

### Deploy to Default Stage

```bash
npm run deploy
```

## Usage

### After Deployment

Once deployed, you can access your function via HTTP:

```bash
# Get the endpoint URL from deployment output, then:
curl -H "User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" \
     https://your-api-gateway-url/dev/hot-tubs
```

### Browser Usage

```javascript
fetch('https://your-api-gateway-url/dev/hot-tubs', {
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
  },
})
  .then(response => response.json())
  .then(data => console.log(data));
```

### Response Format

```json
{
  "success": true,
  "count": 1,
  "listings": [
    {
      "id": "0cd8c019cccc1f612bddfddffb95e618",
      "title": "Free stuff - inflat hot tub, queen bed, lots of other stuff",
      "price": "$0",
      "location": "Lisle",
      "link": "https://chicago.craigslist.org/chc/zip/d/chicago-free-stuff-inflat-hot-tub-queen/7885996710.html",
      "imageLink": "https://images.craigslist.org/00a0a_5jQ6dRN3kj8_0CI0lN_600x450.jpg",
      "description": "Im clearing out my storage locker and have an inflatable hot tub...",
      "scrapedAt": "2025-10-13T02:17:42.076Z",
      "ttl": 1762913862
    }
  ],
  "timestamp": "2025-10-13T04:49:00.000Z"
}
```

### Rate Limiting

- **Limit**: 10 requests per minute per client
- **Exceeded Response**: HTTP 429 with retry-after header
- **Client Identification**: Based on IP address or User-Agent

## Configuration

### Adding More Locations

Edit `src/handler.js` and modify the `locations` array:

```javascript
const locations = ['chicago', 'newyork', 'losangeles'];
```

### Modifying Search Query

Change the search term in the URL construction:

```javascript
const url = `https://${location}.craigslist.org/search/zip?query=your+search+term`;
```

### Function Settings

Modify `serverless.yml` to adjust:

- Memory size
- Timeout duration
- Runtime version
- Environment variables

## Monitoring and Logs

### View Logs

```bash
npm run logs
```

### Remove Deployment

```bash
npm run remove
```

## Available Scripts

### Testing

- `npm test` - Run local scraper test
- `npm run test:scraper` - Test scraper function
- `npm run test:get` - Test GET function
- `npm run test:http` - Test HTTP handler
- `npm run test:rate` - Test rate limiting

### Development

- `npm start` - Start local serverless environment
- `npm run invoke:local` - Invoke function locally
- `npm run invoke:remote` - Invoke deployed function

### Deployment

- `npm run deploy` - Deploy to default stage
- `npm run deploy:dev` - Deploy to development stage
- `npm run deploy:prod` - Deploy to production stage

### Monitoring

- `npm run logs` - View function logs
- `npm run remove` - Remove deployment

## Important Notes

⚠️ **Rate Limiting**: The scraper includes a 1-second delay between requests to be respectful to Craigslist's servers.

⚠️ **API Security**: The HTTP endpoint includes rate limiting (10 requests/minute) and requires browser-like User-Agent headers.

⚠️ **Legal Compliance**: Make sure your scraping activities comply with Craigslist's Terms of Service and robots.txt.

⚠️ **Error Handling**: The function includes comprehensive error handling, but network issues or changes to Craigslist's HTML structure may cause failures.

⚠️ **Node.js Version**: Requires Node.js 20.x for compatibility with dependencies.

⚠️ **Cost**: Estimated annual cost is ~$0.76/year for the complete setup.

## Troubleshooting

### Common Issues

1. **Permission Denied**: Ensure your AWS credentials have the necessary permissions for Lambda, API Gateway, and CloudFormation.

2. **Timeout Errors**: Increase the timeout in `serverless.yml` if scraping takes longer than expected.

3. **Memory Issues**: Increase memory allocation if the function runs out of memory.

4. **Network Errors**: Check your internet connection and Craigslist's availability.

5. **Node.js Version Issues**: Ensure you're using Node.js 20.x. Use `nvm use 20` if you have multiple versions.

6. **Serverless-Offline Issues**: If local testing fails, use direct function testing with `npm run test:*` commands.

7. **401 Unauthorized**: Ensure you're sending a browser-like User-Agent header with your requests.

8. **429 Rate Limited**: Wait 1 minute before making more requests (10 requests/minute limit).

### Debug Mode

Add more logging by modifying the console.log statements in `src/handler.js`.

### Finding Your Deployed URL

After deployment, look for the `endpoint:` line in the output:

```bash
npm run deploy:dev
# Look for: endpoint: GET - https://abc123.execute-api.us-east-1.amazonaws.com/dev/hot-tubs
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test locally
5. Submit a pull request

## License

MIT License - see LICENSE file for details.
