import mongoose from 'mongoose';

const priceHistorySchema = new mongoose.Schema({
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TrackedProduct',
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  in_stock: {
    type: Boolean,
    default: true,
  },
  scraped_at: {
    type: Date,
    default: Date.now,
  },
});

priceHistorySchema.index({ product_id: 1, scraped_at: -1 });

export default mongoose.model('PriceHistory', priceHistorySchema);
