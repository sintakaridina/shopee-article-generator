# Shopee Article Generator

An automated system that scrapes Shopee product data and generates SEO-optimized Indonesian articles, then publishes them to Google Blogger.

## 🚀 Features

- **Automated Scraping**: Scrapes Shopee products with anti-bot evasion techniques
- **AI Content Generation**: Creates engaging Indonesian articles using OpenAI GPT-3.5-turbo
- **Automated Publishing**: Publishes articles to Google Blogger with SEO optimization
- **Performance Tracking**: Tracks articles in Google Sheets for analytics
- **Zero Hosting Cost**: Runs on GitHub Actions with free infrastructure
- **Daily Automation**: Scheduled execution at 2 AM UTC daily

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    GitHub Actions Workflow                     │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   Scheduler     │  │   Manual        │  │   Monitoring    │ │
│  │   (Daily 2AM)   │  │   Trigger       │  │   & Alerts      │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Core Application (Node.js)                   │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   Scraper       │  │   Generator     │  │   Publisher     │ │
│  │   Service       │  │   Service       │  │   Service       │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## 🛠️ Technology Stack

- **Runtime**: Node.js 18+ with ES modules
- **Scraping**: Playwright with stealth plugins
- **AI**: OpenAI GPT-3.5-turbo
- **Publishing**: Google Blogger API v3
- **Tracking**: Google Sheets API v4
- **Infrastructure**: GitHub Actions
- **Storage**: Git repository

## 📋 Prerequisites

- Node.js 18+ installed
- GitHub account with repository access
- OpenAI API key
- Google Cloud project with Blogger and Sheets APIs enabled
- Google OAuth2 credentials

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd shopee-article-generator
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Setup

Copy the environment template and configure your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your API keys and credentials:

```env
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key

# Google APIs Configuration
GOOGLE_CREDENTIALS={"type":"service_account","project_id":"..."}
BLOG_ID=your_blogger_blog_id
SHEET_ID=your_google_sheet_id

# Scraping Configuration
MAX_PRODUCTS=50
SCRAPING_DELAY=2000
PROXY_ENABLED=false

# Content Configuration
MIN_WORD_COUNT=500
MAX_WORD_COUNT=800
QUALITY_THRESHOLD=80
```

### 4. Google APIs Setup

1. **Create Google Cloud Project**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing one

2. **Enable APIs**:
   - Enable Blogger API v3
   - Enable Google Sheets API v4

3. **Create Service Account**:
   - Go to IAM & Admin > Service Accounts
   - Create new service account
   - Download JSON credentials
   - Add credentials to `GOOGLE_CREDENTIALS` environment variable

4. **Configure Blogger**:
   - Get your blog ID from Blogger dashboard
   - Add service account email as blog author

5. **Configure Google Sheets**:
   - Create a new Google Sheet
   - Share with service account email
   - Get sheet ID from URL

### 5. Run Locally

```bash
# Run complete workflow
npm run full

# Run individual components
npm run scrape      # Scrape products only
npm run generate    # Generate articles only
npm run publish     # Publish articles only
```

## 📁 Project Structure

```
shopee-article-generator/
├── src/                    # Source code
│   ├── scraper.js         # Shopee scraping module
│   ├── article-generator.js # AI article generation
│   ├── publisher.js       # Google Blogger publishing
│   ├── index.js           # Main application entry
│   └── utils/             # Utility modules
│       ├── logger.js      # Logging system
│       ├── google-auth.js # Google authentication
│       └── helpers.js     # Helper functions
├── config/                # Configuration files
│   ├── categories.json    # Product categories
│   ├── prompts.json       # AI prompt templates
│   └── settings.json      # Application settings
├── data/                  # Data storage
│   ├── scraped-products.json
│   ├── generated-articles.json
│   └── tracking-data.json
├── tests/                 # Test files
│   ├── unit/             # Unit tests
│   ├── integration/     # Integration tests
│   └── e2e/             # End-to-end tests
├── .github/workflows/    # GitHub Actions
│   ├── daily-execution.yml
│   └── manual-trigger.yml
└── docs/                 # Documentation
```

## 🔧 Configuration

### Scraping Configuration

Configure product categories and scraping parameters in `config/categories.json`:

