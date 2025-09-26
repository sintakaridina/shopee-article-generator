/**
 * Unit Tests for Scraper Module
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import ShopeeScraper from '../../src/scraper.js';

// Mock Playwright
jest.mock('playwright', () => ({
  chromium: {
    launch: jest.fn()
  }
}));

// Mock logger
jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    info: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  }
}));

// Mock data validator
jest.mock('../../src/utils/data-validator.js', () => ({
  validateProductData: jest.fn((data) => data)
}));

// Mock anti-bot measures
jest.mock('../../src/utils/anti-bot.js', () => ({
  getRandomUserAgent: jest.fn(() => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'),
  applyStealth: jest.fn()
}));

describe('ShopeeScraper', () => {
  let scraper;
  let mockPage;
  let mockBrowser;

  beforeEach(() => {
    // Mock page object
    mockPage = {
      goto: jest.fn(),
      waitForSelector: jest.fn(),
      waitForTimeout: jest.fn(),
      $$eval: jest.fn(),
      evaluate: jest.fn(),
      close: jest.fn()
    };

    // Mock browser object
    mockBrowser = {
      newContext: jest.fn().mockResolvedValue({
        newPage: jest.fn().mockResolvedValue(mockPage)
      }),
      close: jest.fn()
    };

    // Mock chromium.launch
    const { chromium } = require('playwright');
    chromium.launch.mockResolvedValue(mockBrowser);

    scraper = new ShopeeScraper({
      headless: true,
      scrapingDelay: 1000
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('initialize', () => {
    it('should initialize scraper successfully', async () => {
      await scraper.initialize();
      
      expect(mockBrowser.newContext).toHaveBeenCalled();
      expect(mockPage).toBeDefined();
    });

    it('should handle initialization errors', async () => {
      const { chromium } = require('playwright');
      chromium.launch.mockRejectedValue(new Error('Browser launch failed'));

      await expect(scraper.initialize()).rejects.toThrow('Browser launch failed');
    });
  });

  describe('scrapeProducts', () => {
    beforeEach(async () => {
      await scraper.initialize();
    });

    it('should scrape products successfully', async () => {
      const mockProducts = [
        {
          title: 'Test Product 1',
          price: 'Rp 100.000',
          rating: '4.5',
          productUrl: 'https://shopee.co.id/test-product-1'
        },
        {
          title: 'Test Product 2',
          price: 'Rp 200.000',
          rating: '4.0',
          productUrl: 'https://shopee.co.id/test-product-2'
        }
      ];

      mockPage.$$eval.mockResolvedValue(mockProducts);

      const result = await scraper.scrapeProducts('electronics', 10);

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Test Product 1');
      expect(result[1].title).toBe('Test Product 2');
    });

    it('should handle scraping errors gracefully', async () => {
      mockPage.goto.mockRejectedValue(new Error('Navigation failed'));

      const result = await scraper.scrapeProducts('electronics', 10);

      expect(result).toHaveLength(0);
      expect(scraper.errors).toHaveLength(1);
    });

    it('should respect max products limit', async () => {
      const mockProducts = Array(20).fill().map((_, i) => ({
        title: `Product ${i + 1}`,
        price: `Rp ${(i + 1) * 10000}`,
        rating: '4.0',
        productUrl: `https://shopee.co.id/product-${i + 1}`
      }));

      mockPage.$$eval.mockResolvedValue(mockProducts);

      const result = await scraper.scrapeProducts('electronics', 5);

      expect(result).toHaveLength(5);
    });
  });

  describe('getProductDetails', () => {
    beforeEach(async () => {
      await scraper.initialize();
    });

    it('should get product details successfully', async () => {
      const mockDetails = {
        title: 'Test Product',
        price: 'Rp 100.000',
        description: 'Test description',
        specifications: 'Test specs'
      };

      mockPage.evaluate.mockResolvedValue(mockDetails);

      const result = await scraper.getProductDetails('https://shopee.co.id/test-product');

      expect(result).toEqual(mockDetails);
      expect(mockPage.goto).toHaveBeenCalledWith('https://shopee.co.id/test-product', { waitUntil: 'networkidle' });
    });

    it('should handle product details errors', async () => {
      mockPage.goto.mockRejectedValue(new Error('Page load failed'));

      const result = await scraper.getProductDetails('https://shopee.co.id/test-product');

      expect(result).toBeNull();
    });
  });

  describe('removeDuplicates', () => {
    it('should remove duplicate products', () => {
      const products = [
        { title: 'Product 1', productUrl: 'https://shopee.co.id/product-1' },
        { title: 'Product 2', productUrl: 'https://shopee.co.id/product-2' },
        { title: 'Product 1', productUrl: 'https://shopee.co.id/product-1' }
      ];

      const result = scraper.removeDuplicates(products);

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Product 1');
      expect(result[1].title).toBe('Product 2');
    });
  });

  describe('saveData', () => {
    beforeEach(async () => {
      await scraper.initialize();
      scraper.scrapedProducts = [
        { title: 'Product 1', price: 'Rp 100.000' },
        { title: 'Product 2', price: 'Rp 200.000' }
      ];
    });

    it('should save data successfully', async () => {
      const fs = require('fs/promises');
      const writeFileSpy = jest.spyOn(fs, 'writeFile').mockResolvedValue();

      await scraper.saveData('test-products.json');

      expect(writeFileSpy).toHaveBeenCalled();
      expect(writeFileSpy).toHaveBeenCalledWith(
        expect.stringContaining('test-products.json'),
        expect.stringContaining('Product 1')
      );
    });
  });

  describe('getStats', () => {
    it('should return correct statistics', () => {
      scraper.scrapedProducts = [
        { title: 'Product 1' },
        { title: 'Product 2' }
      ];
      scraper.errors = [{ error: 'Test error' }];

      const stats = scraper.getStats();

      expect(stats.totalProducts).toBe(2);
      expect(stats.errors).toBe(1);
      expect(stats.successRate).toBe(66.67);
    });
  });

  describe('cleanup', () => {
    it('should cleanup resources', async () => {
      await scraper.initialize();
      await scraper.cleanup();

      expect(mockPage.close).toHaveBeenCalled();
      expect(mockBrowser.close).toHaveBeenCalled();
    });
  });
});
