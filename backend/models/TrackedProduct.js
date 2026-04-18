import mongoose from 'mongoose';

const trackedProductSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  url: {
    type: String,
    required: true,
  },
  platform: {
    type: String,
    enum: ['amazon', 'flipkart', 'meesho', 'myntra'],
    required: true,
  },
  product_name: {
    type: String,
    required: true,
  },
  image_url: {
    type: String,
    default: null,
  },
  current_price: {
    type: Number,
    default: null,
  },
  lowest_ever: {
    type: Number,
    default: null,
  },
  highest_ever: {
    type: Number,
    default: null,
  },
  target_price: {
    type: Number,
    default: null,
  },
  is_active: {
    type: Boolean,
    default: true,
  },
  last_scraped: {
    type: Date,
    default: null,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('TrackedProduct', trackedProductSchema);
