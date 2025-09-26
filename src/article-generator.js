/**
 * Article Generator Module
 * 
 * Handles AI-powered article generation using OpenAI GPT-3.5-turbo
 * Creates SEO-optimized Indonesian articles from product data
 */

import OpenAI from 'openai';
import { logger } from './utils/logger.js';
import { validateArticleData, cleanArticleData, calculateQualityScore } from './utils/data-validator.js';
import fs from 'fs/promises';
import path from 'path';

class ArticleGenerator {
  constructor(config) {
    this.config = config;
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey
    });
    this.prompts = config.prompts || {};
    this.generatedArticles = [];
    this.errors = [];
  }

  /**
   * Generate article from product data
   * @param {Object} productData - Product data to generate article from
   * @returns {Object|null} Generated article data or null if failed
   */
  async generateArticle(productData) {
    try {
      logger.generationStart(productData.title);

      // Validate product data
      if (!productData || !productData.title) {
        throw new Error('Invalid product data provided');
      }

      // Get prompt template for product category
      const category = productData.category || 'general';
      const promptTemplate = this.prompts[category] || this.prompts.default;

      if (!promptTemplate) {
        throw new Error(`No prompt template found for category: ${category}`);
      }

      // Build article prompt
      const prompt = this.buildArticlePrompt(productData, promptTemplate);

      // Generate article using OpenAI
      const response = await this.openai.chat.completions.create({
        model: this.config.openai.model || 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: promptTemplate.systemPrompt || 'You are an expert Indonesian product reviewer and content writer.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.config.openai.maxTokens || 1000,
        temperature: this.config.openai.temperature || 0.7,
        top_p: 1,
        frequency_penalty: 0.5,
        presence_penalty: 0.3
      });

      const generatedContent = response.choices[0].message.content;

      // Process and structure the generated content
      const articleData = this.processGeneratedContent(generatedContent, productData);

      // Validate article data
      const validatedArticle = validateArticleData(articleData);
      if (!validatedArticle) {
        throw new Error('Generated article failed validation');
      }

      // Calculate quality score
      const qualityScore = calculateQualityScore(validatedArticle);
      validatedArticle.qualityScore = qualityScore;

      // Check quality threshold
      if (qualityScore < (this.config.qualityThreshold || 80)) {
        logger.warn(`Article quality below threshold: ${qualityScore}`);
        // Optionally retry with different parameters
      }

      this.generatedArticles.push(validatedArticle);
      
      logger.generationComplete(productData.title, validatedArticle.wordCount, qualityScore);
      return validatedArticle;

    } catch (error) {
      logger.error('Error generating article:', error);
      this.errors.push({ 
        type: 'generation', 
        error: error.message, 
        productTitle: productData?.title,
        timestamp: new Date() 
      });
      return null;
    }
  }

  /**
   * Build article prompt from product data and template
   * @param {Object} productData - Product data
   * @param {Object} template - Prompt template
   * @returns {string} Formatted prompt
   */
  buildArticlePrompt(productData, template) {
    const variables = {
      productTitle: productData.title || '',
      productPrice: productData.price || '',
      productRating: productData.rating || '',
      productDescription: productData.description || '',
      productSpecifications: productData.specifications || '',
      productBrand: productData.brand || '',
      productCategory: productData.category || '',
      productTags: productData.tags?.join(', ') || '',
      productUrl: productData.productUrl || '',
      soldCount: productData.soldCount || '',
      reviewCount: productData.reviewCount || ''
    };

    let prompt = template.userPrompt || template.prompt || '';
    
    // Replace variables in prompt
    for (const [key, value] of Object.entries(variables)) {
      const placeholder = `{${key}}`;
      prompt = prompt.replace(new RegExp(placeholder, 'g'), value);
    }

    return prompt;
  }

  /**
   * Process generated content into structured article data
   * @param {string} content - Raw generated content
   * @param {Object} productData - Original product data
   * @returns {Object} Structured article data
   */
  processGeneratedContent(content, productData) {
    // Extract title (first line or generate from product title)
    const lines = content.split('\n').filter(line => line.trim());
    const title = lines[0]?.trim() || `${productData.title} - Review Lengkap dan Rekomendasi`;

    // Extract excerpt (first paragraph or first 200 characters)
    const excerpt = this.extractExcerpt(content);

    // Generate SEO title
    const seoTitle = this.generateSEOTitle(title, productData);

    // Generate meta description
    const metaDescription = this.generateMetaDescription(excerpt, productData);

    // Extract keywords
    const keywords = this.extractKeywords(content, productData);

    // Generate tags
    const tags = this.generateTags(productData);

    // Count words
    const wordCount = this.countWords(content);

    // Clean content
    const cleanedContent = this.cleanContent(content);

    return {
      title: title,
      content: cleanedContent,
      excerpt: excerpt,
      seoTitle: seoTitle,
      metaDescription: metaDescription,
      keywords: keywords,
      category: productData.category || 'general',
      tags: tags,
      wordCount: wordCount,
      generatedAt: new Date().toISOString(),
      status: 'draft'
    };
  }

  /**
   * Extract excerpt from content
   * @param {string} content - Article content
   * @returns {string} Article excerpt
   */
  extractExcerpt(content) {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    let excerpt = '';
    
    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      if (excerpt.length + trimmed.length <= 300) {
        excerpt += (excerpt ? ' ' : '') + trimmed;
      } else {
        break;
      }
    }
    
    return excerpt || content.substring(0, 300) + '...';
  }

  /**
   * Generate SEO-optimized title
   * @param {string} title - Original title
   * @param {Object} productData - Product data
   * @returns {string} SEO title
   */
  generateSEOTitle(title, productData) {
    const brand = productData.brand || '';
    const category = productData.category || '';
    
    let seoTitle = title;
    
    if (brand && !seoTitle.toLowerCase().includes(brand.toLowerCase())) {
      seoTitle = `${brand} ${seoTitle}`;
    }
    
    if (category && !seoTitle.toLowerCase().includes(category.toLowerCase())) {
      seoTitle = `${seoTitle} - ${category}`;
    }
    
    // Ensure title is within SEO limits
    if (seoTitle.length > 60) {
      seoTitle = seoTitle.substring(0, 57) + '...';
    }
    
    return seoTitle;
  }

  /**
   * Generate meta description
   * @param {string} excerpt - Article excerpt
   * @param {Object} productData - Product data
   * @returns {string} Meta description
   */
  generateMetaDescription(excerpt, productData) {
    const price = productData.price || '';
    const rating = productData.rating || '';
    
    let metaDescription = excerpt;
    
    if (price && !metaDescription.includes(price)) {
      metaDescription = `Harga ${price}. ${metaDescription}`;
    }
    
    if (rating && !metaDescription.includes(rating)) {
      metaDescription = `Rating ${rating}/5. ${metaDescription}`;
    }
    
    // Ensure description is within SEO limits
    if (metaDescription.length > 160) {
      metaDescription = metaDescription.substring(0, 157) + '...';
    }
    
    return metaDescription;
  }

  /**
   * Extract keywords from content
   * @param {string} content - Article content
   * @param {Object} productData - Product data
   * @returns {Array} Array of keywords
   */
  extractKeywords(content, productData) {
    const keywords = new Set();
    
    // Add product-related keywords
    if (productData.brand) keywords.add(productData.brand.toLowerCase());
    if (productData.category) keywords.add(productData.category.toLowerCase());
    if (productData.tags) {
      productData.tags.forEach(tag => keywords.add(tag.toLowerCase()));
    }
    
    // Extract keywords from content
    const words = content.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 3);
    
    const wordCount = {};
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });
    
    // Add most frequent words as keywords
    const sortedWords = Object.entries(wordCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word]) => word);
    
    sortedWords.forEach(word => keywords.add(word));
    
    return Array.from(keywords).slice(0, 10);
  }

  /**
   * Generate tags for the article
   * @param {Object} productData - Product data
   * @returns {Array} Array of tags
   */
  generateTags(productData) {
    const tags = new Set();
    
    // Add category-based tags
    if (productData.category) {
      tags.add(productData.category);
    }
    
    // Add brand tag
    if (productData.brand) {
      tags.add(productData.brand);
    }
    
    // Add generic tags
    tags.add('review');
    tags.add('rekomendasi');
    tags.add('belanja online');
    
    // Add price range tags
    if (productData.price) {
      const price = parseFloat(productData.price.replace(/[^\d]/g, ''));
      if (price < 100000) {
        tags.add('murah');
      } else if (price > 1000000) {
        tags.add('premium');
      }
    }
    
    return Array.from(tags);
  }

  /**
   * Count words in content
   * @param {string} content - Article content
   * @returns {number} Word count
   */
  countWords(content) {
    return content.split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Clean and format content
   * @param {string} content - Raw content
   * @returns {string} Cleaned content
   */
  cleanContent(content) {
    return content
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim();
  }

  /**
   * Generate multiple articles in batch
   * @param {Array} productsData - Array of product data
   * @returns {Array} Array of generated articles
   */
  async generateBatchArticles(productsData) {
    const articles = [];
    const errors = [];

    logger.info(`Starting batch article generation for ${productsData.length} products`);

    for (let i = 0; i < productsData.length; i++) {
      const productData = productsData[i];
      
      try {
        logger.generationProgress(i + 1, productsData.length, productData.category);
        
        const article = await this.generateArticle(productData);
        if (article) {
          articles.push(article);
        } else {
          errors.push({ product: productData.title, error: 'Generation failed' });
        }

        // Rate limiting between requests
        if (i < productsData.length - 1) {
          await this.rateLimit();
        }

      } catch (error) {
        logger.error(`Error generating article for ${productData.title}:`, error);
        errors.push({ product: productData.title, error: error.message });
      }
    }

    logger.info(`Batch generation completed: ${articles.length} articles, ${errors.length} errors`);
    return { articles, errors };
  }

  /**
   * Apply rate limiting between API requests
   */
  async rateLimit() {
    const delay = Math.floor(Math.random() * 2000) + 1000; // 1-3 seconds
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Save generated articles to file
   * @param {string} filename - Filename to save to
   */
  async saveArticles(filename = 'generated-articles.json') {
    try {
      const dataPath = path.join(process.cwd(), 'data', filename);
      const data = {
        generatedAt: new Date().toISOString(),
        totalArticles: this.generatedArticles.length,
        errors: this.errors,
        articles: this.generatedArticles
      };

      await fs.writeFile(dataPath, JSON.stringify(data, null, 2));
      logger.info(`Saved ${this.generatedArticles.length} articles to ${dataPath}`);

    } catch (error) {
      logger.error('Error saving generated articles:', error);
      throw error;
    }
  }

  /**
   * Load existing generated articles
   * @param {string} filename - Filename to load from
   * @returns {Object|null} Loaded data or null
   */
  async loadArticles(filename = 'generated-articles.json') {
    try {
      const dataPath = path.join(process.cwd(), 'data', filename);
      const data = await fs.readFile(dataPath, 'utf8');
      return JSON.parse(data);

    } catch (error) {
      logger.warn(`Could not load articles from ${filename}:`, error.message);
      return null;
    }
  }

  /**
   * Get generation statistics
   * @returns {Object} Generation statistics
   */
  getStats() {
    const totalArticles = this.generatedArticles.length;
    const totalErrors = this.errors.length;
    const successRate = totalArticles / (totalArticles + totalErrors) * 100;
    
    const avgQualityScore = totalArticles > 0 
      ? this.generatedArticles.reduce((sum, article) => sum + article.qualityScore, 0) / totalArticles
      : 0;

    const avgWordCount = totalArticles > 0
      ? this.generatedArticles.reduce((sum, article) => sum + article.wordCount, 0) / totalArticles
      : 0;

    return {
      totalArticles,
      totalErrors,
      successRate: Math.round(successRate * 100) / 100,
      avgQualityScore: Math.round(avgQualityScore * 100) / 100,
      avgWordCount: Math.round(avgWordCount)
    };
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.generatedArticles = [];
    this.errors = [];
    logger.info('Article generator cleanup completed');
  }
}

export default ArticleGenerator;
