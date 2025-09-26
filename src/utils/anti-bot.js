/**
 * Anti-Bot Measures Utility Module
 * 
 * Provides anti-detection techniques for web scraping
 * Implements human-like behavior simulation and stealth measures
 */

import { logger } from './logger.js';

// User agent pool for rotation
const userAgents = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0'
];

// Viewport sizes for realistic browsing
const viewports = [
  { width: 1920, height: 1080 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1536, height: 864 },
  { width: 1280, height: 720 }
];

/**
 * Get random user agent from pool
 * @returns {string} Random user agent
 */
export function getRandomUserAgent() {
  return userAgents[Math.floor(Math.random() * userAgents.length)];
}

/**
 * Get random viewport size
 * @returns {Object} Random viewport dimensions
 */
export function getRandomViewport() {
  return viewports[Math.floor(Math.random() * viewports.length)];
}

/**
 * Generate random delay between min and max milliseconds
 * @param {number} min - Minimum delay in milliseconds
 * @param {number} max - Maximum delay in milliseconds
 * @returns {number} Random delay
 */
export function getRandomDelay(min = 1000, max = 3000) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Apply stealth measures to Playwright page
 * @param {Object} page - Playwright page object
 */
export async function applyStealth(page) {
  try {
    logger.debug('Applying stealth measures...');

    // Override navigator properties
    await page.evaluateOnNewDocument(() => {
      // Remove webdriver property
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined
      });

      // Override plugins
      Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5]
      });

      // Override languages
      Object.defineProperty(navigator, 'languages', {
        get: () => ['id-ID', 'id', 'en-US', 'en']
      });

      // Override permissions
      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) => (
        parameters.name === 'notifications' ?
          Promise.resolve({ state: Notification.permission }) :
          originalQuery(parameters)
      );

      // Override chrome property
      window.chrome = {
        runtime: {}
      };

      // Override getParameter
      const originalGetParameter = WebGLRenderingContext.getParameter;
      WebGLRenderingContext.prototype.getParameter = function(parameter) {
        if (parameter === 37445) {
          return 'Intel Inc.';
        }
        if (parameter === 37446) {
          return 'Intel Iris OpenGL Engine';
        }
        return originalGetParameter(parameter);
      };
    });

    // Set extra headers
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
      'Upgrade-Insecure-Requests': '1',
      'Sec-Fetch-Site': 'none',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-User': '?1',
      'Sec-Fetch-Dest': 'document'
    });

    logger.debug('Stealth measures applied successfully');
  } catch (error) {
    logger.error('Error applying stealth measures:', error);
  }
}

/**
 * Simulate human-like mouse movements
 * @param {Object} page - Playwright page object
 * @param {Object} target - Target element or coordinates
 */
export async function simulateMouseMovement(page, target) {
  try {
    const viewport = await page.viewportSize();
    const startX = Math.floor(Math.random() * viewport.width);
    const startY = Math.floor(Math.random() * viewport.height);
    
    const endX = target.x || Math.floor(Math.random() * viewport.width);
    const endY = target.y || Math.floor(Math.random() * viewport.height);

    // Create curved path
    const steps = Math.floor(Math.random() * 10) + 5;
    const path = [];
    
    for (let i = 0; i <= steps; i++) {
      const progress = i / steps;
      const x = startX + (endX - startX) * progress;
      const y = startY + (endY - startY) * progress;
      
      // Add some randomness to the path
      const randomX = x + (Math.random() - 0.5) * 20;
      const randomY = y + (Math.random() - 0.5) * 20;
      
      path.push({ x: randomX, y: randomY });
    }

    // Move mouse along the path
    for (const point of path) {
      await page.mouse.move(point.x, point.y);
      await page.waitForTimeout(getRandomDelay(10, 50));
    }

    logger.debug('Mouse movement simulated');
  } catch (error) {
    logger.error('Error simulating mouse movement:', error);
  }
}

/**
 * Simulate human-like scrolling behavior
 * @param {Object} page - Playwright page object
 * @param {number} targetY - Target scroll position
 */
export async function simulateScrolling(page, targetY) {
  try {
    const currentY = await page.evaluate(() => window.scrollY);
    const distance = targetY - currentY;
    const steps = Math.floor(Math.abs(distance) / 100) + 1;
    
    for (let i = 0; i <= steps; i++) {
      const progress = i / steps;
      const scrollY = currentY + (distance * progress);
      
      await page.evaluate((y) => {
        window.scrollTo(0, y);
      }, scrollY);
      
      await page.waitForTimeout(getRandomDelay(50, 200));
    }

    logger.debug('Scrolling simulated');
  } catch (error) {
    logger.error('Error simulating scrolling:', error);
  }
}

/**
 * Simulate human-like typing behavior
 * @param {Object} page - Playwright page object
 * @param {string} selector - Element selector
 * @param {string} text - Text to type
 */
export async function simulateTyping(page, selector, text) {
  try {
    const element = await page.$(selector);
    if (!element) {
      throw new Error(`Element not found: ${selector}`);
    }

    await element.click();
    await page.waitForTimeout(getRandomDelay(100, 300));

    // Type character by character with random delays
    for (const char of text) {
      await page.keyboard.type(char);
      await page.waitForTimeout(getRandomDelay(50, 150));
    }

    logger.debug('Typing simulated');
  } catch (error) {
    logger.error('Error simulating typing:', error);
  }
}

/**
 * Simulate human-like page interaction
 * @param {Object} page - Playwright page object
 */
