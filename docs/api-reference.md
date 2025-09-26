# API Reference: Shopee Article Generator

This document provides detailed information about the APIs and services used by the Shopee Article Generator system.

## OpenAI API

### Authentication
```javascript
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});
```

### Chat Completions API
**Endpoint**: `https://api.openai.com/v1/chat/completions`

**Request Format**:
```javascript
const response = await openai.chat.completions.create({
  model: 'gpt-3.5-turbo',
  messages: [
    {
      role: 'system',
      content: 'You are an expert Indonesian product reviewer...'
    },
    {
      role: 'user',
      content: 'Create a comprehensive review for: {productTitle}...'
    }
  ],
  max_tokens: 1000,
  temperature: 0.7,
  top_p: 1,
  frequency_penalty: 0.5,
  presence_penalty: 0.3
});
```

**Response Format**:
```javascript
{
  choices: [{
    message: {
      content: 'Generated article content...'
    }
  }],
  usage: {
    prompt_tokens: 100,
    completion_tokens: 500,
    total_tokens: 600
  }
}
```

### Rate Limits
- **Free Tier**: 3 requests per minute
- **Paid Tier**: 60 requests per minute
- **Burst Limit**: 500 requests per minute

### Error Handling
```javascript
try {
  const response = await openai.chat.completions.create(request);
} catch (error) {
  if (error.code === 'rate_limit_exceeded') {
    // Handle rate limiting
    await new Promise(resolve => setTimeout(resolve, 60000));
  } else if (error.code === 'insufficient_quota') {
    // Handle quota exceeded
    throw new Error('OpenAI quota exceeded');
  }
}
```

## Google Blogger API v3

### Authentication
```javascript
const auth = new google.auth.GoogleAuth({
  credentials: JSON.parse(process.env.GOOGLE_CREDENTIALS),
  scopes: ['https://www.googleapis.com/auth/blogger']
});

const blogger = google.blogger({
  version: 'v3',
  auth: auth
});
```

### Get Blog Information
**Endpoint**: `GET /v3/blogs/{blogId}`

```javascript
const blogInfo = await blogger.blogs.get({
  blogId: process.env.BLOG_ID
});
```

**Response**:
```javascript
{
  id: 'blog-id',
  title: 'Blog Title',
  url: 'https://blog.blogspot.com',
  description: 'Blog description',
  published: '2024-01-01T00:00:00Z',
  updated: '2024-01-01T00:00:00Z'
}
```

### Create Blog Post
**Endpoint**: `POST /v3/blogs/{blogId}/posts`

```javascript
const blogPost = await blogger.posts.insert({
  blogId: process.env.BLOG_ID,
  resource: {
    title: 'Article Title',
    content: 'Article content with HTML formatting',
    labels: ['tag1', 'tag2'],
    customMetaData: {
      description: 'Meta description',
      keywords: 'keyword1, keyword2'
    }
  }
});
```

**Response**:
```javascript
{
  id: 'post-id',
  title: 'Article Title',
  url: 'https://blog.blogspot.com/post-url',
  published: '2024-01-01T00:00:00Z',
  updated: '2024-01-01T00:00:00Z'
}
```

### List Blog Posts
**Endpoint**: `GET /v3/blogs/{blogId}/posts`

```javascript
const posts = await blogger.posts.list({
  blogId: process.env.BLOG_ID,
  maxResults: 50,
  status: 'live'
});
```

### Update Blog Post
**Endpoint**: `PUT /v3/blogs/{blogId}/posts/{postId}`

```javascript
const updatedPost = await blogger.posts.update({
  blogId: process.env.BLOG_ID,
  postId: 'post-id',
  resource: {
    title: 'Updated Title',
    content: 'Updated content'
  }
});
```

### Delete Blog Post
**Endpoint**: `DELETE /v3/blogs/{blogId}/posts/{postId}`

```javascript
await blogger.posts.delete({
  blogId: process.env.BLOG_ID,
  postId: 'post-id'
});
```

## Google Sheets API v4

### Authentication
```javascript
const auth = new google.auth.GoogleAuth({
  credentials: JSON.parse(process.env.GOOGLE_CREDENTIALS),
  scopes: ['https://www.googleapis.com/auth/spreadsheets']
});

const sheets = google.sheets({
  version: 'v4',
  auth: auth
});
```

### Get Spreadsheet Information
**Endpoint**: `GET /v4/spreadsheets/{spreadsheetId}`

```javascript
const spreadsheet = await sheets.spreadsheets.get({
  spreadsheetId: process.env.SHEET_ID
});
```

**Response**:
```javascript
{
  properties: {
    title: 'Spreadsheet Title',
    locale: 'en_US',
    timeZone: 'America/New_York'
  },
  sheets: [{
    properties: {
      title: 'Sheet1',
      sheetId: 0
    }
  }]
}
```

### Read Values
**Endpoint**: `GET /v4/spreadsheets/{spreadsheetId}/values/{range}`

```javascript
const values = await sheets.spreadsheets.values.get({
  spreadsheetId: process.env.SHEET_ID,
  range: 'Sheet1!A1:Z100'
});
```

**Response**:
```javascript
{
  values: [
    ['Header1', 'Header2', 'Header3'],
    ['Value1', 'Value2', 'Value3']
  ]
}
```

### Append Values
**Endpoint**: `POST /v4/spreadsheets/{spreadsheetId}/values/{range}:append`

```javascript
const result = await sheets.spreadsheets.values.append({
  spreadsheetId: process.env.SHEET_ID,
  range: 'Sheet1!A:Z',
  valueInputOption: 'RAW',
  resource: {
    values: [
      ['New Row', 'Data1', 'Data2']
    ]
  }
});
```

