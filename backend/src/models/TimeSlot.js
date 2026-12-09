import mongoose from 'mongoose';

const timeSlotSchema = new mongoose.Schema(
  {
    campId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Camp',
      required: true,
      index: true,
    },
    label: { type: String, required: true, trim: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1, max: 500 },
  },
  { timestamps: true }
);

export const TimeSlot = mongoose.model('TimeSlot', timeSlotSchema);
