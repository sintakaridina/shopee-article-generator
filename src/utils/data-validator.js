/**
 * Data Validation Utility Module
 * 
 * Provides validation and cleaning functions for scraped product data
 * Ensures data quality and consistency across the application
 */

import Joi from 'joi';

// Product data schema
const productSchema = Joi.object({
  title: Joi.string().min(1).max(500).required(),
  price: Joi.string().pattern(/^Rp\s?[\d.,]+$/).required(),
  originalPrice: Joi.string().pattern(/^Rp\s?[\d.,]+$/).optional(),
  rating: Joi.number().min(0).max(5).optional(),
  reviewCount: Joi.number().integer().min(0).optional(),
  soldCount: Joi.string().optional(),
  description: Joi.string().max(2000).optional(),
  specifications: Joi.string().max(1000).optional(),
  images: Joi.array().items(Joi.string().uri()).min(1).required(),
  productUrl: Joi.string().uri().required(),
  brand: Joi.string().max(100).optional(),
  category: Joi.string().max(100).optional(),
  tags: Joi.array().items(Joi.string().max(50)).optional(),
  scrapedAt: Joi.date().iso().required()
});

// Article data schema
const articleSchema = Joi.object({
  title: Joi.string().min(10).max(200).required(),
  content: Joi.string().min(500).max(2000).required(),
  excerpt: Joi.string().max(300).required(),
  seoTitle: Joi.string().max(60).required(),
  metaDescription: Joi.string().max(160).required(),
  keywords: Joi.array().items(Joi.string().max(50)).min(3).required(),
  category: Joi.string().max(100).required(),
  tags: Joi.array().items(Joi.string().max(50)).required(),
  wordCount: Joi.number().integer().min(500).max(2000).required(),
  qualityScore: Joi.number().min(0).max(100).required(),
  generatedAt: Joi.date().iso().required(),
  status: Joi.string().valid('draft', 'published', 'error').required()
});

/**
 * Validate product data against schema
 * @param {Object} productData - Product data to validate
 * @returns {Object|null} Validated product data or null if invalid
 */
export function validateProductData(productData) {
  try {
    const { error, value } = productSchema.validate(productData, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      console.warn('Product validation failed:', error.details);
      return null;
    }

    return value;
  } catch (error) {
    console.error('Error validating product data:', error);
    return null;
  }
}

/**
 * Validate article data against schema
 * @param {Object} articleData - Article data to validate
 * @returns {Object|null} Validated article data or null if invalid
 */
export function validateArticleData(articleData) {
  try {
    const { error, value } = articleSchema.validate(articleData, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      console.warn('Article validation failed:', error.details);
      return null;
    }

    return value;
  } catch (error) {
    console.error('Error validating article data:', error);
    return null;
  }
}

/**
 * Clean and normalize product data
 * @param {Object} productData - Raw product data
 * @returns {Object} Cleaned product data
 */
export function cleanProductData(productData) {
  const cleaned = { ...productData };

  // Clean title
  if (cleaned.title) {
    cleaned.title = cleaned.title.trim().replace(/\s+/g, ' ');
  }

  // Clean price - extract numeric value
  if (cleaned.price) {
    const priceMatch = cleaned.price.match(/[\d.,]+/);
    if (priceMatch) {
      cleaned.price = `Rp ${priceMatch[0]}`;
    }
  }

  // Clean rating - extract numeric value
  if (cleaned.rating) {
    const ratingMatch = cleaned.rating.match(/[\d.]+/);
    if (ratingMatch) {
      cleaned.rating = parseFloat(ratingMatch[0]);
    }
  }

  // Clean sold count - extract numeric value
  if (cleaned.soldCount) {
    const soldMatch = cleaned.soldCount.match(/[\d.]+/);
    if (soldMatch) {
      cleaned.soldCount = soldMatch[0];
    }
  }

  // Clean description
  if (cleaned.description) {
    cleaned.description = cleaned.description.trim().replace(/\s+/g, ' ');
  }

  // Clean images - ensure valid URLs
  if (cleaned.images && Array.isArray(cleaned.images)) {
    cleaned.images = cleaned.images.filter(img => 
      img && typeof img === 'string' && img.startsWith('http')
    );
  }

  // Clean tags
  if (cleaned.tags && Array.isArray(cleaned.tags)) {
    cleaned.tags = cleaned.tags
      .filter(tag => tag && typeof tag === 'string')
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0);
  }

  return cleaned;
}

/**
 * Clean and normalize article data
 * @param {Object} articleData - Raw article data
 * @returns {Object} Cleaned article data
 */
export function cleanArticleData(articleData) {
  const cleaned = { ...articleData };

  // Clean title
  if (cleaned.title) {
    cleaned.title = cleaned.title.trim().replace(/\s+/g, ' ');
  }

  // Clean content
  if (cleaned.content) {
    cleaned.content = cleaned.content.trim().replace(/\s+/g, ' ');
  }

  // Clean excerpt
  if (cleaned.excerpt) {
    cleaned.excerpt = cleaned.excerpt.trim().replace(/\s+/g, ' ');
  }

  // Clean SEO title
  if (cleaned.seoTitle) {
    cleaned.seoTitle = cleaned.seoTitle.trim().replace(/\s+/g, ' ');
  }

  // Clean meta description
  if (cleaned.metaDescription) {
    cleaned.metaDescription = cleaned.metaDescription.trim().replace(/\s+/g, ' ');
  }

  // Clean keywords
  if (cleaned.keywords && Array.isArray(cleaned.keywords)) {
    cleaned.keywords = cleaned.keywords
      .filter(keyword => keyword && typeof keyword === 'string')
      .map(keyword => keyword.trim().toLowerCase())
      .filter(keyword => keyword.length > 0);
  }

  // Clean tags
  if (cleaned.tags && Array.isArray(cleaned.tags)) {
    cleaned.tags = cleaned.tags
      .filter(tag => tag && typeof tag === 'string')
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0);
  }

  return cleaned;
}

