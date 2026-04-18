import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

puppeteer.use(StealthPlugin());

export async function scrapeMyntra(url) {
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

    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

    const data = await page.evaluate(() => {
      try {
        const titleEl = document.querySelector('.pdp-title');
        const product_name = titleEl ? titleEl.textContent.trim() : 'Unknown';

        let price = null;
        
        // Method 1: Primary price selector
        let priceEl = document.querySelector('.pdp-price strong');
        if (!priceEl) priceEl = document.querySelector('[class*="price"]');
        
        if (priceEl) {
          const priceText = priceEl.textContent.replace(/[₹,]/g, '').trim();
          const parsed = parseInt(priceText, 10);
          if (!isNaN(parsed) && parsed > 0) {
            price = parsed;
          }
        }

        // Method 2: Search for ₹ symbol in page
        if (!price) {
          const allElements = document.querySelectorAll('*');
          for (let el of allElements) {
            const text = el.textContent;
            if (text && text.includes('₹') && text.length < 50) {
              const match = text.match(/₹\s*([0-9,]+)/);
              if (match) {
                const parsed = parseInt(match[1].replace(/,/g, ''), 10);
                if (!isNaN(parsed) && parsed > 100) {
                  price = parsed;
                  break;
                }
              }
            }
          }
        }

        let image_url = null;
        
        // Try primary image selector
        let imageEl = document.querySelector('.image-grid-imageContainer img');
        if (imageEl) {
          image_url = imageEl.src || imageEl.getAttribute('data-src');
        }

        // Fallback: Find any product image
        if (!image_url) {
          const images = document.querySelectorAll('img');
          for (let img of images) {
            const src = img.src || img.getAttribute('data-src');
            if (src && src.includes('cdn')) {
              image_url = src;
              break;
            }
          }
        }

        const in_stock = true;

        return { product_name, price, image_url, in_stock };
      } catch (e) {
        console.error('Myntra scraping error:', e.message);
        return { product_name: 'Unknown', price: null, image_url: null, in_stock: false };
      }
    });

    await browser.close();
    return data;
  } catch (error) {
    if (browser) await browser.close();
    console.error('Myntra scraper error:', error.message);
    return { product_name: 'Unknown', price: null, image_url: null, in_stock: false };
  }
}
