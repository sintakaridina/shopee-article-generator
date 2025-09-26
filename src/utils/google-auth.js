/**
 * Google Authentication Utility Module
 * 
 * Handles OAuth2 authentication and credential management for Google APIs
 * Provides secure token management and refresh mechanisms
 */

import { google } from 'googleapis';
import { logger } from './logger.js';
import fs from 'fs/promises';
import path from 'path';

class GoogleAuth {
  constructor(config) {
    this.config = config;
    this.auth = null;
    this.credentials = null;
    this.tokenPath = path.join(process.cwd(), 'data', 'google-tokens.json');
  }

  /**
   * Initialize Google authentication
   */
  async initialize() {
    try {
      logger.info('Initializing Google authentication...');

      // Parse credentials
      this.credentials = JSON.parse(this.config.google.credentials);

      // Set up authentication
      this.auth = new google.auth.GoogleAuth({
        credentials: this.credentials,
        scopes: [
          'https://www.googleapis.com/auth/blogger',
          'https://www.googleapis.com/auth/spreadsheets'
        ]
      });

      // Load existing tokens if available
      await this.loadTokens();

      // Test authentication
      await this.testAuth();

      logger.info('Google authentication initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Google authentication:', error);
      throw error;
    }
  }

  /**
   * Test authentication by making a simple API call
   */
  async testAuth() {
    try {
      // Test with Blogger API
      const blogger = google.blogger({ version: 'v3', auth: this.auth });
      await blogger.blogs.get({ blogId: this.config.google.blogId });

      logger.info('Google authentication test successful');
    } catch (error) {
      logger.error('Google authentication test failed:', error);
      throw error;
    }
  }

  /**
   * Load existing tokens from file
   */
  async loadTokens() {
    try {
      const tokenData = await fs.readFile(this.tokenPath, 'utf8');
      const tokens = JSON.parse(tokenData);
      
      this.auth.setCredentials(tokens);
      logger.info('Google tokens loaded successfully');
    } catch (error) {
      logger.warn('Could not load existing tokens:', error.message);
    }
  }

  /**
   * Save tokens to file
   */
  async saveTokens() {
    try {
      const tokens = this.auth.credentials;
      await fs.writeFile(this.tokenPath, JSON.stringify(tokens, null, 2));
      logger.info('Google tokens saved successfully');
    } catch (error) {
      logger.error('Error saving tokens:', error);
    }
  }

  /**
   * Refresh access token if needed
   */
  async refreshToken() {
    try {
      if (this.auth.isTokenExpiring()) {
        logger.info('Refreshing Google access token...');
        await this.auth.refreshAccessToken();
        await this.saveTokens();
        logger.info('Google access token refreshed successfully');
      }
    } catch (error) {
      logger.error('Error refreshing token:', error);
      throw error;
    }
  }

  /**
   * Get authenticated client for Blogger API
   * @returns {Object} Authenticated Blogger client
   */
  getBloggerClient() {
    return google.blogger({ version: 'v3', auth: this.auth });
  }

  /**
   * Get authenticated client for Sheets API
   * @returns {Object} Authenticated Sheets client
   */
  getSheetsClient() {
    return google.sheets({ version: 'v4', auth: this.auth });
  }

  /**
   * Get authenticated client for Drive API
   * @returns {Object} Authenticated Drive client
   */
  getDriveClient() {
    return google.drive({ version: 'v3', auth: this.auth });
  }

  /**
   * Validate credentials format
   * @param {Object} credentials - Credentials to validate
   * @returns {boolean} True if valid
   */
  validateCredentials(credentials) {
    const requiredFields = [
      'type',
      'project_id',
      'private_key_id',
      'private_key',
      'client_email',
      'client_id',
      'auth_uri',
      'token_uri'
    ];

    return requiredFields.every(field => credentials.hasOwnProperty(field));
  }

  /**
   * Check if credentials are valid
   * @returns {boolean} True if credentials are valid
   */
  isValid() {
    return this.auth && this.auth.credentials && !this.auth.isTokenExpiring();
  }

  /**
   * Get authentication status
   * @returns {Object} Authentication status
   */
  getAuthStatus() {
    return {
      isAuthenticated: this.isValid(),
      hasCredentials: !!this.credentials,
      tokenExpiry: this.auth?.credentials?.expiry_date,
      isExpiring: this.auth?.isTokenExpiring() || false
    };
  }

  /**
   * Revoke tokens and clear authentication
   */
  async revokeTokens() {
    try {
      if (this.auth && this.auth.credentials) {
        await this.auth.revokeCredentials();
        await fs.unlink(this.tokenPath).catch(() => {});
        logger.info('Google tokens revoked successfully');
      }
    } catch (error) {
      logger.error('Error revoking tokens:', error);
    }
  }

  /**
   * Handle authentication errors
   * @param {Error} error - Authentication error
   */
  handleAuthError(error) {
    if (error.code === 401) {
      logger.error('Authentication failed: Invalid credentials');
    } else if (error.code === 403) {
      logger.error('Authentication failed: Insufficient permissions');
    } else if (error.code === 400) {
      logger.error('Authentication failed: Invalid request');
    } else {
      logger.error('Authentication error:', error);
    }
  }

  /**
   * Get OAuth2 client for manual authentication
   * @returns {Object} OAuth2 client
   */
  getOAuth2Client() {
    return new google.auth.OAuth2(
      this.credentials.client_id,
      this.credentials.client_secret,
      this.credentials.redirect_uris?.[0] || 'urn:ietf:wg:oauth:2.0:oob'
    );
  }

  /**
   * Generate authentication URL for manual setup
   * @returns {string} Authentication URL
   */
  generateAuthUrl() {
    const oauth2Client = this.getOAuth2Client();
    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'https://www.googleapis.com/auth/blogger',
        'https://www.googleapis.com/auth/spreadsheets'
      ]
    });
  }

  /**
   * Exchange authorization code for tokens
   * @param {string} code - Authorization code
   * @returns {Object} Token data
   */
  async exchangeCodeForTokens(code) {
    try {
      const oauth2Client = this.getOAuth2Client();
      const { tokens } = await oauth2Client.getToken(code);
      
      this.auth.setCredentials(tokens);
      await this.saveTokens();
      
      logger.info('Authorization code exchanged for tokens successfully');
      return tokens;
    } catch (error) {
      logger.error('Error exchanging authorization code:', error);
      throw error;
    }
  }

  /**
   * Clean up authentication resources
   */
  cleanup() {
    this.auth = null;
    this.credentials = null;
    logger.info('Google authentication cleanup completed');
  }
}

export { GoogleAuth };
export default GoogleAuth;
