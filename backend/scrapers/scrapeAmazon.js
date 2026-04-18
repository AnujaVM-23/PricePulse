import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

puppeteer.use(StealthPlugin());

export async function scrapeAmazon(url) {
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
        // Get product name
        let product_name = 'Unknown';
        const titleEl = document.querySelector('#productTitle');
        if (titleEl) {
          product_name = titleEl.textContent.trim();
        }

        // Get price - try multiple selectors and methods
        let price = null;
        let priceText = null;
        
        // Try primary selector
        let priceEl = document.querySelector('.a-price-whole');
        if (priceEl) {
          priceText = priceEl.textContent;
        }
        
        // Try alternative selectors if primary fails
        if (!priceText) {
          priceEl = document.querySelector('[data-a-color="price"]');
          if (priceEl) {
            priceText = priceEl.textContent;
          }
        }
        
        if (!priceText) {
          const priceElements = document.querySelectorAll('.a-price-range .a-price');
          if (priceElements.length > 0) {
            priceText = priceElements[0].querySelector('.a-price-whole')?.textContent;
          }
        }

        // Method 2: Search for ₹ symbol in page
        if (!priceText) {
          const allText = document.body.innerText;
          const match = allText.match(/₹\s*([0-9,]+)/);
          if (match) {
            priceText = match[1];
          }
        }

        // Method 3: Look in price containers
        if (!priceText) {
          const priceContainers = document.querySelectorAll('[class*="price"]');
          for (let container of priceContainers) {
            const text = container.textContent;
            if (text && text.includes('₹')) {
              const match = text.match(/₹\s*([0-9,]+)/);
              if (match) {
                priceText = match[1];
                break;
              }
            }
          }
        }

        if (priceText) {
          const cleanPrice = priceText.replace(/[₹,]/g, '').trim();
          price = parseInt(cleanPrice, 10);
          if (isNaN(price)) price = null;
        }

        // Get image - try multiple methods
        let image_url = null;
        
        // Try primary image element
        let imageEl = document.querySelector('#landingImage');
        if (imageEl) {
          image_url = imageEl.src || imageEl.getAttribute('data-old-hires') || imageEl.querySelector('img')?.src;
        }
        
        // Try image in gallery
        if (!image_url) {
          imageEl = document.querySelector('[data-a-dynamic-image]');
          if (imageEl) {
            try {
              const imageData = JSON.parse(imageEl.getAttribute('data-a-dynamic-image'));
              const imageUrls = Object.keys(imageData);
              if (imageUrls.length > 0) {
                image_url = imageUrls[0];
              }
            } catch (e) {}
          }
        }
        
        // Try image carousel
        if (!image_url) {
          const carouselImg = document.querySelector('.imageThumbnail img');
          if (carouselImg) {
            image_url = carouselImg.src;
          }
        }

        // Fallback: any image src containing media
        if (!image_url) {
          const allImages = document.querySelectorAll('img');
          for (let img of allImages) {
            const src = img.src || img.getAttribute('data-src');
            if (src && src.includes('media-amazon')) {
              image_url = src;
              break;
            }
          }
        }
        
        // Convert relative URLs to absolute
        if (image_url && image_url.startsWith('/')) {
          image_url = 'https://www.amazon.in' + image_url;
        }

        // Check stock
        let in_stock = false;
        const stockEl = document.querySelector('#availability');
        if (stockEl) {
          const stockText = stockEl.textContent.toLowerCase();
          in_stock = stockText.includes('in stock') || stockText.includes('available');
        }

        return { product_name, price, image_url, in_stock };
      } catch (e) {
        console.error('Scraping error:', e.message);
        return { product_name: 'Unknown', price: null, image_url: null, in_stock: false };
      }
    });

    await browser.close();
    return data;
  } catch (error) {
    if (browser) await browser.close();
    console.error('Amazon scraper error:', error.message);
    return { product_name: 'Unknown', price: null, image_url: null, in_stock: false };
  }
}
