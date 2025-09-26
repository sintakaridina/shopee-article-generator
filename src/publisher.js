/**
 * Publisher Module
 * 
 * Handles publishing articles to Google Blogger and tracking in Google Sheets
 * Manages OAuth2 authentication and API interactions
 */

import { google } from 'googleapis';
import { logger } from './utils/logger.js';
import { logger as googleAuthLogger } from './utils/google-auth.js';
import fs from 'fs/promises';
import path from 'path';

class Publisher {
  constructor(config) {
    this.config = config;
    this.blogger = null;
    this.sheets = null;
    this.auth = null;
    this.publishedArticles = [];
    this.errors = [];
  }

  /**
   * Initialize publisher with Google APIs authentication
   */
  async initialize() {
    try {
      logger.publishing('Initializing publisher...');

      // Set up authentication
      this.auth = new google.auth.GoogleAuth({
        credentials: JSON.parse(this.config.google.credentials),
        scopes: [
          'https://www.googleapis.com/auth/blogger',
          'https://www.googleapis.com/auth/spreadsheets'
        ]
      });

      // Initialize Blogger API
      this.blogger = google.blogger({
        version: 'v3',
        auth: this.auth
      });

      // Initialize Sheets API
      this.sheets = google.sheets({
        version: 'v4',
        auth: this.auth
      });

      // Test authentication
      await this.testAuthentication();

      logger.publishing('Publisher initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize publisher:', error);
      throw error;
    }
  }

  /**
   * Test Google APIs authentication
   */
  async testAuthentication() {
    try {
      // Test Blogger API
      const blogInfo = await this.blogger.blogs.get({
        blogId: this.config.google.blogId
      });

      logger.publishing('Blogger API authentication successful', {
        blogTitle: blogInfo.data.title,
        blogUrl: blogInfo.data.url
      });

      // Test Sheets API
      const sheetInfo = await this.sheets.spreadsheets.get({
        spreadsheetId: this.config.google.sheetId
      });

      logger.publishing('Sheets API authentication successful', {
        sheetTitle: sheetInfo.data.properties.title
      });

    } catch (error) {
      logger.error('Authentication test failed:', error);
      throw error;
    }
  }

  /**
   * Publish article to Google Blogger
   * @param {Object} articleData - Article data to publish
   * @returns {Object|null} Published article data or null if failed
   */
  async publishArticle(articleData) {
    try {
      logger.publishingStart(articleData.title);

      // Validate article data
      if (!articleData || !articleData.title || !articleData.content) {
        throw new Error('Invalid article data provided');
      }

      // Prepare blog post data
      const blogPost = {
        title: articleData.title,
        content: this.formatContent(articleData.content),
        labels: articleData.tags || [],
        customMetaData: {
          description: articleData.metaDescription || '',
          keywords: articleData.keywords?.join(', ') || ''
        }
      };

      // Publish to Blogger
      const response = await this.blogger.posts.insert({
        blogId: this.config.google.blogId,
        resource: blogPost
      });

      const publishedPost = response.data;
      const blogUrl = `https://${publishedPost.blog.url}/${publishedPost.id}`;

      // Create publication record
      const publicationData = {
        id: this.generateId(),
        articleId: articleData.id || this.generateId(),
        bloggerPostId: publishedPost.id,
        bloggerUrl: blogUrl,
        title: articleData.title,
        publishedAt: new Date().toISOString(),
        status: 'published',
        category: articleData.category,
        tags: articleData.tags,
        wordCount: articleData.wordCount,
        qualityScore: articleData.qualityScore
      };

      // Update tracking sheet
      await this.updateTrackingSheet(publicationData);

      this.publishedArticles.push(publicationData);
      
      logger.publishingComplete(articleData.title, blogUrl);
      return publicationData;

    } catch (error) {
      logger.error('Error publishing article:', error);
      this.errors.push({
        type: 'publishing',
        error: error.message,
        articleTitle: articleData?.title,
        timestamp: new Date()
      });
      return null;
    }
  }

  /**
   * Format content for Blogger publishing
   * @param {string} content - Raw article content
   * @returns {string} Formatted HTML content
   */
  formatContent(content) {
    // Convert markdown-like formatting to HTML
    let htmlContent = content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>');

    // Wrap in paragraph tags
    htmlContent = `<p>${htmlContent}</p>`;

    // Add SEO meta tags
    const seoMeta = `
      <meta name="description" content="${this.escapeHtml(content.substring(0, 160))}">
      <meta name="keywords" content="${this.escapeHtml(content.split(' ').slice(0, 10).join(', '))}">
    `;

    return seoMeta + htmlContent;
  }

  /**
   * Escape HTML characters
   * @param {string} text - Text to escape
   * @returns {string} Escaped HTML
   */
  escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Update tracking sheet with publication data
   * @param {Object} publicationData - Publication data to track
   */
  async updateTrackingSheet(publicationData) {
    try {
      const values = [
        [
          publicationData.id,
          publicationData.title,
          publicationData.publishedAt,
          publicationData.bloggerUrl,
          publicationData.category,
          publicationData.status,
          publicationData.wordCount,
          publicationData.qualityScore,
          publicationData.tags?.join(', ') || ''
        ]
      ];

      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.config.google.sheetId,
        range: 'Sheet1!A:I',
        valueInputOption: 'RAW',
        resource: { values }
      });

