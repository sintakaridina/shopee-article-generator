/**
 * Shopee Product Scraper Module
 * 
 * Handles automated scraping of Shopee products with anti-bot evasion techniques
 * Uses Playwright with stealth plugins for reliable data extraction
 */

import { chromium } from 'playwright';
import { logger } from './utils/logger.js';
import { validateProductData } from './utils/data-validator.js';
import { antiBotMeasures } from './utils/anti-bot.js';
import fs from 'fs/promises';
import path from 'path';

class ShopeeScraper {
  constructor(config) {
    this.config = config;
    this.browser = null;
    this.page = null;
    this.scrapedProducts = [];
    this.errors = [];
  }

  /**
   * Initialize the scraper with browser and page setup
   */
  async initialize() {
    try {
      logger.info('Initializing Shopee scraper...');
      
      this.browser = await chromium.launch({
        headless: this.config.headless || true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor'
        ]
      });

      const context = await this.browser.newContext({
        userAgent: antiBotMeasures.getRandomUserAgent(),
        viewport: { width: 1920, height: 1080 },
        locale: 'id-ID',
        timezoneId: 'Asia/Jakarta'
      });

      this.page = await context.newPage();
      
      // Apply anti-bot measures
      await antiBotMeasures.applyStealth(this.page);
      
      logger.info('Scraper initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize scraper:', error);
      throw error;
    }
  }

  /**
   * Scrape products from Shopee based on category and search terms
   * @param {string} category - Product category to scrape
   * @param {number} maxProducts - Maximum number of products to scrape
   * @returns {Array} Array of scraped product data
   */
  async scrapeProducts(category, maxProducts = 50) {
    try {
      logger.info(`Starting product scraping for category: ${category}, max: ${maxProducts}`);
      
      const searchTerms = this.config.categories[category]?.searchTerms || ['produk'];
      const allProducts = [];

      for (const searchTerm of searchTerms) {
        logger.info(`Searching for: ${searchTerm}`);
        
        const products = await this.searchProducts(searchTerm, Math.ceil(maxProducts / searchTerms.length));
        allProducts.push(...products);
        
        // Add delay between searches
        await this.delay(this.config.scrapingDelay || 2000);
      }

      // Remove duplicates and limit results
      const uniqueProducts = this.removeDuplicates(allProducts).slice(0, maxProducts);
      
      // Validate and clean data
      const validatedProducts = uniqueProducts
        .map(product => validateProductData(product))
        .filter(product => product !== null);

      this.scrapedProducts = validatedProducts;
      
      logger.info(`Successfully scraped ${validatedProducts.length} products`);
      return validatedProducts;

    } catch (error) {
      logger.error('Error during product scraping:', error);
      this.errors.push({ type: 'scraping', error: error.message, timestamp: new Date() });
      throw error;
    }
  }

  /**
   * Search for products using a specific search term
   * @param {string} searchTerm - Search term to use
   * @param {number} maxProducts - Maximum products to return
   * @returns {Array} Array of product data
   */
  async searchProducts(searchTerm, maxProducts) {
    try {
      const searchUrl = `https://shopee.co.id/search?keyword=${encodeURIComponent(searchTerm)}`;
      logger.info(`Navigating to: ${searchUrl}`);
      
      await this.page.goto(searchUrl, { waitUntil: 'networkidle' });
      
      // Wait for products to load
      await this.page.waitForSelector('[data-testid="product-item"]', { timeout: 10000 });
      
      // Scroll to load more products
      await this.scrollToLoadProducts(maxProducts);
      
      // Extract product data
      const products = await this.extractProductData();
      
      return products.slice(0, maxProducts);
      
    } catch (error) {
      logger.error(`Error searching for products with term: ${searchTerm}`, error);
      return [];
    }
  }

  /**
   * Scroll page to load more products
   * @param {number} targetCount - Target number of products to load
   */
  async scrollToLoadProducts(targetCount) {
    let currentCount = 0;
    let scrollAttempts = 0;
    const maxScrollAttempts = 10;

    while (currentCount < targetCount && scrollAttempts < maxScrollAttempts) {
      const previousCount = currentCount;
      
      // Scroll down
      await this.page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });
      
      // Wait for new products to load
      await this.delay(2000);
      
      // Count current products
      currentCount = await this.page.$$eval('[data-testid="product-item"]', elements => elements.length);
      
      if (currentCount === previousCount) {
        scrollAttempts++;
      } else {
        scrollAttempts = 0;
      }
      
      logger.debug(`Loaded ${currentCount} products, target: ${targetCount}`);
    }
  }

  /**
   * Extract product data from the current page
   * @returns {Array} Array of product data objects
   */
  async extractProductData() {
    try {
      const products = await this.page.$$eval('[data-testid="product-item"]', (elements) => {
        return elements.map(element => {
          try {
            // Extract basic product information
            const titleElement = element.querySelector('[data-testid="product-title"]');
            const priceElement = element.querySelector('[data-testid="product-price"]');
            const ratingElement = element.querySelector('[data-testid="product-rating"]');
            const soldElement = element.querySelector('[data-testid="product-sold"]');
            const imageElement = element.querySelector('img');
            const linkElement = element.querySelector('a');

            return {
              title: titleElement?.textContent?.trim() || '',
              price: priceElement?.textContent?.trim() || '',
              rating: ratingElement?.textContent?.trim() || '',
              soldCount: soldElement?.textContent?.trim() || '',
              imageUrl: imageElement?.src || '',
              productUrl: linkElement?.href || '',
              scrapedAt: new Date().toISOString()
            };
          } catch (error) {
            console.error('Error extracting product data:', error);
            return null;
          }
        }).filter(product => product !== null);
      });

      logger.debug(`Extracted ${products.length} products from page`);
      return products;

    } catch (error) {
      logger.error('Error extracting product data:', error);
      return [];
    }
  }

  /**
   * Get detailed product information by visiting product page
   * @param {string} productUrl - URL of the product page
   * @returns {Object} Detailed product information
   */
  async getProductDetails(productUrl) {
    try {
      logger.debug(`Getting details for: ${productUrl}`);
      
      await this.page.goto(productUrl, { waitUntil: 'networkidle' });
      
      // Wait for product details to load
      await this.page.waitForSelector('[data-testid="product-detail"]', { timeout: 10000 });
      
      const details = await this.page.evaluate(() => {
        const getTextContent = (selector) => {
          const element = document.querySelector(selector);
          return element?.textContent?.trim() || '';
        };

        return {
          title: getTextContent('[data-testid="product-title"]'),
          price: getTextContent('[data-testid="product-price"]'),
          originalPrice: getTextContent('[data-testid="product-original-price"]'),
          rating: getTextContent('[data-testid="product-rating"]'),
          reviewCount: getTextContent('[data-testid="product-review-count"]'),
          soldCount: getTextContent('[data-testid="product-sold-count"]'),
          description: getTextContent('[data-testid="product-description"]'),
          specifications: getTextContent('[data-testid="product-specifications"]'),
          images: Array.from(document.querySelectorAll('[data-testid="product-image"] img')).map(img => img.src),
          brand: getTextContent('[data-testid="product-brand"]'),
          category: getTextContent('[data-testid="product-category"]'),
          tags: Array.from(document.querySelectorAll('[data-testid="product-tag"]')).map(tag => tag.textContent.trim())
        };
      });

      return details;

    } catch (error) {
      logger.error(`Error getting product details for ${productUrl}:`, error);
      return null;
    }
  }

  /**
   * Remove duplicate products based on URL
   * @param {Array} products - Array of products
   * @returns {Array} Array of unique products
   */
  removeDuplicates(products) {
    const seen = new Set();
    return products.filter(product => {
      if (seen.has(product.productUrl)) {
        return false;
      }
      seen.add(product.productUrl);
      return true;
    });
  }

  /**
   * Save scraped data to JSON file
   * @param {string} filename - Filename to save data to
   */
  async saveData(filename = 'scraped-products.json') {
    try {
      const dataPath = path.join(process.cwd(), 'data', filename);
      const data = {
        scrapedAt: new Date().toISOString(),
        totalProducts: this.scrapedProducts.length,
        errors: this.errors,
        products: this.scrapedProducts
      };

      await fs.writeFile(dataPath, JSON.stringify(data, null, 2));
      logger.info(`Saved ${this.scrapedProducts.length} products to ${dataPath}`);

    } catch (error) {
      logger.error('Error saving scraped data:', error);
      throw error;
    }
  }

  /**
   * Load existing scraped data
   * @param {string} filename - Filename to load data from
   * @returns {Object} Loaded data object
   */
  async loadData(filename = 'scraped-products.json') {
    try {
      const dataPath = path.join(process.cwd(), 'data', filename);
      const data = await fs.readFile(dataPath, 'utf8');
      return JSON.parse(data);

    } catch (error) {
      logger.warn(`Could not load data from ${filename}:`, error.message);
      return null;
    }
  }

  /**
   * Add random delay to mimic human behavior
   * @param {number} min - Minimum delay in milliseconds
   * @param {number} max - Maximum delay in milliseconds
   */
  async delay(min = 1000, max = 3000) {
    const delayTime = Math.floor(Math.random() * (max - min + 1)) + min;
    await new Promise(resolve => setTimeout(resolve, delayTime));
  }

  /**
   * Handle CAPTCHA if encountered
   * @returns {boolean} True if CAPTCHA was solved, false otherwise
   */
  async handleCaptcha() {
    try {
      // Check if CAPTCHA is present
      const captchaElement = await this.page.$('[data-testid="captcha"]');
      if (!captchaElement) {
        return true;
      }

      logger.warn('CAPTCHA detected, attempting to solve...');
      
      // Implement CAPTCHA solving logic here
      // This would integrate with 2captcha or similar service
      
      return false; // Placeholder - implement actual CAPTCHA solving

    } catch (error) {
      logger.error('Error handling CAPTCHA:', error);
      return false;
    }
  }

  /**
   * Clean up resources
   */
  async cleanup() {
    try {
      if (this.page) {
        await this.page.close();
      }
      if (this.browser) {
        await this.browser.close();
      }
      logger.info('Scraper cleanup completed');
    } catch (error) {
      logger.error('Error during cleanup:', error);
    }
  }

  /**
   * Get scraping statistics
   * @returns {Object} Scraping statistics
   */
  getStats() {
    return {
      totalProducts: this.scrapedProducts.length,
      errors: this.errors.length,
      successRate: this.scrapedProducts.length / (this.scrapedProducts.length + this.errors.length) * 100
    };
  }
}

export default ShopeeScraper;
