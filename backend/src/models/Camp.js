import mongoose from 'mongoose';

const campSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    organiserName: { type: String, required: true, trim: true },
    organiserContact: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed'],
      default: 'active',
    },
  },
  { timestamps: true }
);

export const Camp = mongoose.model('Camp', campSchema);
