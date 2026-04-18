import mongoose from 'mongoose';

const alertLogSchema = new mongoose.Schema({
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TrackedProduct',
    required: true,
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  triggered_price: {
    type: Number,
    required: true,
  },
  target_price: {
    type: Number,
    required: true,
  },
  channel: {
    type: String,
    enum: ['email', 'push'],
    required: true,
  },
  sent_at: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('AlertLog', alertLogSchema);