/**
 * Calculate content quality score
 * @param {Object} articleData - Article data to score
 * @returns {number} Quality score (0-100)
 */
export function calculateQualityScore(articleData) {
  let score = 0;
  const maxScore = 100;

  // Word count score (30 points)
  const wordCount = articleData.wordCount || 0;
  if (wordCount >= 500 && wordCount <= 800) {
    score += 30;
  } else if (wordCount >= 400 && wordCount <= 1000) {
    score += 20;
  } else if (wordCount >= 300 && wordCount <= 1200) {
    score += 10;
  }

  // Title quality score (20 points)
  const title = articleData.title || '';
  if (title.length >= 10 && title.length <= 60) {
    score += 20;
  } else if (title.length >= 5 && title.length <= 80) {
    score += 10;
  }

  // Content structure score (25 points)
  const content = articleData.content || '';
  const hasIntroduction = content.toLowerCase().includes('pengantar') || 
                         content.toLowerCase().includes('pendahuluan');
  const hasConclusion = content.toLowerCase().includes('kesimpulan') || 
                       content.toLowerCase().includes('penutup');
  const hasProsCons = content.toLowerCase().includes('kelebihan') || 
                     content.toLowerCase().includes('kekurangan');

  if (hasIntroduction) score += 8;
  if (hasConclusion) score += 8;
  if (hasProsCons) score += 9;

  // SEO score (25 points)
  const seoTitle = articleData.seoTitle || '';
  const metaDescription = articleData.metaDescription || '';
  const keywords = articleData.keywords || [];

  if (seoTitle.length >= 10 && seoTitle.length <= 60) score += 8;
  if (metaDescription.length >= 50 && metaDescription.length <= 160) score += 8;
  if (keywords.length >= 3) score += 9;

  return Math.min(score, maxScore);
}

/**
 * Validate URL format
 * @param {string} url - URL to validate
 * @returns {boolean} True if valid URL
 */
export function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid email
 */
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Sanitize HTML content
 * @param {string} html - HTML content to sanitize
 * @returns {string} Sanitized HTML
 */
export function sanitizeHtml(html) {
  if (!html || typeof html !== 'string') return '';
  
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/on\w+="[^"]*"/gi, '')
    .replace(/javascript:/gi, '');
}

/**
 * Extract keywords from text
 * @param {string} text - Text to extract keywords from
 * @param {number} maxKeywords - Maximum number of keywords to return
 * @returns {Array} Array of keywords
 */
export function extractKeywords(text, maxKeywords = 10) {
  if (!text || typeof text !== 'string') return [];

  // Common Indonesian stop words
  const stopWords = [
    'yang', 'dan', 'di', 'ke', 'dari', 'dengan', 'untuk', 'pada', 'adalah',
    'atau', 'akan', 'telah', 'sudah', 'belum', 'tidak', 'bukan', 'jika',
    'karena', 'sehingga', 'namun', 'tetapi', 'juga', 'saja', 'hanya',
    'dapat', 'bisa', 'mampu', 'perlu', 'harus', 'akan', 'akan', 'akan'
  ];

  // Extract words
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.includes(word));

  // Count word frequency
  const wordCount = {};
  words.forEach(word => {
    wordCount[word] = (wordCount[word] || 0) + 1;
  });

  // Sort by frequency and return top keywords
  return Object.entries(wordCount)
    .sort(([,a], [,b]) => b - a)
    .slice(0, maxKeywords)
    .map(([word]) => word);
}

/**
 * Validate Indonesian text quality
 * @param {string} text - Text to validate
 * @returns {Object} Validation result with score and suggestions
 */
export function validateIndonesianText(text) {
  if (!text || typeof text !== 'string') {
    return { score: 0, suggestions: ['Text is empty or invalid'] };
  }

  const suggestions = [];
  let score = 100;

  // Check for common Indonesian words
  const indonesianWords = ['yang', 'dan', 'di', 'ke', 'dari', 'dengan', 'untuk'];
  const hasIndonesianWords = indonesianWords.some(word => 
    text.toLowerCase().includes(word)
  );

  if (!hasIndonesianWords) {
    score -= 20;
    suggestions.push('Text may not be in Indonesian');
  }

  // Check for proper sentence structure
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const avgSentenceLength = sentences.reduce((sum, sentence) => 
    sum + sentence.trim().split(/\s+/).length, 0
  ) / sentences.length;

  if (avgSentenceLength < 5) {
    score -= 15;
    suggestions.push('Sentences may be too short');
  }

  if (avgSentenceLength > 30) {
    score -= 10;
    suggestions.push('Sentences may be too long');
  }

  // Check for repetitive words
  const words = text.toLowerCase().split(/\s+/);
  const wordCount = {};
  words.forEach(word => {
    wordCount[word] = (wordCount[word] || 0) + 1;
  });

  const maxRepetition = Math.max(...Object.values(wordCount));
  if (maxRepetition > words.length * 0.1) {
    score -= 15;
    suggestions.push('Text may have too much repetition');
  }

  return {
    score: Math.max(score, 0),
    suggestions: suggestions.length > 0 ? suggestions : ['Text quality is good']
  };
}

export default {
  validateProductData,
  validateArticleData,
  cleanProductData,
  cleanArticleData,
  calculateQualityScore,
  isValidUrl,
  isValidEmail,
  sanitizeHtml,
  extractKeywords,
  validateIndonesianText
};
