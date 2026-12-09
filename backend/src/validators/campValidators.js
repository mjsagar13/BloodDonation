import { z } from 'zod';
import { BLOOD_GROUPS, REGISTRATION_STATUSES } from '../models/Registration.js';

export const createCampSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  date: z.string().trim().min(4, 'Date is required'),
  location: z.string().trim().min(3, 'Location is required').max(200),
  description: z.string().trim().max(1000).optional().default(''),
  organiserName: z.string().trim().min(2, 'Organiser name is required').max(100),
  organiserContact: z.string().trim().max(100).optional().default(''),
  status: z.enum(['upcoming', 'active', 'completed']).optional().default('active'),
});

export const createSlotSchema = z.object({
  label: z.string().trim().min(2, 'Slot label is required').max(80),
  startTime: z.string().trim().min(1, 'Start time is required'),
  endTime: z.string().trim().min(1, 'End time is required'),
  capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(500),
});

export const createRegistrationSchema = z.object({
  slotId: z.string().trim().min(1, 'Time slot is required'),
  donorName: z.string().trim().min(2, 'Donor name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email address is required'),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(20),
  bloodGroup: z.enum(BLOOD_GROUPS, {
    errorMap: () => ({ message: 'Select a valid blood group' }),
  }),
  age: z.coerce
    .number()
    .int()
    .min(18, 'Donor must be at least 18 years old')
    .max(65, 'Donor must be 65 or younger'),
  notes: z.string().trim().max(500).optional().default(''),
});

export const updateStatusSchema = z.object({
  status: z.enum(REGISTRATION_STATUSES),
  notes: z.string().trim().max(500).optional(),
});
