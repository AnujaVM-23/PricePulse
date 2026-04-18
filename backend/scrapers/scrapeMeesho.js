import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

puppeteer.use(StealthPlugin());

export async function scrapeMeesho(url) {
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
        let titleEl = document.querySelector('h1.sc-eDvSVe');
        if (!titleEl) titleEl = document.querySelector('h1');
        if (!titleEl) titleEl = document.querySelector('[class*="title"]');
        const product_name = titleEl ? titleEl.textContent.trim() : 'Unknown';

        let price = null;
        
        // Method 1: Look for h4 with ₹ symbol
        const h4Els = document.querySelectorAll('h4');
        for (let h4 of h4Els) {
          if (h4.textContent.includes('₹')) {
            const priceText = h4.textContent.replace(/[₹,]/g, '').trim();
            const parsed = parseInt(priceText, 10);
            if (!isNaN(parsed) && parsed > 0) {
              price = parsed;
              break;
            }
          }
        }

        // Method 2: Search all elements for ₹ symbol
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
        const images = document.querySelectorAll('img');
        for (let img of images) {
          const src = img.src || img.getAttribute('data-src');
          if (src && (src.includes('product') || src.includes('cdn'))) {
            image_url = src;
            break;
          }
        }

        const in_stock = true;

        return { product_name, price, image_url, in_stock };
      } catch (e) {
        console.error('Meesho scraping error:', e.message);
        return { product_name: 'Unknown', price: null, image_url: null, in_stock: false };
      }
    });

    await browser.close();
    return data;
  } catch (error) {
    if (browser) await browser.close();
    console.error('Meesho scraper error:', error.message);
    return { product_name: 'Unknown', price: null, image_url: null, in_stock: false };
  }
}
