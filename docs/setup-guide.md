# Setup Guide: Shopee Article Generator

This guide will help you set up the Shopee Article Generator system from scratch.

## Prerequisites

### Required Software
- **Node.js 18+**: Download from [nodejs.org](https://nodejs.org/)
- **Git**: Download from [git-scm.com](https://git-scm.com/)
- **GitHub Account**: For repository and GitHub Actions

### Required Accounts & APIs
- **OpenAI Account**: Sign up at [openai.com](https://openai.com/) for API access
- **Google Cloud Account**: For Blogger and Sheets APIs
- **GitHub Account**: For repository hosting and Actions

## Step 1: Clone the Repository

```bash
git clone <repository-url>
cd shopee-article-generator
```

## Step 2: Install Dependencies

```bash
npm install
```

## Step 3: Environment Setup

### 3.1 Create Environment File

Copy the environment template:

```bash
cp env.example .env
```

### 3.2 Configure Environment Variables

Edit `.env` file with your credentials:

```env
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Google APIs Configuration
GOOGLE_CREDENTIALS={"type":"service_account","project_id":"your-project",...}
BLOG_ID=your_blogger_blog_id_here
SHEET_ID=your_google_sheet_id_here

# Scraping Configuration
MAX_PRODUCTS=50
SCRAPING_DELAY=2000
PROXY_ENABLED=false

# Content Configuration
MIN_WORD_COUNT=500
MAX_WORD_COUNT=800
QUALITY_THRESHOLD=80
```

## Step 4: OpenAI API Setup

### 4.1 Create OpenAI Account
1. Go to [openai.com](https://openai.com/)
2. Sign up for an account
3. Verify your email address

### 4.2 Get API Key
1. Go to [platform.openai.com](https://platform.openai.com/)
2. Navigate to API Keys section
3. Create a new API key
4. Copy the key and add it to your `.env` file

### 4.3 Add Credits
1. Go to Billing section
2. Add payment method
3. Add credits (minimum $5 recommended)

## Step 5: Google APIs Setup

### 5.1 Create Google Cloud Project
1. Go to [console.cloud.google.com](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Note the project ID

### 5.2 Enable Required APIs
1. Go to APIs & Services > Library
2. Search and enable:
   - **Blogger API v3**
   - **Google Sheets API v4**
3. Wait for APIs to be enabled

### 5.3 Create Service Account
1. Go to IAM & Admin > Service Accounts
2. Click "Create Service Account"
3. Fill in details:
   - Name: `shopee-article-generator`
   - Description: `Service account for Shopee Article Generator`
4. Click "Create and Continue"
5. Skip role assignment for now
6. Click "Done"

### 5.4 Generate Service Account Key
1. Click on the created service account
2. Go to "Keys" tab
3. Click "Add Key" > "Create new key"
4. Select "JSON" format
5. Download the JSON file
6. Copy the entire JSON content to `GOOGLE_CREDENTIALS` in your `.env` file

### 5.5 Set Up Blogger
1. Go to [blogger.com](https://blogger.com/)
2. Create a new blog or use existing one
3. Get your blog ID from the URL: `https://blogger.com/blog/posts/BLOG_ID`
4. Add the blog ID to your `.env` file
5. Add the service account email as a blog author:
   - Go to Settings > Permissions
   - Add the service account email as an author

### 5.6 Set Up Google Sheets
1. Go to [sheets.google.com](https://sheets.google.com/)
2. Create a new spreadsheet
3. Get the sheet ID from the URL: `https://docs.google.com/spreadsheets/d/SHEET_ID/edit`
4. Add the sheet ID to your `.env` file
5. Share the spreadsheet with the service account email:
   - Click "Share" button
   - Add the service account email
   - Give "Editor" permissions

## Step 6: Test Local Setup

### 6.1 Run Tests
```bash
npm test
```

### 6.2 Test Individual Components
```bash
# Test scraper
npm run scrape

# Test article generation
npm run generate

# Test publishing
npm run publish
```

### 6.3 Test Full Workflow
```bash
npm run full
```

## Step 7: GitHub Setup

### 7.1 Create GitHub Repository
1. Go to [github.com](https://github.com/)
2. Create a new repository
3. Push your code:
```bash
git remote add origin <repository-url>
git add .
git commit -m "Initial commit"
git push -u origin main
```

### 7.2 Configure GitHub Secrets
1. Go to repository Settings > Secrets and variables > Actions
2. Add the following secrets:
   - `OPENAI_API_KEY`: Your OpenAI API key
   - `GOOGLE_CREDENTIALS`: Your Google service account JSON
   - `BLOG_ID`: Your Blogger blog ID
   - `SHEET_ID`: Your Google Sheet ID

### 7.3 Enable GitHub Actions
1. Go to Actions tab in your repository
2. Enable GitHub Actions for the repository
3. The workflows will run automatically

## Step 8: Configure Categories and Prompts

### 8.1 Edit Categories
Edit `config/categories.json` to customize product categories:

```json
{
  "electronics": {
    "name": "Electronics",
    "keywords": ["gadget", "electronic", "tech"],
    "maxProducts": 20,
    "searchTerms": ["smartphone", "laptop", "headphone"]
  }
}
```

### 8.2 Edit Prompts
Edit `config/prompts.json` to customize AI prompts:

```json
{
  "default": {
    "systemPrompt": "You are an expert Indonesian product reviewer...",
    "userPrompt": "Create a comprehensive review for: {productTitle}...",
    "maxTokens": 1000,
    "temperature": 0.7
  }
}
```

## Step 9: Deploy to Production

### 9.1 Verify GitHub Actions
1. Go to Actions tab
2. Check that workflows are enabled
3. Test manual trigger:
   - Go to Actions > Manual Article Generation
   - Click "Run workflow"
   - Configure parameters and run

### 9.2 Monitor Execution
1. Check Actions logs for any errors
2. Verify articles are published to your blog
3. Check Google Sheets for tracking data

## Step 10: Monitoring and Maintenance

### 10.1 Set Up Monitoring
1. Check GitHub Actions logs regularly
2. Monitor your blog for new articles
3. Check Google Sheets for tracking data

### 10.2 Troubleshooting
1. **Authentication Errors**: Verify Google credentials
2. **API Errors**: Check API quotas and billing
3. **Scraping Errors**: Check Shopee website changes
4. **Publishing Errors**: Verify blog permissions

### 10.3 Maintenance Tasks
1. **Weekly**: Check execution logs
2. **Monthly**: Review article quality
3. **Quarterly**: Update prompts and categories

## Troubleshooting

### Common Issues

#### 1. Authentication Failed
**Error**: `Authentication failed: Invalid credentials`
**Solution**: 
- Verify Google credentials JSON format
- Check service account permissions
- Ensure APIs are enabled

#### 2. OpenAI API Error
**Error**: `Rate limit exceeded`
**Solution**:
- Check OpenAI API quota
- Add more credits to account
- Implement rate limiting

#### 3. Scraping Failed
**Error**: `Navigation failed`
**Solution**:
- Check Shopee website changes
- Update selectors if needed
- Implement better error handling

#### 4. Publishing Failed
**Error**: `Blog post creation failed`
**Solution**:
- Verify blog permissions
- Check Blogger API quota
- Ensure blog ID is correct

### Debug Mode

Enable debug logging:

```bash
DEBUG=true npm run full
```

### Log Files

Check log files in `logs/` directory:
- `error.log`: Error messages
- `combined.log`: All log messages
- `exceptions.log`: Unhandled exceptions

## Support

### Getting Help
1. Check the troubleshooting section
2. Review GitHub Issues
3. Check documentation
4. Contact support

### Contributing
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## Security Considerations

### API Key Security
- Never commit API keys to version control
- Use GitHub Secrets for production
- Rotate keys regularly

### Data Privacy
- Respect Shopee's terms of service
- Implement rate limiting
- Use ethical scraping practices

### Access Control
- Limit service account permissions
- Use least privilege principle
- Monitor access logs

---

**Setup Complete!** 🎉

Your Shopee Article Generator is now ready to run automatically. The system will:
- Scrape products daily at 2 AM UTC
- Generate Indonesian articles using AI
- Publish to your Google Blogger
- Track performance in Google Sheets

For questions or issues, check the troubleshooting section or create a GitHub issue.
