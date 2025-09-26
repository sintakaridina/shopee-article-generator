# Troubleshooting Guide: Shopee Article Generator

This guide helps you diagnose and fix common issues with the Shopee Article Generator system.

## Quick Diagnostics

### Check System Status
```bash
# Check if all components are working
npm run test

# Check environment variables
node -e "console.log(process.env.OPENAI_API_KEY ? 'OpenAI: OK' : 'OpenAI: Missing')"
node -e "console.log(process.env.GOOGLE_CREDENTIALS ? 'Google: OK' : 'Google: Missing')"
```

### Check Logs
```bash
# View recent logs
tail -f logs/combined.log

# View error logs
tail -f logs/error.log
```

## Common Issues and Solutions

### 1. Authentication Issues

#### Problem: Google API Authentication Failed
**Error**: `Authentication failed: Invalid credentials`
**Symptoms**:
- 401 Unauthorized errors
- "Invalid credentials" messages
- Google API calls failing

**Solutions**:
1. **Verify Credentials Format**:
   ```bash
   # Check if credentials are valid JSON
   node -e "console.log(JSON.parse(process.env.GOOGLE_CREDENTIALS))"
   ```

2. **Check Service Account Permissions**:
   - Go to Google Cloud Console
   - Check IAM & Admin > Service Accounts
   - Verify the service account exists
   - Check if it has necessary roles

3. **Regenerate Service Account Key**:
   - Delete old key
   - Create new key
   - Update `GOOGLE_CREDENTIALS` in environment

4. **Verify API Access**:
   - Check if Blogger API is enabled
   - Check if Sheets API is enabled
   - Verify API quotas

#### Problem: OpenAI API Authentication Failed
**Error**: `Incorrect API key provided`
**Symptoms**:
- 401 Unauthorized from OpenAI
- "Invalid API key" messages
- Article generation failing

**Solutions**:
1. **Verify API Key**:
   ```bash
   # Test API key
   curl -H "Authorization: Bearer $OPENAI_API_KEY" https://api.openai.com/v1/models
   ```

2. **Check API Key Format**:
   - Should start with `sk-`
   - Should be 51 characters long
   - No spaces or extra characters

3. **Check Account Status**:
   - Verify account is active
   - Check billing status
   - Ensure sufficient credits

### 2. Scraping Issues

#### Problem: Shopee Scraping Failed
**Error**: `Navigation failed` or `Element not found`
**Symptoms**:
- No products scraped
- Browser navigation errors
- Selector not found errors

**Solutions**:
1. **Check Shopee Website Changes**:
   - Visit Shopee manually
   - Check if selectors still work
   - Update selectors if needed

2. **Implement Anti-Bot Measures**:
   - Add random delays
   - Rotate user agents
   - Use residential proxies

3. **Handle CAPTCHA**:
   - Implement CAPTCHA solving
   - Add manual intervention
   - Use different IP addresses

4. **Update Selectors**:
   ```javascript
   // Check current selectors
   const selectors = [
     '[data-testid="product-item"]',
     '[data-testid="product-title"]',
     '[data-testid="product-price"]'
   ];
   ```

#### Problem: Rate Limiting
**Error**: `Too many requests` or `Rate limit exceeded`
**Symptoms**:
- 429 HTTP errors
- IP blocked messages
- Scraping stops working

**Solutions**:
1. **Implement Rate Limiting**:
   ```javascript
   // Add delays between requests
   await new Promise(resolve => setTimeout(resolve, 2000));
   ```

2. **Use Proxy Rotation**:
   - Implement proxy pool
   - Rotate IP addresses
   - Use residential proxies

3. **Reduce Request Frequency**:
   - Increase delays
   - Limit concurrent requests
   - Use exponential backoff

### 3. Content Generation Issues

#### Problem: OpenAI API Rate Limits
**Error**: `Rate limit exceeded` or `Quota exceeded`
**Symptoms**:
- 429 HTTP errors from OpenAI
- Article generation failing
- API quota exceeded

**Solutions**:
1. **Check API Usage**:
   - Go to OpenAI dashboard
   - Check usage and limits
   - Monitor token consumption

2. **Implement Rate Limiting**:
   ```javascript
   // Add delays between API calls
   await new Promise(resolve => setTimeout(resolve, 1000));
   ```

3. **Optimize Token Usage**:
   - Reduce max_tokens
   - Optimize prompts
   - Use cheaper models

4. **Add Retry Logic**:
   ```javascript
   // Implement exponential backoff
   const retryWithBackoff = async (fn, maxRetries = 3) => {
     for (let i = 0; i < maxRetries; i++) {
       try {
         return await fn();
       } catch (error) {
         if (i === maxRetries - 1) throw error;
         await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
       }
     }
   };
   ```

#### Problem: Poor Content Quality
**Symptoms**:
- Low-quality articles
- Inconsistent content
- Poor SEO optimization

**Solutions**:
1. **Improve Prompts**:
   - Update prompt templates
   - Add more specific instructions
   - Include examples

2. **Adjust Parameters**:
   - Increase temperature for creativity
   - Adjust max_tokens
   - Fine-tune prompts

3. **Add Quality Validation**:
   - Implement content scoring
   - Add quality checks
   - Filter low-quality content

### 4. Publishing Issues

