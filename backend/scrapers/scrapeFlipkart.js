import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

puppeteer.use(StealthPlugin());

export async function scrapeFlipkart(url) {
  let browser = null;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    );

    // Wait for page to load and add extra delay for dynamic content
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await page.waitForTimeout(2000); // Wait for JS to load prices

    const data = await page.evaluate(() => {
      try {
        // Get product name - try multiple selectors
        let product_name = 'Unknown';
        let titleEl = document.querySelector('.B_NuCI');
        if (!titleEl) titleEl = document.querySelector('span.B_NuCI');
        if (!titleEl) titleEl = document.querySelector('[class*="productTitle"]');
        if (!titleEl) titleEl = document.querySelector('h1');
        if (titleEl) {
          product_name = titleEl.textContent.trim();
        }

        // Get price - try multiple approaches
        let price = null;
        
        // Method 1: Primary selector
        let priceEl = document.querySelector('._30jeq3');
        if (!priceEl) priceEl = document.querySelector('[class*="price"]');
        if (!priceEl) priceEl = document.querySelector('[class*="Price"]');
        
        if (priceEl) {
          const priceText = priceEl.textContent.replace(/[₹,]/g, '').trim();
          const parsed = parseInt(priceText, 10);
          if (!isNaN(parsed) && parsed > 0) {
            price = parsed;
          }
        }

        // Method 2: Look for text containing ₹ symbol
        if (!price) {
          const allElements = document.querySelectorAll('*');
          for (let el of allElements) {
            const text = el.textContent;
            if (text && text.includes('₹') && text.length < 20) {
              const match = text.match(/₹\s*([0-9,]+)/);
              if (match) {
                const parsed = parseInt(match[1].replace(/,/g, ''), 10);
                if (!isNaN(parsed) && parsed > 100 && parsed < 999999) {
                  price = parsed;
                  break;
                }
              }
            }
          }
        }

        // Method 3: Search in specific price containers
        if (!price) {
          const priceContainers = document.querySelectorAll('[class*="pricing"], [class*="cost"], [class*="amount"]');
          for (let container of priceContainers) {
            const text = container.textContent;
            const match = text.match(/([0-9,]+)/);
            if (match) {
              const parsed = parseInt(match[1].replace(/,/g, ''), 10);
              if (!isNaN(parsed) && parsed > 100 && parsed < 999999) {
                price = parsed;
                break;
              }
            }
          }
        }

        // Get image - try multiple selectors
        let image_url = null;
        let imageEl = document.querySelector('._396cs4');
        if (imageEl) {
          image_url = imageEl.src;
        }
        
        // Fallback: Try other image selectors
        if (!image_url) {
          imageEl = document.querySelector('[src*="cdn"]');
          if (imageEl) {
            image_url = imageEl.src;
          }
        }
        
        if (!image_url) {
          imageEl = document.querySelector('img[class*="image"]');
          if (imageEl) {
            image_url = imageEl.src;
          }
        }

        if (!image_url) {
          const allImages = document.querySelectorAll('img');
          for (let img of allImages) {
            const src = img.src || img.getAttribute('data-src');
            if (src && (src.includes('cdn') || src.includes('flipkart'))) {
              image_url = src;
              break;
            }
          }
        }

        const outOfStockEl = document.querySelector('._16FRp0');
        const in_stock = !outOfStockEl;

        return { product_name, price, image_url, in_stock };
      } catch (e) {
        console.error('Flipkart scraping error:', e.message);
        return { product_name: 'Unknown', price: null, image_url: null, in_stock: false };
      }
    });

    await browser.close();
    return data;
  } catch (error) {
    if (browser) await browser.close();
    console.error('Flipkart scraper error:', error.message);
    return { product_name: 'Unknown', price: null, image_url: null, in_stock: false };
  }
}
