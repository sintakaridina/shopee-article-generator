/**
 * Unit Tests for Publisher Module
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import Publisher from '../../src/publisher.js';

// Mock Google APIs
jest.mock('googleapis', () => ({
  google: {
    auth: {
      GoogleAuth: jest.fn().mockImplementation(() => ({
        setCredentials: jest.fn(),
        isTokenExpiring: jest.fn(() => false)
      }))
    },
    blogger: jest.fn(() => ({
      blogs: {
        get: jest.fn()
      },
      posts: {
        insert: jest.fn(),
        list: jest.fn(),
        update: jest.fn(),
        delete: jest.fn()
      }
    })),
    sheets: jest.fn(() => ({
      spreadsheets: {
        get: jest.fn(),
        values: {
          get: jest.fn(),
          append: jest.fn()
        }
      }
    }))
  }
}));

// Mock logger
jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    info: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    publishing: jest.fn(),
    publishingStart: jest.fn(),
    publishingComplete: jest.fn(),
    publishingProgress: jest.fn()
  }
}));

describe('Publisher', () => {
  let publisher;
  let mockBlogger;
  let mockSheets;

  beforeEach(() => {
    const { google } = require('googleapis');
    
    mockBlogger = {
      blogs: {
        get: jest.fn()
      },
      posts: {
        insert: jest.fn(),
        list: jest.fn(),
        update: jest.fn(),
        delete: jest.fn()
      }
    };

    mockSheets = {
      spreadsheets: {
        get: jest.fn(),
        values: {
          get: jest.fn(),
          append: jest.fn()
        }
      }
    };

    google.blogger.mockReturnValue(mockBlogger);
    google.sheets.mockReturnValue(mockSheets);

    publisher = new Publisher({
      google: {
        credentials: '{"type":"service_account","project_id":"test"}',
        blogId: 'test-blog-id',
        sheetId: 'test-sheet-id'
      }
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('initialize', () => {
    it('should initialize publisher successfully', async () => {
      mockBlogger.blogs.get.mockResolvedValue({
        data: {
          title: 'Test Blog',
          url: 'https://test-blog.blogspot.com'
        }
      });

      mockSheets.spreadsheets.get.mockResolvedValue({
        data: {
          properties: {
            title: 'Test Sheet'
          }
        }
      });

      await publisher.initialize();

      expect(mockBlogger.blogs.get).toHaveBeenCalledWith({
        blogId: 'test-blog-id'
      });
      expect(mockSheets.spreadsheets.get).toHaveBeenCalledWith({
        spreadsheetId: 'test-sheet-id'
      });
    });

    it('should handle initialization errors', async () => {
      mockBlogger.blogs.get.mockRejectedValue(new Error('Authentication failed'));

      await expect(publisher.initialize()).rejects.toThrow('Authentication failed');
    });
  });

  describe('publishArticle', () => {
    beforeEach(async () => {
      await publisher.initialize();
    });

    it('should publish article successfully', async () => {
      const articleData = {
        title: 'Test Article',
        content: 'Test content',
        tags: ['test', 'article'],
        metaDescription: 'Test description',
        keywords: ['test', 'keywords']
      };

      const mockResponse = {
        data: {
          id: 'test-post-id',
          blog: {
            url: 'https://test-blog.blogspot.com'
          }
        }
      };

      mockBlogger.posts.insert.mockResolvedValue(mockResponse);
      mockSheets.spreadsheets.values.append.mockResolvedValue({});

      const result = await publisher.publishArticle(articleData);

      expect(result).toBeDefined();
      expect(result.title).toBe('Test Article');
      expect(result.bloggerPostId).toBe('test-post-id');
      expect(result.status).toBe('published');
      expect(mockBlogger.posts.insert).toHaveBeenCalledWith({
        blogId: 'test-blog-id',
        resource: expect.objectContaining({
          title: 'Test Article',
          content: expect.any(String),
          labels: ['test', 'article']
        })
      });
    });

    it('should handle publishing errors gracefully', async () => {
      const articleData = {
        title: 'Test Article',
        content: 'Test content'
      };

      mockBlogger.posts.insert.mockRejectedValue(new Error('Publishing failed'));

      const result = await publisher.publishArticle(articleData);

      expect(result).toBeNull();
      expect(publisher.errors).toHaveLength(1);
    });

    it('should validate article data before publishing', async () => {
      const result = await publisher.publishArticle(null);

      expect(result).toBeNull();
      expect(publisher.errors).toHaveLength(1);
    });
  });

  describe('formatContent', () => {
    it('should format content for Blogger', () => {
      const content = 'This is **bold** text and *italic* text.';
      
      const result = publisher.formatContent(content);

      expect(result).toContain('<strong>bold</strong>');
      expect(result).toContain('<em>italic</em>');
      expect(result).toContain('<p>');
    });
  });

  describe('escapeHtml', () => {
    it('should escape HTML characters', () => {
      const text = 'This is <script>alert("test")</script> text.';
      
      const result = publisher.escapeHtml(text);

      expect(result).toContain('&lt;script&gt;');
      expect(result).toContain('&quot;test&quot;');
    });
  });

  describe('updateTrackingSheet', () => {
    it('should update tracking sheet successfully', async () => {
      const publicationData = {
        id: 'test-id',
        title: 'Test Article',
        publishedAt: '2024-01-01T00:00:00Z',
        bloggerUrl: 'https://test-blog.blogspot.com/test-post',
        category: 'electronics',
        status: 'published',
        wordCount: 500,
        qualityScore: 85,
        tags: ['test', 'article']
      };

      mockSheets.spreadsheets.values.append.mockResolvedValue({});

      await publisher.updateTrackingSheet(publicationData);

      expect(mockSheets.spreadsheets.values.append).toHaveBeenCalledWith({
        spreadsheetId: 'test-sheet-id',
        range: 'Sheet1!A:I',
        valueInputOption: 'RAW',
        resource: {
          values: expect.arrayContaining([
            expect.arrayContaining([
              'test-id',
              'Test Article',
              '2024-01-01T00:00:00Z',
              'https://test-blog.blogspot.com/test-post',
              'electronics',
              'published',
              500,
              85,
              'test, article'
            ])
          ])
        }
      });
    });

    it('should handle tracking sheet errors', async () => {
      const publicationData = {
        id: 'test-id',
        title: 'Test Article'
      };

      mockSheets.spreadsheets.values.append.mockRejectedValue(new Error('Sheet update failed'));

      await expect(publisher.updateTrackingSheet(publicationData)).rejects.toThrow('Sheet update failed');
    });
  });

  describe('publishBatchArticles', () => {
    beforeEach(async () => {
      await publisher.initialize();
    });

    it('should publish multiple articles', async () => {
      const articlesData = [
        { title: 'Article 1', content: 'Content 1' },
        { title: 'Article 2', content: 'Content 2' }
      ];

      const mockResponse = {
        data: {
          id: 'test-post-id',
          blog: { url: 'https://test-blog.blogspot.com' }
        }
      };

      mockBlogger.posts.insert.mockResolvedValue(mockResponse);
      mockSheets.spreadsheets.values.append.mockResolvedValue({});

      const result = await publisher.publishBatchArticles(articlesData);

      expect(result.published).toHaveLength(2);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle batch publishing errors', async () => {
      const articlesData = [
        { title: 'Article 1', content: 'Content 1' }
      ];

      mockBlogger.posts.insert.mockRejectedValue(new Error('Publishing failed'));

      const result = await publisher.publishBatchArticles(articlesData);

      expect(result.published).toHaveLength(0);
      expect(result.errors).toHaveLength(1);
    });
  });

  describe('getBlogInfo', () => {
    it('should get blog information', async () => {
      const mockBlogInfo = {
        data: {
          id: 'test-blog-id',
          title: 'Test Blog',
          url: 'https://test-blog.blogspot.com',
          description: 'Test description'
        }
      };

      mockBlogger.blogs.get.mockResolvedValue(mockBlogInfo);

      const result = await publisher.getBlogInfo();

      expect(result.id).toBe('test-blog-id');
      expect(result.title).toBe('Test Blog');
      expect(result.url).toBe('https://test-blog.blogspot.com');
    });
  });

  describe('getPublishedPosts', () => {
    it('should get published posts', async () => {
      const mockPosts = [
        { id: 'post-1', title: 'Post 1' },
        { id: 'post-2', title: 'Post 2' }
      ];

      mockBlogger.posts.list.mockResolvedValue({
        data: { items: mockPosts }
      });

      const result = await publisher.getPublishedPosts(10);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('post-1');
    });
  });

  describe('updatePost', () => {
    it('should update existing post', async () => {
      const updateData = {
        title: 'Updated Title',
        content: 'Updated content'
      };

      const mockResponse = {
        data: { id: 'test-post-id' }
      };

      mockBlogger.posts.update.mockResolvedValue(mockResponse);

      const result = await publisher.updatePost('test-post-id', updateData);

      expect(result.id).toBe('test-post-id');
      expect(mockBlogger.posts.update).toHaveBeenCalledWith({
        blogId: 'test-blog-id',
        postId: 'test-post-id',
        resource: updateData
      });
    });
  });

  describe('deletePost', () => {
    it('should delete post successfully', async () => {
      mockBlogger.posts.delete.mockResolvedValue({});

      const result = await publisher.deletePost('test-post-id');

      expect(result).toBe(true);
      expect(mockBlogger.posts.delete).toHaveBeenCalledWith({
        blogId: 'test-blog-id',
        postId: 'test-post-id'
      });
    });

    it('should handle delete errors', async () => {
      mockBlogger.posts.delete.mockRejectedValue(new Error('Delete failed'));

      const result = await publisher.deletePost('test-post-id');

      expect(result).toBe(false);
    });
  });

  describe('getTrackingData', () => {
    it('should get tracking data from sheet', async () => {
      const mockData = [
        ['ID', 'Title', 'Date', 'URL'],
        ['1', 'Article 1', '2024-01-01', 'https://test.com/1']
      ];

      mockSheets.spreadsheets.values.get.mockResolvedValue({
        data: { values: mockData }
      });

      const result = await publisher.getTrackingData('Sheet1!A:D');

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(['ID', 'Title', 'Date', 'URL']);
    });
  });

  describe('getStats', () => {
    it('should return correct statistics', () => {
      publisher.publishedArticles = [
        { wordCount: 500, qualityScore: 80 },
        { wordCount: 600, qualityScore: 90 }
      ];
      publisher.errors = [{ error: 'Test error' }];

      const stats = publisher.getStats();

      expect(stats.totalPublished).toBe(2);
      expect(stats.totalErrors).toBe(1);
      expect(stats.successRate).toBe(66.67);
      expect(stats.avgWordCount).toBe(550);
      expect(stats.avgQualityScore).toBe(85);
    });
  });

  describe('cleanup', () => {
    it('should cleanup resources', () => {
      publisher.publishedArticles = [{ title: 'Test' }];
      publisher.errors = [{ error: 'Test' }];

      publisher.cleanup();

      expect(publisher.publishedArticles).toHaveLength(0);
      expect(publisher.errors).toHaveLength(0);
    });
  });
});
