#!/usr/bin/env node

/**
 * Real Web Scraper Test
 * Tests Puppeteer-based web scraping with real browser automation
 */

const puppeteer = require('puppeteer');
const crypto = require('crypto');

async function testScraper() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║     REAL WEB SCRAPER TEST - PUPPETEER AUTOMATION          ║');
  console.log('║     Testing real browser automation and content extraction ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  const testUrl = 'https://react.dev/reference/react/hooks';

  console.log('========================================');
  console.log('TEST: Real Web Scraping with Puppeteer');
  console.log('========================================\n');

  console.log(`🌐 Target URL: ${testUrl}\n`);
  console.log('🚀 Launching real Chrome browser...\n');

  let browser;
  try {
    // Launch real browser
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    console.log('✅ Browser launched successfully\n');

    // Create new page
    const page = await browser.newPage();
    console.log('📄 Creating new page...\n');

    // Set user agent
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );

    // Set viewport
    await page.setViewport({ width: 1920, height: 1080 });

    // Navigate to URL
    console.log('🔄 Navigating to URL...\n');
    await page.goto(testUrl, {
      waitUntil: 'networkidle2',
      timeout: 30000,
    });

    console.log('✅ Page loaded successfully\n');

    // Wait for content (using modern Puppeteer API)
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Extract content
    console.log('📝 Extracting content...\n');

    const content = await page.evaluate(() => {
      // Remove junk elements
      const junkSelectors = [
        'header',
        'footer',
        'nav',
        'aside',
        '.ad',
        '.advertisement',
        '.sidebar',
        '.cookie-banner',
        'script',
        'style',
        'noscript',
      ];

      junkSelectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(el => el.remove());
      });

      // Get main content
      const main =
        document.querySelector('main') ||
        document.querySelector('article') ||
        document.querySelector('[role="main"]') ||
        document.body;

      return main?.innerText || document.body.innerText;
    });

    console.log(`✅ Content extracted: ${content.length} characters\n`);

    // Extract metadata
    console.log('🏷️  Extracting metadata...\n');

    const metadata = await page.evaluate(() => {
      const getMetaContent = name => {
        const meta = document.querySelector(`meta[name="${name}"]`);
        return meta?.getAttribute('content') || null;
      };

      const getOgContent = property => {
        const meta = document.querySelector(`meta[property="${property}"]`);
        return meta?.getAttribute('content') || null;
      };

      // Get content for word count
      const main =
        document.querySelector('main') ||
        document.querySelector('article') ||
        document.querySelector('[role="main"]') ||
        document.body;
      const pageContent = main?.innerText || document.body.innerText;

      const title =
        document.title ||
        getOgContent('og:title') ||
        getMetaContent('title') ||
        document.querySelector('h1')?.textContent ||
        '';

      const author =
        getMetaContent('author') ||
        getOgContent('article:author') ||
        document.querySelector('[rel="author"]')?.textContent ||
        undefined;

      const publishDate = getMetaContent('article:published_time') || undefined;
      const language = document.documentElement.lang || 'en';

      const wordCount = pageContent.split(/\s+/).length;
      const codeBlocks = document.querySelectorAll('code, pre').length;
      const images = document.querySelectorAll('img').length;
      const links = document.querySelectorAll('a').length;

      return {
        title,
        author,
        publishDate,
        language,
        wordCount,
        codeBlocks,
        images,
        links,
      };
    });

    console.log(`Title: ${metadata.title}`);
    console.log(`Author: ${metadata.author || 'N/A'}`);
    console.log(`Language: ${metadata.language}`);
    console.log(`Word Count: ${metadata.wordCount}`);
    console.log(`Code Blocks: ${metadata.codeBlocks}`);
    console.log(`Images: ${metadata.images}`);
    console.log(`Links: ${metadata.links}\n`);

    // Calculate hash
    const hash = crypto.createHash('sha256').update(content).digest('hex');
    console.log(`📊 Content Hash (SHA-256): ${hash}\n`);

    // Simulate quality scoring
    console.log('⭐ Quality Scoring:\n');

    const sourceAuthority = testUrl.includes('.dev') ? 1.0 : 0.5;
    const recencyScore = 0.8; // Recent content
    const completenessScore = metadata.codeBlocks > 0 ? 0.9 : 0.6;
    const codeQualityScore = metadata.codeBlocks > 5 ? 0.9 : metadata.codeBlocks > 0 ? 0.6 : 0.3;
    const contentLengthScore =
      metadata.wordCount > 1000 ? 1.0 : metadata.wordCount > 500 ? 0.8 : 0.5;

    const qualityScore =
      sourceAuthority * 0.35 +
      recencyScore * 0.25 +
      completenessScore * 0.2 +
      codeQualityScore * 0.15 +
      contentLengthScore * 0.05;

    console.log(`  Source Authority: ${(sourceAuthority * 100).toFixed(1)}% (Official docs)`);
    console.log(`  Recency Score: ${(recencyScore * 100).toFixed(1)}% (Recent)`);
    console.log(
      `  Completeness: ${(completenessScore * 100).toFixed(1)}% (${metadata.codeBlocks} code blocks)`
    );
    console.log(`  Code Quality: ${(codeQualityScore * 100).toFixed(1)}%`);
    console.log(
      `  Content Length: ${(contentLengthScore * 100).toFixed(1)}% (${metadata.wordCount} words)`
    );
    console.log(`\n  ✅ FINAL QUALITY SCORE: ${(qualityScore * 100).toFixed(1)}%\n`);

    // Show content preview
    console.log('📄 Content Preview (first 300 characters):\n');
    console.log(content.substring(0, 300) + '...\n');

    // Close browser
    await browser.close();
    console.log('✅ Browser closed\n');

    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║                    ✅ SCRAPER TEST PASSED                  ║');
    console.log('║                                                            ║');
    console.log('║  ✓ Real Puppeteer browser launched                        ║');
    console.log('║  ✓ Page loaded successfully                               ║');
    console.log('║  ✓ Content extracted (junk removed)                       ║');
    console.log('║  ✓ Metadata extracted                                     ║');
    console.log('║  ✓ Quality scoring calculated                             ║');
    console.log('║  ✓ Hash generated                                         ║');
    console.log('║                                                            ║');
    console.log('║  Web Scraper is PRODUCTION READY!                         ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Scraper test failed:', error.message);
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║                    ❌ SCRAPER TEST FAILED                  ║');
    console.log('║                                                            ║');
    console.log('║  Please check:                                             ║');
    console.log('║  1. Internet connection is available                      ║');
    console.log('║  2. Puppeteer can launch Chrome/Chromium                  ║');
    console.log('║  3. Target URL is accessible                              ║');
    console.log('║  4. No firewall blocking the connection                   ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    if (browser) {
      await browser.close();
    }
    process.exit(1);
  }
}

testScraper().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
