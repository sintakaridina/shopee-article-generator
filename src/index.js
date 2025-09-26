/**
 * Main Application Entry Point
 * 
 * Orchestrates the complete Shopee Article Generator workflow
 * Handles scraping, generation, and publishing in sequence
 */

import { config } from 'dotenv';
import { logger } from './utils/logger.js';
import ShopeeScraper from './scraper.js';
import ArticleGenerator from './article-generator.js';
import Publisher from './publisher.js';
import fs from 'fs/promises';
import path from 'path';

// Load environment variables
config();

class ShopeeArticleGenerator {
  constructor() {
    this.config = this.loadConfiguration();
    this.scraper = null;
    this.generator = null;
    this.publisher = null;
    this.startTime = Date.now();
  }

  /**
   * Load configuration from environment variables
   * @returns {Object} Configuration object
   */
  loadConfiguration() {
    return {
      openai: {
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS) || 1000,
        temperature: parseFloat(process.env.OPENAI_TEMPERATURE) || 0.7
      },
      google: {
        credentials: process.env.GOOGLE_CREDENTIALS,
        blogId: process.env.BLOG_ID,
        sheetId: process.env.SHEET_ID
      },
      scraping: {
        maxProducts: parseInt(process.env.MAX_PRODUCTS) || 50,
        delay: parseInt(process.env.SCRAPING_DELAY) || 2000,
        headless: process.env.HEADLESS !== 'false'
      },
      content: {
        minWordCount: parseInt(process.env.MIN_WORD_COUNT) || 500,
        maxWordCount: parseInt(process.env.MAX_WORD_COUNT) || 800,
        qualityThreshold: parseInt(process.env.QUALITY_THRESHOLD) || 80
      },
      categories: this.loadCategories(),
      prompts: this.loadPrompts()
    };
  }

  /**
   * Load product categories configuration
   * @returns {Object} Categories configuration
   */
  loadCategories() {
    try {
      const categoriesPath = path.join(process.cwd(), 'config', 'categories.json');
      const categoriesData = require(categoriesPath);
      return categoriesData;
    } catch (error) {
      logger.warn('Could not load categories configuration, using defaults');
      return {
        electronics: {
          name: 'Electronics',
          keywords: ['gadget', 'electronic', 'tech'],
          maxProducts: 20,
          searchTerms: ['smartphone', 'laptop', 'headphone']
        },
        fashion: {
          name: 'Fashion',
          keywords: ['clothing', 'fashion', 'style'],
          maxProducts: 15,
          searchTerms: ['dress', 'shirt', 'shoes']
        }
      };
    }
  }

  /**
   * Load AI prompt templates
   * @returns {Object} Prompts configuration
   */
  loadPrompts() {
    try {
      const promptsPath = path.join(process.cwd(), 'config', 'prompts.json');
      const promptsData = require(promptsPath);
      return promptsData;
    } catch (error) {
      logger.warn('Could not load prompts configuration, using defaults');
      return {
        default: {
          systemPrompt: 'You are an expert Indonesian product reviewer and content writer. Create engaging, SEO-optimized articles that help consumers make informed purchasing decisions.',
          userPrompt: `Create a comprehensive product review article in Indonesian for: {productTitle}

Product Details:
- Price: {productPrice}
- Rating: {productRating}
- Description: {productDescription}
- Brand: {productBrand}
- Category: {productCategory}

Requirements:
- Write in conversational Indonesian
- Include introduction, product description, pros/cons analysis, and conclusion
- Optimize for SEO with relevant keywords
- Target 500-800 words
- Include call-to-action for purchasing
- Make it engaging and helpful for consumers

Format the article with proper structure and headings.`,
          maxTokens: 1000,
          temperature: 0.7
        }
      };
    }
  }

  /**
   * Initialize all components
   */
  async initialize() {
    try {
      logger.info('Initializing Shopee Article Generator...');

      // Initialize scraper
      this.scraper = new ShopeeScraper(this.config);
      await this.scraper.initialize();

      // Initialize article generator
      this.generator = new ArticleGenerator(this.config);
      await this.generator.initialize();

      // Initialize publisher
      this.publisher = new Publisher(this.config);
      await this.publisher.initialize();

      logger.info('All components initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize components:', error);
      throw error;
    }
  }

  /**
   * Run the complete workflow
   */
  async run() {
    try {
      logger.info('Starting Shopee Article Generator workflow...');

      // Step 1: Scrape products
      const products = await this.scrapeProducts();
      if (!products || products.length === 0) {
        throw new Error('No products scraped');
      }

      // Step 2: Generate articles
      const articles = await this.generateArticles(products);
      if (!articles || articles.length === 0) {
        throw new Error('No articles generated');
      }

      // Step 3: Publish articles
      const publications = await this.publishArticles(articles);
      if (!publications || publications.length === 0) {
        throw new Error('No articles published');
      }

      // Step 4: Save data and generate report
      await this.saveData();
      await this.generateReport();

      const duration = Date.now() - this.startTime;
      logger.info(`Workflow completed successfully in ${duration}ms`);

    } catch (error) {
      logger.error('Workflow failed:', error);
      throw error;
    }
  }

  /**
   * Scrape products from Shopee
   * @returns {Array} Array of scraped products
   */
  async scrapeProducts() {
    try {
      logger.info('Starting product scraping...');
      
      const allProducts = [];
      const categories = Object.keys(this.config.categories);

      for (const category of categories) {
        const categoryConfig = this.config.categories[category];
        const maxProducts = categoryConfig.maxProducts || 10;

        logger.info(`Scraping category: ${category} (max: ${maxProducts})`);
        
        const products = await this.scraper.scrapeProducts(category, maxProducts);
        allProducts.push(...products);

        // Save scraped data
        await this.scraper.saveData(`scraped-products-${category}.json`);
      }

      logger.info(`Scraping completed: ${allProducts.length} products total`);
      return allProducts;

    } catch (error) {
      logger.error('Error during product scraping:', error);
      throw error;
    }
  }

  /**
   * Generate articles from scraped products
   * @param {Array} products - Array of scraped products
   * @returns {Array} Array of generated articles
   */
  async generateArticles(products) {
    try {
      logger.info('Starting article generation...');

      const articles = await this.generator.generateBatchArticles(products);
      
      if (articles.articles.length === 0) {
        throw new Error('No articles generated');
      }

      // Save generated articles
      await this.generator.saveArticles();

      logger.info(`Article generation completed: ${articles.articles.length} articles`);
      return articles.articles;

    } catch (error) {
      logger.error('Error during article generation:', error);
      throw error;
    }
  }

  /**
   * Publish articles to Google Blogger
   * @param {Array} articles - Array of generated articles
   * @returns {Array} Array of published articles
   */
  async publishArticles(articles) {
    try {
      logger.info('Starting article publishing...');

      const publications = await this.publisher.publishBatchArticles(articles);
      
      if (publications.published.length === 0) {
        throw new Error('No articles published');
      }

      // Save publication data
      await this.publisher.savePublications();

      logger.info(`Publishing completed: ${publications.published.length} articles published`);
      return publications.published;

    } catch (error) {
      logger.error('Error during article publishing:', error);
      throw error;
    }
  }

  /**
   * Save all data to files
   */
  async saveData() {
    try {
      // Ensure data directory exists
      const dataDir = path.join(process.cwd(), 'data');
      await fs.mkdir(dataDir, { recursive: true });

      // Save workflow summary
      const summary = {
        executedAt: new Date().toISOString(),
        duration: Date.now() - this.startTime,
        scraperStats: this.scraper.getStats(),
        generatorStats: this.generator.getStats(),
        publisherStats: this.publisher.getStats()
      };

      await fs.writeFile(
        path.join(dataDir, 'workflow-summary.json'),
        JSON.stringify(summary, null, 2)
      );

      logger.info('Data saved successfully');
    } catch (error) {
      logger.error('Error saving data:', error);
    }
  }

  /**
   * Generate execution report
   */
  async generateReport() {
    try {
      const report = {
        timestamp: new Date().toISOString(),
        duration: Date.now() - this.startTime,
        scraper: this.scraper.getStats(),
        generator: this.generator.getStats(),
        publisher: this.publisher.getStats(),
        summary: {
          totalProducts: this.scraper.scrapedProducts.length,
          totalArticles: this.generator.generatedArticles.length,
          totalPublished: this.publisher.publishedArticles.length,
          successRate: this.calculateSuccessRate()
        }
      };

      logger.info('Execution Report:', report);
      return report;

    } catch (error) {
      logger.error('Error generating report:', error);
    }
  }

  /**
   * Calculate overall success rate
   * @returns {number} Success rate percentage
   */
  calculateSuccessRate() {
    const total = this.scraper.scrapedProducts.length;
    const published = this.publisher.publishedArticles.length;
    return total > 0 ? Math.round((published / total) * 100) : 0;
  }

  /**
   * Clean up resources
   */
  async cleanup() {
    try {
      if (this.scraper) {
        await this.scraper.cleanup();
      }
      if (this.generator) {
        this.generator.cleanup();
      }
      if (this.publisher) {
        this.publisher.cleanup();
      }
      logger.info('Cleanup completed');
    } catch (error) {
      logger.error('Error during cleanup:', error);
    }
  }
}

// Main execution
async function main() {
  const app = new ShopeeArticleGenerator();
  
  try {
    await app.initialize();
    await app.run();
    process.exit(0);
  } catch (error) {
    logger.error('Application failed:', error);
    process.exit(1);
  } finally {
    await app.cleanup();
  }
}

// Handle process signals
process.on('SIGINT', async () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

// Run the application
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default ShopeeArticleGenerator;