**Response**:
```javascript
{
  updates: {
    spreadsheetId: 'sheet-id',
    updatedRange: 'Sheet1!A1:Z1',
    updatedRows: 1,
    updatedColumns: 3,
    updatedCells: 3
  }
}
```

### Update Values
**Endpoint**: `PUT /v4/spreadsheets/{spreadsheetId}/values/{range}`

```javascript
const result = await sheets.spreadsheets.values.update({
  spreadsheetId: process.env.SHEET_ID,
  range: 'Sheet1!A1:C1',
  valueInputOption: 'RAW',
  resource: {
    values: [
      ['Updated Row', 'Data1', 'Data2']
    ]
  }
});
```

## Shopee Website Scraping

### Page Navigation
```javascript
// Navigate to search page
await page.goto(`https://shopee.co.id/search?keyword=${searchTerm}`, {
  waitUntil: 'networkidle'
});

// Wait for products to load
await page.waitForSelector('[data-testid="product-item"]', {
  timeout: 10000
});
```

### Product Data Extraction
```javascript
const products = await page.$$eval('[data-testid="product-item"]', (elements) => {
  return elements.map(element => {
    return {
      title: element.querySelector('[data-testid="product-title"]')?.textContent?.trim(),
      price: element.querySelector('[data-testid="product-price"]')?.textContent?.trim(),
      rating: element.querySelector('[data-testid="product-rating"]')?.textContent?.trim(),
      soldCount: element.querySelector('[data-testid="product-sold"]')?.textContent?.trim(),
      imageUrl: element.querySelector('img')?.src,
      productUrl: element.querySelector('a')?.href
    };
  });
});
```

### Anti-Bot Measures
```javascript
// Set random user agent
await page.setUserAgent(getRandomUserAgent());

// Add random delays
await new Promise(resolve => setTimeout(resolve, getRandomDelay(1000, 3000)));

// Simulate human behavior
await simulateMouseMovement(page, { x: 100, y: 100 });
await simulateScrolling(page, 500);
```

## Error Handling

### Common Error Codes

#### OpenAI API Errors
- **401**: Invalid API key
- **429**: Rate limit exceeded
- **500**: Internal server error
- **insufficient_quota**: Quota exceeded

#### Google API Errors
- **401**: Invalid credentials
- **403**: Permission denied
- **404**: Resource not found
- **429**: Rate limit exceeded

#### Scraping Errors
- **Navigation failed**: Page load error
- **Element not found**: Selector not found
- **Timeout**: Request timeout
- **Blocked**: IP blocked

### Retry Logic
```javascript
const retryWithBackoff = async (fn, maxRetries = 3, baseDelay = 1000) => {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxRetries) throw error;
      
      const delay = baseDelay * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};
```

### Circuit Breaker
```javascript
class CircuitBreaker {
  constructor(threshold = 5, timeout = 60000) {
    this.threshold = threshold;
    this.timeout = timeout;
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
  }

  async execute(fn) {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  onSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }

  onFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN';
    }
  }
}
```

## Rate Limiting

### OpenAI Rate Limits
```javascript
const rateLimiter = {
  requests: 0,
  windowStart: Date.now(),
  windowSize: 60000, // 1 minute
  maxRequests: 60,

  async checkLimit() {
    const now = Date.now();
    
    if (now - this.windowStart > this.windowSize) {
      this.requests = 0;
      this.windowStart = now;
    }
    
    if (this.requests >= this.maxRequests) {
      const waitTime = this.windowSize - (now - this.windowStart);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.requests++;
  }
};
```

### Google API Rate Limits
```javascript
const googleRateLimiter = {
  requests: 0,
  windowStart: Date.now(),
  windowSize: 100000, // 100 seconds
  maxRequests: 100,

  async checkLimit() {
    const now = Date.now();
    
    if (now - this.windowStart > this.windowSize) {
      this.requests = 0;
      this.windowStart = now;
    }
    
    if (this.requests >= this.maxRequests) {
      const waitTime = this.windowSize - (now - this.windowStart);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.requests++;
  }
};
```

## Monitoring and Logging

### Structured Logging
```javascript
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});
```

### Performance Monitoring
```javascript
const performanceMonitor = {
  startTime: null,
  
  start() {
    this.startTime = Date.now();
  },
  
  end() {
    const duration = Date.now() - this.startTime;
    logger.info('Performance metric', { duration });
    return duration;
  }
};
```

### API Usage Tracking
```javascript
const apiTracker = {
  openai: { requests: 0, tokens: 0 },
  google: { requests: 0 },
  
  trackOpenAI(tokens) {
    this.openai.requests++;
    this.openai.tokens += tokens;
  },
  
  trackGoogle() {
    this.google.requests++;
  },
  
  getStats() {
    return {
      openai: this.openai,
      google: this.google
    };
  }
};
```

## Security Considerations

### API Key Security
```javascript
// Never log API keys
const sanitizeLog = (obj) => {
  const sanitized = { ...obj };
  if (sanitized.apiKey) sanitized.apiKey = '***';
  if (sanitized.credentials) sanitized.credentials = '***';
  return sanitized;
};
```

### Input Validation
```javascript
const validateInput = (input, schema) => {
  const { error, value } = schema.validate(input);
  if (error) throw new Error(`Validation error: ${error.details[0].message}`);
  return value;
};
```

### Error Sanitization
```javascript
const sanitizeError = (error) => {
  const sanitized = {
    message: error.message,
    code: error.code,
    timestamp: new Date().toISOString()
  };
  
  // Remove sensitive information
  delete sanitized.stack;
  delete sanitized.config;
  
  return sanitized;
};
```

---

This API reference provides comprehensive information about all the APIs and services used by the Shopee Article Generator system. For more specific implementation details, refer to the source code and individual module documentation.