export async function simulatePageInteraction(page) {
  try {
    // Random mouse movements
    const viewport = await page.viewportSize();
    for (let i = 0; i < Math.floor(Math.random() * 3) + 1; i++) {
      const x = Math.floor(Math.random() * viewport.width);
      const y = Math.floor(Math.random() * viewport.height);
      await page.mouse.move(x, y);
      await page.waitForTimeout(getRandomDelay(100, 500));
    }

    // Random scrolling
    const scrollDistance = Math.floor(Math.random() * 500) + 100;
    await simulateScrolling(page, scrollDistance);

    // Random wait time
    await page.waitForTimeout(getRandomDelay(1000, 3000));

    logger.debug('Page interaction simulated');
  } catch (error) {
    logger.error('Error simulating page interaction:', error);
  }
}

/**
 * Handle CAPTCHA detection and solving
 * @param {Object} page - Playwright page object
 * @returns {boolean} True if CAPTCHA was handled successfully
 */
export async function handleCaptcha(page) {
  try {
    // Check for common CAPTCHA selectors
    const captchaSelectors = [
      '[data-testid="captcha"]',
      '.captcha',
      '#captcha',
      '[class*="captcha"]',
      '[id*="captcha"]'
    ];

    for (const selector of captchaSelectors) {
      const captchaElement = await page.$(selector);
      if (captchaElement) {
        logger.warn('CAPTCHA detected, attempting to solve...');
        
        // Implement CAPTCHA solving logic here
        // This would integrate with 2captcha or similar service
        
        // For now, just wait and retry
        await page.waitForTimeout(getRandomDelay(5000, 10000));
        return false;
      }
    }

    return true;
  } catch (error) {
    logger.error('Error handling CAPTCHA:', error);
    return false;
  }
}

/**
 * Detect if page is blocked or shows anti-bot measures
 * @param {Object} page - Playwright page object
 * @returns {boolean} True if page is accessible
 */
export async function detectBlocking(page) {
  try {
    const url = page.url();
    const title = await page.title();
    const content = await page.content();

    // Check for common blocking indicators
    const blockingIndicators = [
      'Access Denied',
      'Blocked',
      'Forbidden',
      'Rate Limited',
      'Too Many Requests',
      'Please verify you are human',
      'Security Check',
      'Bot Detection'
    ];

    for (const indicator of blockingIndicators) {
      if (title.includes(indicator) || content.includes(indicator)) {
        logger.warn(`Blocking detected: ${indicator}`);
        return false;
      }
    }

    // Check for CAPTCHA
    const hasCaptcha = await handleCaptcha(page);
    if (!hasCaptcha) {
      return false;
    }

    return true;
  } catch (error) {
    logger.error('Error detecting blocking:', error);
    return false;
  }
}

/**
 * Implement rate limiting to avoid detection
 * @param {number} baseDelay - Base delay in milliseconds
 * @param {number} jitter - Random jitter to add
 */
export async function rateLimit(baseDelay = 2000, jitter = 1000) {
  const delay = baseDelay + Math.floor(Math.random() * jitter);
  logger.debug(`Rate limiting: waiting ${delay}ms`);
  await new Promise(resolve => setTimeout(resolve, delay));
}

/**
 * Rotate user agent and viewport
 * @param {Object} page - Playwright page object
 */
export async function rotateIdentity(page) {
  try {
    const userAgent = getRandomUserAgent();
    const viewport = getRandomViewport();

    await page.setUserAgent(userAgent);
    await page.setViewportSize(viewport);

    logger.debug('Identity rotated', { userAgent, viewport });
  } catch (error) {
    logger.error('Error rotating identity:', error);
  }
}

/**
 * Simulate realistic browsing session
 * @param {Object} page - Playwright page object
 * @param {string} url - URL to visit
 */
export async function simulateBrowsingSession(page, url) {
  try {
    logger.debug(`Simulating browsing session for: ${url}`);

    // Random delay before navigation
    await page.waitForTimeout(getRandomDelay(1000, 3000));

    // Navigate to URL
    await page.goto(url, { waitUntil: 'networkidle' });

    // Simulate page interaction
    await simulatePageInteraction(page);

    // Check for blocking
    const isAccessible = await detectBlocking(page);
    if (!isAccessible) {
      throw new Error('Page is blocked or inaccessible');
    }

    logger.debug('Browsing session simulated successfully');
  } catch (error) {
    logger.error('Error simulating browsing session:', error);
    throw error;
  }
}

/**
 * Get random proxy configuration
 * @returns {Object|null} Proxy configuration or null
 */
export function getRandomProxy() {
  // This would integrate with proxy service
  // For now, return null (no proxy)
  return null;
}

/**
 * Apply anti-detection measures to browser context
 * @param {Object} context - Playwright browser context
 */
export async function applyAntiDetection(context) {
  try {
    // Set realistic timezone
    await context.addInitScript(() => {
      Object.defineProperty(Intl.DateTimeFormat.prototype, 'resolvedOptions', {
        value: () => ({
          timeZone: 'Asia/Jakarta',
          locale: 'id-ID'
        })
      });
    });

    // Override Date object
    await context.addInitScript(() => {
      const originalDate = Date;
      Date = class extends originalDate {
        constructor(...args) {
          if (args.length === 0) {
            super();
          } else {
            super(...args);
          }
        }
      };
    });

    logger.debug('Anti-detection measures applied to context');
  } catch (error) {
    logger.error('Error applying anti-detection measures:', error);
  }
}

export default {
  getRandomUserAgent,
  getRandomViewport,
  getRandomDelay,
  applyStealth,
  simulateMouseMovement,
  simulateScrolling,
  simulateTyping,
  simulatePageInteraction,
  handleCaptcha,
  detectBlocking,
  rateLimit,
  rotateIdentity,
  simulateBrowsingSession,
  getRandomProxy,
  applyAntiDetection
};
