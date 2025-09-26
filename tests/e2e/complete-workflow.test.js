/**
 * End-to-End Tests for Complete Workflow
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import nock from 'nock';

// Mock environment variables
process.env.OPENAI_API_KEY = 'test-openai-key';
process.env.GOOGLE_CREDENTIALS = '{"type":"service_account","project_id":"test"}';
process.env.BLOG_ID = 'test-blog-id';
process.env.SHEET_ID = 'test-sheet-id';
process.env.MAX_PRODUCTS = '5';
process.env.CATEGORIES = 'electronics';

describe('Complete Workflow E2E Tests', () => {
  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Clean up nock interceptors
    nock.cleanAll();
  });

  describe('Full Article Generation Workflow', () => {
    it('should complete full workflow from scraping to publishing', async () => {
      // Mock Shopee website
      nock('https://shopee.co.id')
        .get('/search')
        .query({ keyword: 'smartphone' })
        .reply(200, `
          <html>
            <body>
              <div data-testid="product-item">
                <div data-testid="product-title">Samsung Galaxy S24</div>
                <div data-testid="product-price">Rp 8.000.000</div>
                <div data-testid="product-rating">4.8</div>
                <div data-testid="product-sold">500+ terjual</div>
                <img src="https://example.com/samsung-s24.jpg" />
                <a href="https://shopee.co.id/samsung-galaxy-s24">Link</a>
              </div>
              <div data-testid="product-item">
                <div data-testid="product-title">iPhone 15 Pro</div>
                <div data-testid="product-price">Rp 15.000.000</div>
                <div data-testid="product-rating">4.9</div>
                <div data-testid="product-sold">200+ terjual</div>
                <img src="https://example.com/iphone-15-pro.jpg" />
                <a href="https://shopee.co.id/iphone-15-pro">Link</a>
              </div>
            </body>
          </html>
        `);

      // Mock OpenAI API
      nock('https://api.openai.com')
        .post('/v1/chat/completions')
        .reply(200, {
          choices: [{
            message: {
              content: `# Review Samsung Galaxy S24: Smartphone Flagship Terbaru

## Pengantar
Samsung Galaxy S24 adalah smartphone flagship terbaru dari Samsung yang menawarkan performa tinggi dan fitur canggih. Dengan harga Rp 8.000.000, smartphone ini cocok untuk pengguna yang menginginkan performa terbaik.

## Spesifikasi Produk
- Layar: 6.2 inch Dynamic AMOLED 2X
- Prosesor: Snapdragon 8 Gen 3
- RAM: 8GB
- Storage: 256GB
- Kamera: 50MP + 12MP + 10MP
- Baterai: 4000mAh

## Kelebihan
- Performa sangat cepat
- Kamera berkualitas tinggi
- Desain premium
- Baterai tahan lama

## Kekurangan
- Harga cukup mahal
- Tidak ada charger di dalam kotak

## Kesimpulan
Samsung Galaxy S24 adalah pilihan yang tepat untuk pengguna yang menginginkan smartphone flagship dengan performa terbaik. Meskipun harganya cukup mahal, fitur dan performa yang ditawarkan sebanding dengan investasi yang dikeluarkan.`
            }
          }]
        })
        .post('/v1/chat/completions')
        .reply(200, {
          choices: [{
            message: {
              content: `# Review iPhone 15 Pro: Smartphone Premium Apple Terbaru

## Pengantar
iPhone 15 Pro adalah smartphone premium terbaru dari Apple yang menawarkan performa luar biasa dan desain yang elegan. Dengan harga Rp 15.000.000, smartphone ini menjadi pilihan utama untuk pengguna yang menginginkan kualitas terbaik.

## Spesifikasi Produk
- Layar: 6.1 inch Super Retina XDR
- Prosesor: A17 Pro
- RAM: 8GB
- Storage: 256GB
- Kamera: 48MP + 12MP + 12MP
- Baterai: 3274mAh

## Kelebihan
- Performa sangat cepat
- Kamera berkualitas tinggi
- Desain premium titanium
- Sistem operasi iOS yang smooth

## Kekurangan
- Harga sangat mahal
- Tidak ada charger di dalam kotak
- Port Lightning yang sudah tidak digunakan

## Kesimpulan
iPhone 15 Pro adalah smartphone premium yang menawarkan performa terbaik di kelasnya. Meskipun harganya sangat mahal, kualitas dan performa yang ditawarkan sebanding dengan investasi yang dikeluarkan.`
            }
          }]
        });

      // Mock Google Blogger API
      nock('https://blogger.googleapis.com')
        .get('/v3/blogs/test-blog-id')
        .reply(200, {
          id: 'test-blog-id',
          title: 'Test Blog',
          url: 'https://test-blog.blogspot.com'
        });

      nock('https://blogger.googleapis.com')
        .post('/v3/blogs/test-blog-id/posts')
        .reply(200, {
          id: 'post-1',
          title: 'Review Samsung Galaxy S24: Smartphone Flagship Terbaru',
          url: 'https://test-blog.blogspot.com/post-1'
        });

      nock('https://blogger.googleapis.com')
        .post('/v3/blogs/test-blog-id/posts')
        .reply(200, {
          id: 'post-2',
          title: 'Review iPhone 15 Pro: Smartphone Premium Apple Terbaru',
          url: 'https://test-blog.blogspot.com/post-2'
        });

      // Mock Google Sheets API
      nock('https://sheets.googleapis.com')
        .get('/v4/spreadsheets/test-sheet-id')
        .reply(200, {
          properties: {
            title: 'Test Sheet'
          }
        });

      nock('https://sheets.googleapis.com')
        .post('/v4/spreadsheets/test-sheet-id/values/Sheet1!A:I:append')
        .reply(200, {
          updates: {
            updatedRows: 1
          }
        });

      nock('https://sheets.googleapis.com')
        .post('/v4/spreadsheets/test-sheet-id/values/Sheet1!A:I:append')
        .reply(200, {
          updates: {
            updatedRows: 1
          }
        });

      // Mock Playwright browser
      const mockPage = {
        goto: jest.fn().mockResolvedValue(),
        waitForSelector: jest.fn().mockResolvedValue(),
        $$eval: jest.fn().mockResolvedValue([
          {
            title: 'Samsung Galaxy S24',
            price: 'Rp 8.000.000',
            rating: '4.8',
            soldCount: '500+ terjual',
            imageUrl: 'https://example.com/samsung-s24.jpg',
            productUrl: 'https://shopee.co.id/samsung-galaxy-s24',
            scrapedAt: new Date().toISOString()
          },
          {
            title: 'iPhone 15 Pro',
            price: 'Rp 15.000.000',
            rating: '4.9',
            soldCount: '200+ terjual',
            imageUrl: 'https://example.com/iphone-15-pro.jpg',
            productUrl: 'https://shopee.co.id/iphone-15-pro',
            scrapedAt: new Date().toISOString()
          }
        ])
      };

      const mockBrowser = {
        newContext: jest.fn().mockResolvedValue({
          newPage: jest.fn().mockResolvedValue(mockPage)
        }),
        close: jest.fn()
      };

      const { chromium } = await import('playwright');
      chromium.launch = jest.fn().mockResolvedValue(mockBrowser);

      // Import and run the application
      const { default: ShopeeArticleGenerator } = await import('../../src/index.js');
      
      const app = new ShopeeArticleGenerator();
      
      await app.initialize();
      await app.run();

      // Verify all APIs were called
      expect(nock.isDone()).toBe(true);
    });

    it('should handle errors gracefully in full workflow', async () => {
      // Mock Shopee website error
      nock('https://shopee.co.id')
        .get('/search')
        .query({ keyword: 'smartphone' })
        .reply(500, 'Internal Server Error');

      // Mock Playwright browser with error
      const mockPage = {
        goto: jest.fn().mockRejectedValue(new Error('Navigation failed')),
        close: jest.fn()
      };

      const mockBrowser = {
        newContext: jest.fn().mockResolvedValue({
          newPage: jest.fn().mockResolvedValue(mockPage)
        }),
        close: jest.fn()
      };

      const { chromium } = await import('playwright');
      chromium.launch = jest.fn().mockResolvedValue(mockBrowser);

      // Import and run the application
      const { default: ShopeeArticleGenerator } = await import('../../src/index.js');
      
      const app = new ShopeeArticleGenerator();
      
      await app.initialize();
      
      // Should throw error for failed workflow
      await expect(app.run()).rejects.toThrow();
    });

    it('should handle partial failures in workflow', async () => {
      // Mock Shopee website
      nock('https://shopee.co.id')
        .get('/search')
        .query({ keyword: 'smartphone' })
        .reply(200, `
          <html>
            <body>
              <div data-testid="product-item">
                <div data-testid="product-title">Samsung Galaxy S24</div>
                <div data-testid="product-price">Rp 8.000.000</div>
                <div data-testid="product-rating">4.8</div>
                <div data-testid="product-sold">500+ terjual</div>
                <img src="https://example.com/samsung-s24.jpg" />
                <a href="https://shopee.co.id/samsung-galaxy-s24">Link</a>
              </div>
            </body>
          </html>
        `);

      // Mock OpenAI API - first call succeeds, second fails
      nock('https://api.openai.com')
        .post('/v1/chat/completions')
        .reply(200, {
          choices: [{
            message: {
              content: 'Test article content generated by AI'
            }
          }]
        })
        .post('/v1/chat/completions')
        .reply(429, {
          error: {
            message: 'Rate limit exceeded',
            type: 'rate_limit_exceeded'
          }
        });

      // Mock Google Blogger API
      nock('https://blogger.googleapis.com')
        .get('/v3/blogs/test-blog-id')
        .reply(200, {
          id: 'test-blog-id',
          title: 'Test Blog',
          url: 'https://test-blog.blogspot.com'
        });

      nock('https://blogger.googleapis.com')
        .post('/v3/blogs/test-blog-id/posts')
        .reply(200, {
          id: 'post-1',
          title: 'Test Article',
          url: 'https://test-blog.blogspot.com/post-1'
        });

      // Mock Google Sheets API
      nock('https://sheets.googleapis.com')
        .get('/v4/spreadsheets/test-sheet-id')
        .reply(200, {
          properties: {
            title: 'Test Sheet'
          }
        });

      nock('https://sheets.googleapis.com')
        .post('/v4/spreadsheets/test-sheet-id/values/Sheet1!A:I:append')
        .reply(200, {
          updates: {
            updatedRows: 1
          }
        });

      // Mock Playwright browser
      const mockPage = {
        goto: jest.fn().mockResolvedValue(),
        waitForSelector: jest.fn().mockResolvedValue(),
        $$eval: jest.fn().mockResolvedValue([
          {
            title: 'Samsung Galaxy S24',
            price: 'Rp 8.000.000',
            rating: '4.8',
            soldCount: '500+ terjual',
            imageUrl: 'https://example.com/samsung-s24.jpg',
            productUrl: 'https://shopee.co.id/samsung-galaxy-s24',
            scrapedAt: new Date().toISOString()
          }
        ])
      };

      const mockBrowser = {
        newContext: jest.fn().mockResolvedValue({
          newPage: jest.fn().mockResolvedValue(mockPage)
        }),
        close: jest.fn()
      };

      const { chromium } = await import('playwright');
      chromium.launch = jest.fn().mockResolvedValue(mockBrowser);

      // Import and run the application
      const { default: ShopeeArticleGenerator } = await import('../../src/index.js');
      
      const app = new ShopeeArticleGenerator();
      
      await app.initialize();
      
      // Should handle partial failures gracefully
      try {
        await app.run();
      } catch (error) {
        // Should have some successful operations
        expect(app.scraper.scrapedProducts.length).toBeGreaterThan(0);
      }
    });
  });

  describe('Performance Testing', () => {
    it('should complete workflow within reasonable time', async () => {
      const startTime = Date.now();

      // Mock all APIs with fast responses
      nock('https://shopee.co.id')
        .get('/search')
        .query({ keyword: 'smartphone' })
        .reply(200, `
          <html>
            <body>
              <div data-testid="product-item">
                <div data-testid="product-title">Test Smartphone</div>
                <div data-testid="product-price">Rp 1.000.000</div>
                <div data-testid="product-rating">4.5</div>
                <div data-testid="product-sold">100+ terjual</div>
                <img src="https://example.com/image.jpg" />
                <a href="https://shopee.co.id/test-product">Link</a>
              </div>
            </body>
          </html>
        `);

      nock('https://api.openai.com')
        .post('/v1/chat/completions')
        .reply(200, {
          choices: [{
            message: {
              content: 'Test article content'
            }
          }]
        });

      nock('https://blogger.googleapis.com')
        .get('/v3/blogs/test-blog-id')
        .reply(200, {
          id: 'test-blog-id',
          title: 'Test Blog',
          url: 'https://test-blog.blogspot.com'
        });

      nock('https://blogger.googleapis.com')
        .post('/v3/blogs/test-blog-id/posts')
        .reply(200, {
          id: 'post-1',
          title: 'Test Article',
          url: 'https://test-blog.blogspot.com/post-1'
        });

      nock('https://sheets.googleapis.com')
        .get('/v4/spreadsheets/test-sheet-id')
        .reply(200, {
          properties: {
            title: 'Test Sheet'
          }
        });

      nock('https://sheets.googleapis.com')
        .post('/v4/spreadsheets/test-sheet-id/values/Sheet1!A:I:append')
        .reply(200, {
          updates: {
            updatedRows: 1
          }
        });

      // Mock Playwright browser
      const mockPage = {
        goto: jest.fn().mockResolvedValue(),
        waitForSelector: jest.fn().mockResolvedValue(),
        $$eval: jest.fn().mockResolvedValue([
          {
            title: 'Test Smartphone',
            price: 'Rp 1.000.000',
            rating: '4.5',
            soldCount: '100+ terjual',
            imageUrl: 'https://example.com/image.jpg',
            productUrl: 'https://shopee.co.id/test-product',
            scrapedAt: new Date().toISOString()
          }
        ])
      };

      const mockBrowser = {
        newContext: jest.fn().mockResolvedValue({
          newPage: jest.fn().mockResolvedValue(mockPage)
        }),
        close: jest.fn()
      };

      const { chromium } = await import('playwright');
      chromium.launch = jest.fn().mockResolvedValue(mockBrowser);

      // Import and run the application
      const { default: ShopeeArticleGenerator } = await import('../../src/index.js');
      
      const app = new ShopeeArticleGenerator();
      
      await app.initialize();
      await app.run();

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete within 30 seconds (allowing for API delays)
      expect(duration).toBeLessThan(30000);
    });
  });

  describe('Data Persistence', () => {
    it('should save data to files during workflow', async () => {
      // Mock all APIs
      nock('https://shopee.co.id')
        .get('/search')
        .query({ keyword: 'smartphone' })
        .reply(200, `
          <html>
            <body>
              <div data-testid="product-item">
                <div data-testid="product-title">Test Smartphone</div>
                <div data-testid="product-price">Rp 1.000.000</div>
                <div data-testid="product-rating">4.5</div>
                <div data-testid="product-sold">100+ terjual</div>
                <img src="https://example.com/image.jpg" />
                <a href="https://shopee.co.id/test-product">Link</a>
              </div>
            </body>
          </html>
        `);

      nock('https://api.openai.com')
        .post('/v1/chat/completions')
        .reply(200, {
          choices: [{
            message: {
              content: 'Test article content'
            }
          }]
        });

      nock('https://blogger.googleapis.com')
        .get('/v3/blogs/test-blog-id')
        .reply(200, {
          id: 'test-blog-id',
          title: 'Test Blog',
          url: 'https://test-blog.blogspot.com'
        });

      nock('https://blogger.googleapis.com')
        .post('/v3/blogs/test-blog-id/posts')
        .reply(200, {
          id: 'post-1',
          title: 'Test Article',
          url: 'https://test-blog.blogspot.com/post-1'
        });

      nock('https://sheets.googleapis.com')
        .get('/v4/spreadsheets/test-sheet-id')
        .reply(200, {
          properties: {
            title: 'Test Sheet'
          }
        });

      nock('https://sheets.googleapis.com')
        .post('/v4/spreadsheets/test-sheet-id/values/Sheet1!A:I:append')
        .reply(200, {
          updates: {
            updatedRows: 1
          }
        });

      // Mock Playwright browser
      const mockPage = {
        goto: jest.fn().mockResolvedValue(),
        waitForSelector: jest.fn().mockResolvedValue(),
        $$eval: jest.fn().mockResolvedValue([
          {
            title: 'Test Smartphone',
            price: 'Rp 1.000.000',
            rating: '4.5',
            soldCount: '100+ terjual',
            imageUrl: 'https://example.com/image.jpg',
            productUrl: 'https://shopee.co.id/test-product',
            scrapedAt: new Date().toISOString()
          }
        ])
      };

      const mockBrowser = {
        newContext: jest.fn().mockResolvedValue({
          newPage: jest.fn().mockResolvedValue(mockPage)
        }),
        close: jest.fn()
      };

      const { chromium } = await import('playwright');
      chromium.launch = jest.fn().mockResolvedValue(mockBrowser);

      // Mock file system operations
      const fs = await import('fs/promises');
      const writeFileSpy = jest.spyOn(fs, 'writeFile').mockResolvedValue();

      // Import and run the application
      const { default: ShopeeArticleGenerator } = await import('../../src/index.js');
      
      const app = new ShopeeArticleGenerator();
      
      await app.initialize();
      await app.run();

      // Verify data was saved
      expect(writeFileSpy).toHaveBeenCalled();
    });
  });
});
