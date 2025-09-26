/**
 * Unit Tests for Article Generator Module
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import ArticleGenerator from '../../src/article-generator.js';

// Mock OpenAI
jest.mock('openai', () => {
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
      chat: {
        completions: {
          create: jest.fn()
        }
      }
    }))
  };
});

// Mock logger
jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    info: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    generationStart: jest.fn(),
    generationComplete: jest.fn(),
    generationProgress: jest.fn()
  }
}));

// Mock data validator
jest.mock('../../src/utils/data-validator.js', () => ({
  validateArticleData: jest.fn((data) => data),
  cleanArticleData: jest.fn((data) => data),
  calculateQualityScore: jest.fn(() => 85)
}));

describe('ArticleGenerator', () => {
  let generator;
  let mockOpenAI;

  beforeEach(() => {
    const OpenAI = require('openai').default;
    mockOpenAI = new OpenAI();
    
    generator = new ArticleGenerator({
      openai: {
        apiKey: 'test-api-key',
        model: 'gpt-3.5-turbo',
        maxTokens: 1000,
        temperature: 0.7
      },
      prompts: {
        default: {
          systemPrompt: 'Test system prompt',
          userPrompt: 'Test user prompt for {productTitle}',
          maxTokens: 1000,
          temperature: 0.7
        }
      }
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generateArticle', () => {
    it('should generate article successfully', async () => {
      const productData = {
        title: 'Test Product',
        price: 'Rp 100.000',
        rating: '4.5',
        description: 'Test description',
        brand: 'Test Brand',
        category: 'electronics'
      };

      const mockResponse = {
        choices: [{
          message: {
            content: 'Test article content with proper structure and headings.'
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const result = await generator.generateArticle(productData);

      expect(result).toBeDefined();
      expect(result.title).toBeDefined();
      expect(result.content).toBeDefined();
      expect(mockOpenAI.chat.completions.create).toHaveBeenCalledWith({
        model: 'gpt-3.5-turbo',
        messages: expect.any(Array),
        max_tokens: 1000,
        temperature: 0.7,
        top_p: 1,
        frequency_penalty: 0.5,
        presence_penalty: 0.3
      });
    });

    it('should handle generation errors gracefully', async () => {
      const productData = {
        title: 'Test Product',
        price: 'Rp 100.000'
      };

      mockOpenAI.chat.completions.create.mockRejectedValue(new Error('API Error'));

      const result = await generator.generateArticle(productData);

      expect(result).toBeNull();
      expect(generator.errors).toHaveLength(1);
    });

    it('should validate product data before generation', async () => {
      const result = await generator.generateArticle(null);

      expect(result).toBeNull();
      expect(generator.errors).toHaveLength(1);
    });
  });

  describe('buildArticlePrompt', () => {
    it('should build prompt with product data', () => {
      const productData = {
        title: 'Test Product',
        price: 'Rp 100.000',
        rating: '4.5',
        description: 'Test description',
        brand: 'Test Brand',
        category: 'electronics'
      };

      const template = {
        userPrompt: 'Create article for {productTitle} with price {productPrice}',
        systemPrompt: 'You are a reviewer'
      };

      const result = generator.buildArticlePrompt(productData, template);

      expect(result).toContain('Test Product');
      expect(result).toContain('Rp 100.000');
    });
  });

  describe('processGeneratedContent', () => {
    it('should process content into structured article', () => {
      const content = 'Test Article Title\n\nThis is the article content with multiple paragraphs.';
      const productData = {
        title: 'Test Product',
        category: 'electronics'
      };

      const result = generator.processGeneratedContent(content, productData);

      expect(result.title).toBeDefined();
      expect(result.content).toBeDefined();
      expect(result.excerpt).toBeDefined();
      expect(result.seoTitle).toBeDefined();
      expect(result.metaDescription).toBeDefined();
      expect(result.keywords).toBeDefined();
      expect(result.tags).toBeDefined();
      expect(result.wordCount).toBeDefined();
      expect(result.generatedAt).toBeDefined();
      expect(result.status).toBe('draft');
    });
  });

  describe('extractExcerpt', () => {
    it('should extract excerpt from content', () => {
      const content = 'This is a test article. It has multiple sentences. The excerpt should be extracted properly.';
      
      const result = generator.extractExcerpt(content);

      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle short content', () => {
      const content = 'Short content.';
      
      const result = generator.extractExcerpt(content);

      expect(result).toBeDefined();
    });
  });

  describe('generateSEOTitle', () => {
    it('should generate SEO title', () => {
      const title = 'Test Product Review';
      const productData = {
        brand: 'Test Brand',
        category: 'electronics'
      };

      const result = generator.generateSEOTitle(title, productData);

      expect(result).toContain('Test Product Review');
      expect(result.length).toBeLessThanOrEqual(60);
    });

    it('should truncate long titles', () => {
      const title = 'This is a very long product title that should be truncated for SEO purposes';
      const productData = {};

      const result = generator.generateSEOTitle(title, productData);

      expect(result.length).toBeLessThanOrEqual(60);
      expect(result).toContain('...');
    });
  });

  describe('generateMetaDescription', () => {
    it('should generate meta description', () => {
      const excerpt = 'This is a test excerpt for the meta description.';
      const productData = {
        price: 'Rp 100.000',
        rating: '4.5'
      };

      const result = generator.generateMetaDescription(excerpt, productData);

      expect(result).toContain('Rp 100.000');
      expect(result).toContain('4.5');
      expect(result.length).toBeLessThanOrEqual(160);
    });
  });

  describe('extractKeywords', () => {
    it('should extract keywords from content and product data', () => {
      const content = 'This is a test article about smartphones and technology. It discusses various features and benefits.';
      const productData = {
        brand: 'Samsung',
        category: 'electronics',
        tags: ['smartphone', 'android']
      };

      const result = generator.extractKeywords(content, productData);

      expect(result).toContain('samsung');
      expect(result).toContain('electronics');
      expect(result).toContain('smartphone');
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('generateTags', () => {
    it('should generate tags from product data', () => {
      const productData = {
        category: 'electronics',
        brand: 'Samsung',
        price: 'Rp 100.000'
      };

      const result = generator.generateTags(productData);

      expect(result).toContain('electronics');
      expect(result).toContain('Samsung');
      expect(result).toContain('review');
      expect(result).toContain('rekomendasi');
    });
  });

  describe('countWords', () => {
    it('should count words correctly', () => {
      const content = 'This is a test article with multiple words.';
      
      const result = generator.countWords(content);

      expect(result).toBe(8);
    });
  });

  describe('cleanContent', () => {
    it('should clean content properly', () => {
      const content = 'This   is   a   test   article.\n\n\nWith   multiple   spaces.';
      
      const result = generator.cleanContent(content);

      expect(result).not.toContain('   ');
      expect(result).not.toContain('\n\n\n');
    });
  });

  describe('generateBatchArticles', () => {
    it('should generate multiple articles', async () => {
      const productsData = [
        { title: 'Product 1', price: 'Rp 100.000' },
        { title: 'Product 2', price: 'Rp 200.000' }
      ];

      const mockResponse = {
        choices: [{
          message: {
            content: 'Test article content'
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const result = await generator.generateBatchArticles(productsData);

      expect(result.articles).toHaveLength(2);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle batch generation errors', async () => {
      const productsData = [
        { title: 'Product 1', price: 'Rp 100.000' }
      ];

      mockOpenAI.chat.completions.create.mockRejectedValue(new Error('API Error'));

      const result = await generator.generateBatchArticles(productsData);

      expect(result.articles).toHaveLength(0);
      expect(result.errors).toHaveLength(1);
    });
  });

  describe('getStats', () => {
    it('should return correct statistics', () => {
      generator.generatedArticles = [
        { wordCount: 500, qualityScore: 80 },
        { wordCount: 600, qualityScore: 90 }
      ];
      generator.errors = [{ error: 'Test error' }];

      const stats = generator.getStats();

      expect(stats.totalArticles).toBe(2);
      expect(stats.totalErrors).toBe(1);
      expect(stats.successRate).toBe(66.67);
      expect(stats.avgWordCount).toBe(550);
      expect(stats.avgQualityScore).toBe(85);
    });
  });

  describe('cleanup', () => {
    it('should cleanup resources', () => {
      generator.generatedArticles = [{ title: 'Test' }];
      generator.errors = [{ error: 'Test' }];

      generator.cleanup();

      expect(generator.generatedArticles).toHaveLength(0);
      expect(generator.errors).toHaveLength(0);
    });
  });
});