#### Problem: Blogger Publishing Failed
**Error**: `Blog post creation failed` or `Permission denied`
**Symptoms**:
- Articles not published
- 403 Forbidden errors
- Publishing errors

**Solutions**:
1. **Check Blog Permissions**:
   - Verify service account is blog author
   - Check blog settings
   - Ensure proper permissions

2. **Verify Blog ID**:
   - Check blog ID format
   - Ensure blog exists
   - Verify access permissions

3. **Check API Quotas**:
   - Monitor Blogger API usage
   - Check rate limits
   - Implement retry logic

#### Problem: Google Sheets Update Failed
**Error**: `Sheet update failed` or `Permission denied`
**Symptoms**:
- Tracking data not saved
- 403 Forbidden errors
- Sheet access denied

**Solutions**:
1. **Check Sheet Permissions**:
   - Verify service account has access
   - Check sheet sharing settings
   - Ensure editor permissions

2. **Verify Sheet ID**:
   - Check sheet ID format
   - Ensure sheet exists
   - Verify access permissions

3. **Check Sheet Format**:
   - Ensure proper headers
   - Check data format
   - Verify range specifications

### 5. GitHub Actions Issues

#### Problem: Workflow Not Running
**Symptoms**:
- No scheduled executions
- Manual triggers not working
- Workflow disabled

**Solutions**:
1. **Check Workflow Status**:
   - Go to Actions tab
   - Check workflow status
   - Verify triggers

2. **Check Secrets**:
   - Verify all secrets are set
   - Check secret names
   - Ensure proper values

3. **Check Permissions**:
   - Verify repository permissions
   - Check Actions permissions
   - Ensure proper access

#### Problem: Workflow Failing
**Error**: `Workflow failed` or `Step failed`
**Symptoms**:
- Red X in Actions
- Failed steps
- Error messages

**Solutions**:
1. **Check Logs**:
   - View workflow logs
   - Check step details
   - Identify failure point

2. **Check Dependencies**:
   - Verify Node.js version
   - Check package versions
   - Update dependencies

3. **Check Environment**:
   - Verify environment variables
   - Check file permissions
   - Ensure proper setup

### 6. Performance Issues

#### Problem: Slow Execution
**Symptoms**:
- Long execution times
- Timeout errors
- Resource exhaustion

**Solutions**:
1. **Optimize Scraping**:
   - Reduce concurrent requests
   - Implement caching
   - Use efficient selectors

2. **Optimize API Calls**:
   - Batch requests
   - Implement caching
   - Use efficient prompts

3. **Monitor Resources**:
   - Check memory usage
   - Monitor CPU usage
   - Optimize code

#### Problem: Memory Issues
**Error**: `Out of memory` or `Memory limit exceeded`
**Symptoms**:
- Process crashes
- Memory errors
- Performance degradation

**Solutions**:
1. **Optimize Memory Usage**:
   - Process data in chunks
   - Clear unused variables
   - Implement garbage collection

2. **Increase Memory Limits**:
   - Set higher memory limits
   - Use streaming processing
   - Optimize data structures

3. **Monitor Memory Usage**:
   - Add memory monitoring
   - Log memory usage
   - Identify memory leaks

## Debugging Tools

### 1. Enable Debug Mode
```bash
# Set debug environment variable
export DEBUG=true
npm run full
```

### 2. Check System Resources
```bash
# Check memory usage
node -e "console.log(process.memoryUsage())"

# Check CPU usage
top -p $(pgrep node)
```

### 3. Monitor API Usage
```bash
# Check OpenAI usage
curl -H "Authorization: Bearer $OPENAI_API_KEY" https://api.openai.com/v1/usage

# Check Google API quotas
# Go to Google Cloud Console > APIs & Services > Quotas
```

### 4. Test Individual Components
```bash
# Test scraper only
npm run scrape

# Test generator only
npm run generate

# Test publisher only
npm run publish
```

## Prevention Strategies

### 1. Implement Monitoring
- Set up alerts for failures
- Monitor API usage
- Track performance metrics

### 2. Add Error Handling
- Implement retry logic
- Add fallback mechanisms
- Handle edge cases

### 3. Regular Maintenance
- Update dependencies
- Check for API changes
- Monitor system health

### 4. Backup Strategies
- Backup configuration
- Save important data
- Implement recovery procedures

## Getting Help

### 1. Check Documentation
- Review setup guide
- Check API documentation
- Read troubleshooting guide

### 2. Check Logs
- Review error logs
- Check execution logs
- Analyze failure patterns

### 3. Test Components
- Test individual modules
- Verify configurations
- Check dependencies

### 4. Contact Support
- Create GitHub issue
- Check community forums
- Contact technical support

## Emergency Procedures

### 1. Stop All Processes
```bash
# Kill all Node.js processes
pkill -f node

# Stop GitHub Actions
# Go to Actions tab > Cancel workflow
```

### 2. Reset Configuration
```bash
# Reset environment
rm .env
cp env.example .env

# Reset data
rm -rf data/
mkdir data
```

### 3. Restore from Backup
```bash
# Restore from Git
git checkout HEAD~1

# Restore from backup
cp backup/config/* config/
```

### 4. Contact Support
- Create urgent GitHub issue
- Contact system administrator
- Escalate to technical support

---

**Remember**: Always test changes in a development environment before applying to production. Keep backups of important data and configurations.
