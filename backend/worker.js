import mongoose from 'mongoose';
import cron from 'node-cron';
import dotenv from 'dotenv';
import TrackedProduct from './models/TrackedProduct.js';
import PriceHistory from './models/PriceHistory.js';
import AlertLog from './models/AlertLog.js';
import User from './models/User.js';
import { detectPlatform } from './scrapers/detectPlatform.js';
import { scrapeAmazon } from './scrapers/scrapeAmazon.js';
import { scrapeFlipkart } from './scrapers/scrapeFlipkart.js';
import { scrapeMeesho } from './scrapers/scrapeMeesho.js';
import { scrapeMyntra } from './scrapers/scrapeMyntra.js';
import { sendAlertEmail } from './email.js';

dotenv.config();

async function runScraper(platform, url) {
  if (platform === 'amazon') return scrapeAmazon(url);
  if (platform === 'flipkart') return scrapeFlipkart(url);
  if (platform === 'meesho') return scrapeMeesho(url);
  if (platform === 'myntra') return scrapeMyntra(url);
  throw new Error('Unsupported platform');
}

export async function startWorker() {
  if (!mongoose.connection.readyState) {
    await mongoose.connect(process.env.MONGODB_URI);
  }

  console.log('Price scraper worker started');

  async function executeScrape() {
    try {
      const products = await TrackedProduct.find({ is_active: true });

      console.log(`Starting scrape for ${products.length} products at ${new Date().toISOString()}`);

      for (const product of products) {
        try {
          await new Promise((resolve) => setTimeout(resolve, 2000));

          const scrapedData = await runScraper(product.platform, product.url);

          if (scrapedData.price) {
            const priceHistory = new PriceHistory({
              product_id: product._id,
              price: scrapedData.price,
              in_stock: scrapedData.in_stock,
            });

            await priceHistory.save();

            product.current_price = scrapedData.price;
            product.last_scraped = new Date();

            if (!product.lowest_ever || scrapedData.price < product.lowest_ever) {
              product.lowest_ever = scrapedData.price;
            }

            if (!product.highest_ever || scrapedData.price > product.highest_ever) {
              product.highest_ever = scrapedData.price;
            }

            await product.save();

            if (
              product.target_price &&
              scrapedData.price <= product.target_price &&
              scrapedData.in_stock
            ) {
              const twentyFourHoursAgo = new Date();
              twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

              const recentAlert = await AlertLog.findOne({
                product_id: product._id,
                sent_at: { $gte: twentyFourHoursAgo },
              });

              if (!recentAlert) {
                const user = await User.findById(product.user_id);

                if (user && user.notify_email) {
                  await sendAlertEmail({
                    user,
                    product,
                    currentPrice: scrapedData.price,
                  });
                }

                const alertLog = new AlertLog({
                  product_id: product._id,
                  user_id: product.user_id,
                  triggered_price: scrapedData.price,
                  target_price: product.target_price,
                  channel: 'email',
                });

                await alertLog.save();
              }
            }

            console.log(`✓ Scraped ${product.product_name}: ₹${scrapedData.price}`);
          }
        } catch (error) {
          console.error(`Error scraping ${product.product_name}:`, error.message);
        }
      }

      console.log(`Scrape completed at ${new Date().toISOString()}`);
    } catch (error) {
      console.error('Worker error:', error.message);
    }
  }

  await executeScrape();

  cron.schedule('0 */6 * * *', async () => {
    console.log('Running scheduled scrape...');
    await executeScrape();
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startWorker().catch(console.error);
}

export default startWorker;