```json
{
  "electronics": {
    "name": "Electronics",
    "keywords": ["gadget", "electronic", "tech"],
    "maxProducts": 20,
    "searchTerms": ["smartphone", "laptop", "headphone"]
  },
  "fashion": {
    "name": "Fashion",
    "keywords": ["clothing", "fashion", "style"],
    "maxProducts": 15,
    "searchTerms": ["dress", "shirt", "shoes"]
  }
}
```

### AI Prompt Templates

Configure article generation prompts in `config/prompts.json`:

```json
{
  "electronics": {
    "systemPrompt": "You are an expert Indonesian product reviewer...",
    "userPrompt": "Create a comprehensive review for: {productTitle}...",
    "maxTokens": 1000,
    "temperature": 0.7
  }
}
```

## 🚀 Deployment

### GitHub Actions Setup

1. **Fork the Repository**:
   - Fork this repository to your GitHub account

2. **Configure Secrets**:
   - Go to Settings > Secrets and variables > Actions
   - Add the following secrets:
     - `OPENAI_API_KEY`: Your OpenAI API key
     - `GOOGLE_CREDENTIALS`: Your Google service account JSON
     - `BLOG_ID`: Your Blogger blog ID
     - `SHEET_ID`: Your Google Sheet ID

3. **Enable Workflows**:
   - Go to Actions tab
   - Enable GitHub Actions for the repository
   - The daily workflow will run automatically at 2 AM UTC

### Manual Execution

You can also trigger the workflow manually:

1. Go to Actions tab
2. Select "Manual Article Generation"
3. Click "Run workflow"
4. Configure parameters if needed

## 📊 Monitoring

### Logs and Metrics

- **GitHub Actions Logs**: View execution logs in Actions tab
- **Data Files**: Check `data/` directory for scraped and generated content
- **Google Sheets**: Monitor published articles in tracking sheet

### Performance Metrics

- **Scraping Success Rate**: Percentage of successful product extractions
- **Content Quality Score**: AI-generated content quality rating
- **Publishing Success Rate**: Percentage of successful publications
- **Execution Time**: Total workflow duration

## 🧪 Testing

### Run Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test suites
npm test -- --testPathPattern=unit
npm test -- --testPathPattern=integration
npm test -- --testPathPattern=e2e
```

### Test Structure

- **Unit Tests**: Test individual modules and functions
- **Integration Tests**: Test API integrations and external services
- **End-to-End Tests**: Test complete workflow from scraping to publishing

## 🔍 Troubleshooting

### Common Issues

1. **Scraping Failures**:
   - Check Shopee website changes
   - Verify proxy settings
   - Review anti-bot measures

2. **AI Generation Issues**:
   - Verify OpenAI API key and quota
   - Check prompt templates
   - Review content quality settings

3. **Publishing Errors**:
   - Verify Google API credentials
   - Check blog permissions
   - Review OAuth2 token status

4. **GitHub Actions Failures**:
   - Check environment variables
   - Verify repository permissions
   - Review workflow configuration

### Debug Mode

Enable debug logging by setting environment variable:

```bash
DEBUG=true npm run full
```

## 📈 Performance Optimization

### Scraping Optimization

- **Proxy Rotation**: Use residential proxies for better success rates
- **Rate Limiting**: Implement intelligent delays between requests
- **Batch Processing**: Process multiple products in parallel

### Content Generation Optimization

- **Prompt Engineering**: Optimize prompts for better quality
- **Token Management**: Efficient token usage for cost optimization
- **Quality Validation**: Implement content quality checks

### Publishing Optimization

- **Batch Publishing**: Publish multiple articles in single session
- **Error Recovery**: Implement retry mechanisms for failed publications
- **Performance Monitoring**: Track publishing success rates

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

### Development Guidelines

- Follow ESLint and Prettier configurations
- Write comprehensive tests
- Update documentation
- Follow semantic versioning

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:

- Create an issue in the repository
- Check the troubleshooting guide
- Review the documentation

## 🎯 Roadmap

### Phase 1: Core Functionality ✅
- [x] Basic scraping and generation
- [x] Google Blogger integration
- [x] GitHub Actions automation

### Phase 2: Enhancement (Planned)
- [ ] Multi-language support
- [ ] Advanced SEO optimization
- [ ] Social media integration
- [ ] Analytics dashboard

### Phase 3: Scaling (Future)
- [ ] Multi-platform support
- [ ] Advanced AI features
- [ ] Real-time monitoring
- [ ] Performance optimization

---

**Made with ❤️ for automated content generation**