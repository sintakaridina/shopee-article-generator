/**
 * Logging Utility Module
 * 
 * Provides structured logging with different levels and output formats
 * Uses Winston for comprehensive logging capabilities
 */

import winston from 'winston';
import path from 'path';
import fs from 'fs';

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom log format
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'HH:mm:ss'
  }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let log = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length > 0) {
      log += ` ${JSON.stringify(meta, null, 2)}`;
    }
    return log;
  })
);

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: {
    service: 'shopee-article-generator',
    version: '1.0.0'
  },
  transports: [
    // Console transport
    new winston.transports.Console({
      format: consoleFormat,
      level: process.env.NODE_ENV === 'development' ? 'debug' : 'info'
    }),
    
    // Error log file
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    
    // Combined log file
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5
    })
  ],
  
  // Handle exceptions and rejections
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'exceptions.log')
    })
  ],
  
  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'rejections.log')
    })
  ]
});

// Add custom methods for different log types
logger.scraping = (message, meta = {}) => {
  logger.info(message, { ...meta, component: 'scraper' });
};

logger.generation = (message, meta = {}) => {
  logger.info(message, { ...meta, component: 'generator' });
};

logger.publishing = (message, meta = {}) => {
  logger.info(message, { ...meta, component: 'publisher' });
};

logger.performance = (message, meta = {}) => {
  logger.info(message, { ...meta, component: 'performance' });
};

logger.security = (message, meta = {}) => {
  logger.warn(message, { ...meta, component: 'security' });
};

logger.api = (message, meta = {}) => {
  logger.info(message, { ...meta, component: 'api' });
};

// Performance tracking
logger.startTimer = (label) => {
  const start = Date.now();
  return {
    end: () => {
      const duration = Date.now() - start;
      logger.performance(`Timer ${label} completed`, { duration: `${duration}ms` });
      return duration;
    }
  };
};

// Error tracking with context
logger.trackError = (error, context = {}) => {
  logger.error('Error tracked', {
    error: error.message,
    stack: error.stack,
    context,
    timestamp: new Date().toISOString()
  });
};

// Success tracking
logger.trackSuccess = (operation, details = {}) => {
  logger.info('Operation successful', {
    operation,
    details,
    timestamp: new Date().toISOString()
  });
};

// Metrics logging
logger.metrics = (metrics) => {
  logger.info('Performance metrics', {
    component: 'metrics',
    metrics,
    timestamp: new Date().toISOString()
  });
};

// API request/response logging
logger.apiRequest = (method, url, headers = {}) => {
  logger.api('API Request', {
    method,
    url,
    headers: Object.keys(headers).reduce((acc, key) => {
      // Mask sensitive headers
      if (key.toLowerCase().includes('authorization') || key.toLowerCase().includes('key')) {
        acc[key] = '***';
      } else {
        acc[key] = headers[key];
      }
      return acc;
    }, {})
  });
};

logger.apiResponse = (statusCode, responseTime, data = {}) => {
  logger.api('API Response', {
    statusCode,
    responseTime: `${responseTime}ms`,
    dataSize: JSON.stringify(data).length
  });
};

// Scraping specific logging
logger.scrapingStart = (category, maxProducts) => {
  logger.scraping('Scraping started', { category, maxProducts });
};

logger.scrapingProgress = (current, total, category) => {
  const percentage = Math.round((current / total) * 100);
  logger.scraping('Scraping progress', { 
    current, 
    total, 
    percentage: `${percentage}%`,
    category 
  });
};

logger.scrapingComplete = (totalProducts, errors, duration) => {
  logger.scraping('Scraping completed', {
    totalProducts,
    errors,
    duration: `${duration}ms`,
    successRate: `${Math.round(((totalProducts - errors) / totalProducts) * 100)}%`
  });
};

// Content generation logging
logger.generationStart = (productTitle) => {
  logger.generation('Article generation started', { productTitle });
};

logger.generationComplete = (productTitle, wordCount, qualityScore) => {
  logger.generation('Article generation completed', {
    productTitle,
    wordCount,
    qualityScore
  });
};

// Publishing logging
logger.publishingStart = (articleTitle) => {
  logger.publishing('Publishing started', { articleTitle });
};

logger.publishingComplete = (articleTitle, blogUrl) => {
  logger.publishing('Publishing completed', { articleTitle, blogUrl });
};

// System health logging
logger.healthCheck = (component, status, details = {}) => {
  const level = status === 'healthy' ? 'info' : 'warn';
  logger[level](`Health check: ${component}`, { status, details });
};

// Memory usage logging
logger.memoryUsage = () => {
  const usage = process.memoryUsage();
  logger.performance('Memory usage', {
    rss: `${Math.round(usage.rss / 1024 / 1024)}MB`,
    heapTotal: `${Math.round(usage.heapTotal / 1024 / 1024)}MB`,
    heapUsed: `${Math.round(usage.heapUsed / 1024 / 1024)}MB`,
    external: `${Math.round(usage.external / 1024 / 1024)}MB`
  });
};

// Cleanup old log files
logger.cleanup = async () => {
  try {
    const files = fs.readdirSync(logsDir);
    const now = Date.now();
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days

    for (const file of files) {
      const filePath = path.join(logsDir, file);
      const stats = fs.statSync(filePath);
      
      if (now - stats.mtime.getTime() > maxAge) {
        fs.unlinkSync(filePath);
        logger.info(`Cleaned up old log file: ${file}`);
      }
    }
  } catch (error) {
    logger.error('Error during log cleanup:', error);
  }
};

export { logger };
export default logger;
