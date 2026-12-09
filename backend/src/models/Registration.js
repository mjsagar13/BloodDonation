import mongoose from 'mongoose';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const REGISTRATION_STATUSES = [
  'confirmed',
  'waitlisted',
  'checked_in',
  'donated',
  'no_show',
  'cancelled',
];

const registrationSchema = new mongoose.Schema(
  {
    campId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Camp',
      required: true,
      index: true,
    },
    slotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TimeSlot',
      required: true,
      index: true,
    },
    donorName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    age: { type: Number, required: true, min: 18, max: 65 },
    status: {
      type: String,
      enum: REGISTRATION_STATUSES,
      default: 'confirmed',
      index: true,
    },
    waitlistPosition: { type: Number, default: null },
    notes: { type: String, default: '', trim: true },
    checkedInAt: { type: Date, default: null },
    donatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Registration = mongoose.model('Registration', registrationSchema);
