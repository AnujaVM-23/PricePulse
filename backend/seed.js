import mongoose from 'mongoose';
import bcryptjs from 'bcryptjs';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import User from './models/User.js';
import TrackedProduct from './models/TrackedProduct.js';
import PriceHistory from './models/PriceHistory.js';

dotenv.config();

async function seed() {
  try {
    // Create data directory if it doesn't exist
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
      console.log('✓ Created data directory');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    await User.deleteMany({});
    await TrackedProduct.deleteMany({});
    await PriceHistory.deleteMany({});
    console.log('Cleared existing data');

    const password_hash = await bcryptjs.hash('Demo@123', 12);
    const user = await User.create({
      name: 'Demo User',
      email: 'demo@pricepulse.in',
      password_hash,
      notify_email: true,
    });
    console.log('Created demo user');

    const products = [
      {
        user_id: user._id,
        url: 'https://www.amazon.in/Samsung-Galaxy-Display-48MP-Camera/dp/B0CP7R8J19',
        platform: 'amazon',
        product_name: 'Samsung Galaxy M34 5G (6GB RAM, 128GB)',
        image_url:
          'https://images-na.ssl-images-amazon.com/images/I/71GHrPVBv0L._AC_UL320_.jpg',
        basePrice: 18999,
      },
      {
        user_id: user._id,
        url: 'https://www.flipkart.com/boat-airdopes-141-tws-earbuds',
        platform: 'flipkart',
        product_name: 'boAt Airdopes 141 True Wireless Earbuds',
        image_url:
          'https://rukminim2.flixcart.com/image/416/416/l5h6zk80/headphone/earbuds/c/w/r/airdopes-123-boat-original-imagg3ygzq3yxqjz.jpeg',
        basePrice: 1299,
      },
      {
        user_id: user._id,
        url: 'https://www.amazon.in/Puma-Unisex-Adults-Sneakers-368346/dp/B0BRQQ5LWD',
        platform: 'amazon',
        product_name: "Puma Men's Running Shoes",
        image_url:
          'https://images-na.ssl-images-amazon.com/images/I/71lz9qYPvSL._AC_UL320_.jpg',
        basePrice: 1499,
      },
    ];

    for (const productData of products) {
      const product = await TrackedProduct.create({
        user_id: productData.user_id,
        url: productData.url,
        platform: productData.platform,
        product_name: productData.product_name,
        image_url: productData.image_url,
      });

      const now = new Date();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      let minPrice = productData.basePrice;
      let maxPrice = productData.basePrice;

      for (let i = 0; i < 30; i++) {
        const dayDate = new Date(thirtyDaysAgo);
        dayDate.setDate(dayDate.getDate() + i);

        const price = Math.round(
          productData.basePrice * (0.85 + Math.random() * 0.3)
        );

        if (price < minPrice) minPrice = price;
        if (price > maxPrice) maxPrice = price;

        await PriceHistory.create({
          product_id: product._id,
          price,
          in_stock: true,
          scraped_at: dayDate,
        });
      }

      const lastHistory = await PriceHistory.findOne({ product_id: product._id }).sort({
        scraped_at: -1,
      });

      product.current_price = lastHistory.price;
      product.lowest_ever = minPrice;
      product.highest_ever = maxPrice;
      product.last_scraped = now;

      await product.save();

      console.log(`✓ Seeded ${product.product_name}`);
    }

    console.log('\n✅ Seed complete!');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
