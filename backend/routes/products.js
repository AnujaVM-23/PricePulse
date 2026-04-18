import express from 'express';
import { auth } from '../middleware/auth.js';
import { detectPlatform } from '../scrapers/detectPlatform.js';
import { scrapeAmazon } from '../scrapers/scrapeAmazon.js';
import { scrapeFlipkart } from '../scrapers/scrapeFlipkart.js';
import { scrapeMeesho } from '../scrapers/scrapeMeesho.js';
import { scrapeMyntra } from '../scrapers/scrapeMyntra.js';
import TrackedProduct from '../models/TrackedProduct.js';
import PriceHistory from '../models/PriceHistory.js';

const router = express.Router();

async function runScraper(platform, url) {
  if (platform === 'amazon') return scrapeAmazon(url);
  if (platform === 'flipkart') return scrapeFlipkart(url);
  if (platform === 'meesho') return scrapeMeesho(url);
  if (platform === 'myntra') return scrapeMyntra(url);
  throw new Error('Unsupported platform');
}

router.post('/', auth, async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ message: 'URL is required' });
    }

    let platform;
    try {
      platform = detectPlatform(url);
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }

    const scrapedData = await runScraper(platform, url);

    if (!scrapedData.price) {
      return res.status(400).json({ message: 'Could not extract price from product page' });
    }

    const product = new TrackedProduct({
      user_id: req.user._id,
      url,
      platform,
      product_name: scrapedData.product_name,
      image_url: scrapedData.image_url,
      current_price: scrapedData.price,
      lowest_ever: scrapedData.price,
      highest_ever: scrapedData.price,
    });

    await product.save();

    const priceHistory = new PriceHistory({
      product_id: product._id,
      price: scrapedData.price,
      in_stock: scrapedData.in_stock,
    });

    await priceHistory.save();

    product.last_scraped = new Date();
    await product.save();

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: 'Failed to add product', error: error.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const products = await TrackedProduct.find({ user_id: req.user._id, is_active: true })
      .sort({ created_at: -1 });

    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch products', error: error.message });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const product = await TrackedProduct.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.user_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch product', error: error.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const product = await TrackedProduct.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.user_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    product.is_active = false;
    await product.save();

    res.json({ message: 'Stopped tracking product' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete product', error: error.message });
  }
});

router.get('/:id/history', auth, async (req, res) => {
  try {
    const product = await TrackedProduct.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.user_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const days = parseInt(req.query.days, 10) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const history = await PriceHistory.find({
      product_id: req.params.id,
      scraped_at: { $gte: startDate },
    }).sort({ scraped_at: 1 });

    res.json(history);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch history', error: error.message });
  }
});

router.get('/:id/stats', auth, async (req, res) => {
  try {
    const product = await TrackedProduct.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.user_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const history = await PriceHistory.find({
      product_id: req.params.id,
      scraped_at: { $gte: thirtyDaysAgo },
    }).sort({ scraped_at: 1 });

    if (history.length === 0) {
      return res.json({
        lowest: product.current_price,
        highest: product.current_price,
        average: product.current_price,
        volatility: 0,
        currentIsLowest: true,
      });
    }

    const prices = history.map((h) => h.price);
    const lowest = Math.min(...prices);
    const highest = Math.max(...prices);
    const average = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);

    const mean = average;
    const squaredDiffs = prices.map((price) => Math.pow(price - mean, 2));
    const avgSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / squaredDiffs.length;
    const volatility = Math.round(Math.sqrt(avgSquaredDiff));

    const currentIsLowest = product.current_price === lowest;

    res.json({
      lowest,
      highest,
      average,
      volatility,
      currentIsLowest,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch stats', error: error.message });
  }
});

router.patch('/:id/alert', auth, async (req, res) => {
  try {
    const { target_price } = req.body;

    const product = await TrackedProduct.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.user_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    product.target_price = target_price || null;
    await product.save();

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update alert', error: error.message });
  }
});

export default router;