      logger.publishing('Tracking sheet updated', {
        articleId: publicationData.id,
        title: publicationData.title
      });

    } catch (error) {
      logger.error('Error updating tracking sheet:', error);
      throw error;
    }
  }

  /**
   * Publish multiple articles in batch
   * @param {Array} articlesData - Array of article data
   * @returns {Object} Batch publishing results
   */
  async publishBatchArticles(articlesData) {
    const published = [];
    const errors = [];

    logger.publishing(`Starting batch publishing for ${articlesData.length} articles`);

    for (let i = 0; i < articlesData.length; i++) {
      const articleData = articlesData[i];
      
      try {
        logger.publishingProgress(i + 1, articlesData.length, articleData.category);
        
        const publication = await this.publishArticle(articleData);
        if (publication) {
          published.push(publication);
        } else {
          errors.push({ article: articleData.title, error: 'Publishing failed' });
        }

        // Rate limiting between requests
        if (i < articlesData.length - 1) {
          await this.rateLimit();
        }

      } catch (error) {
        logger.error(`Error publishing article ${articleData.title}:`, error);
        errors.push({ article: articleData.title, error: error.message });
      }
    }

    logger.publishing(`Batch publishing completed: ${published.length} published, ${errors.length} errors`);
    return { published, errors };
  }

  /**
   * Apply rate limiting between API requests
   */
  async rateLimit() {
    const delay = Math.floor(Math.random() * 2000) + 1000; // 1-3 seconds
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Get blog information
   * @returns {Object} Blog information
   */
  async getBlogInfo() {
    try {
      const response = await this.blogger.blogs.get({
        blogId: this.config.google.blogId
      });

      return {
        id: response.data.id,
        title: response.data.title,
        url: response.data.url,
        description: response.data.description,
        published: response.data.published,
        updated: response.data.updated
      };

    } catch (error) {
      logger.error('Error getting blog info:', error);
      throw error;
    }
  }

  /**
   * Get published posts from blog
   * @param {number} maxResults - Maximum number of posts to retrieve
   * @returns {Array} Array of published posts
   */
  async getPublishedPosts(maxResults = 50) {
    try {
      const response = await this.blogger.posts.list({
        blogId: this.config.google.blogId,
        maxResults: maxResults,
        status: 'live'
      });

      return response.data.items || [];

    } catch (error) {
      logger.error('Error getting published posts:', error);
      throw error;
    }
  }

  /**
   * Update existing blog post
   * @param {string} postId - Blog post ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated post data
   */
  async updatePost(postId, updateData) {
    try {
      const response = await this.blogger.posts.update({
        blogId: this.config.google.blogId,
        postId: postId,
        resource: updateData
      });

      logger.publishing('Post updated successfully', { postId });
      return response.data;

    } catch (error) {
      logger.error('Error updating post:', error);
      throw error;
    }
  }

  /**
   * Delete blog post
   * @param {string} postId - Blog post ID
   * @returns {boolean} True if successful
   */
  async deletePost(postId) {
    try {
      await this.blogger.posts.delete({
        blogId: this.config.google.blogId,
        postId: postId
      });

      logger.publishing('Post deleted successfully', { postId });
      return true;

    } catch (error) {
      logger.error('Error deleting post:', error);
      return false;
    }
  }

  /**
   * Get tracking data from Google Sheets
   * @param {string} range - Sheet range to read
   * @returns {Array} Tracking data
   */
  async getTrackingData(range = 'Sheet1!A:I') {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.config.google.sheetId,
        range: range
      });

      return response.data.values || [];

    } catch (error) {
      logger.error('Error getting tracking data:', error);
      throw error;
    }
  }

  /**
   * Save publication data to file
   * @param {string} filename - Filename to save to
   */
  async savePublications(filename = 'published-articles.json') {
    try {
      const dataPath = path.join(process.cwd(), 'data', filename);
      const data = {
        publishedAt: new Date().toISOString(),
        totalPublished: this.publishedArticles.length,
        errors: this.errors,
        publications: this.publishedArticles
      };

      await fs.writeFile(dataPath, JSON.stringify(data, null, 2));
      logger.publishing(`Saved ${this.publishedArticles.length} publications to ${dataPath}`);

    } catch (error) {
      logger.error('Error saving publication data:', error);
      throw error;
    }
  }

  /**
   * Load existing publication data
   * @param {string} filename - Filename to load from
   * @returns {Object|null} Loaded data or null
   */
  async loadPublications(filename = 'published-articles.json') {
    try {
      const dataPath = path.join(process.cwd(), 'data', filename);
      const data = await fs.readFile(dataPath, 'utf8');
      return JSON.parse(data);

    } catch (error) {
      logger.warn(`Could not load publications from ${filename}:`, error.message);
      return null;
    }
  }

  /**
   * Generate unique ID
   * @returns {string} Unique ID
   */
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Get publishing statistics
   * @returns {Object} Publishing statistics
   */
  getStats() {
    const totalPublished = this.publishedArticles.length;
    const totalErrors = this.errors.length;
    const successRate = totalPublished / (totalPublished + totalErrors) * 100;

    const avgWordCount = totalPublished > 0
      ? this.publishedArticles.reduce((sum, pub) => sum + (pub.wordCount || 0), 0) / totalPublished
      : 0;

    const avgQualityScore = totalPublished > 0
      ? this.publishedArticles.reduce((sum, pub) => sum + (pub.qualityScore || 0), 0) / totalPublished
      : 0;

    return {
      totalPublished,
      totalErrors,
      successRate: Math.round(successRate * 100) / 100,
      avgWordCount: Math.round(avgWordCount),
      avgQualityScore: Math.round(avgQualityScore * 100) / 100
    };
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.publishedArticles = [];
    this.errors = [];
    logger.publishing('Publisher cleanup completed');
  }
}

export default Publisher;
