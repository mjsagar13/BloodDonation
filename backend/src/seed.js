import { Camp } from './models/Camp.js';
import { TimeSlot } from './models/TimeSlot.js';
import { Registration } from './models/Registration.js';

export async function seedIfEmpty() {
  const count = await Camp.countDocuments();
  if (count > 0) return;

  const camp = await Camp.create({
    title: 'City General Hospital Annual Blood Drive',
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    location: 'Community Hall, Block B, City General Hospital',
    description:
      'Join our community blood donation camp. Each time slot has a strict donor capacity to ensure zero overcrowding and smooth screening.',
    organiserName: 'Dr. Meera Nair',
    organiserContact: '+91 98765 43210',
    status: 'active',
  });

  const slots = await TimeSlot.insertMany([
    { campId: camp._id, label: '09:00 AM - 10:00 AM', startTime: '09:00', endTime: '10:00', capacity: 2 },
    { campId: camp._id, label: '10:00 AM - 11:00 AM', startTime: '10:00', endTime: '11:00', capacity: 4 },
    { campId: camp._id, label: '11:00 AM - 12:00 PM', startTime: '11:00', endTime: '12:00', capacity: 4 },
    { campId: camp._id, label: '02:00 PM - 03:00 PM', startTime: '14:00', endTime: '15:00', capacity: 3 },
  ]);

  await Registration.insertMany([
    {
      campId: camp._id,
      slotId: slots[0]._id,
      donorName: 'Aarav Sharma',
      email: 'aarav.sharma@example.com',
      phone: '9876500001',
      bloodGroup: 'O+',
      age: 28,
      status: 'donated',
      checkedInAt: new Date(),
      donatedAt: new Date(),
    },
    {
      campId: camp._id,
      slotId: slots[0]._id,
      donorName: 'Priya Patel',
      email: 'priya.patel@example.com',
      phone: '9876500002',
      bloodGroup: 'A+',
      age: 31,
      status: 'confirmed',
    },
    {
      campId: camp._id,
      slotId: slots[0]._id,
      donorName: 'Rohan Verma',
      email: 'rohan.verma@example.com',
      phone: '9876500003',
      bloodGroup: 'B+',
      age: 25,
      status: 'waitlisted',
      waitlistPosition: 1,
    },
    {
      campId: camp._id,
      slotId: slots[1]._id,
      donorName: 'Sneha Iyer',
      email: 'sneha.iyer@example.com',
      phone: '9876500004',
      bloodGroup: 'AB+',
      age: 29,
      status: 'checked_in',
      checkedInAt: new Date(),
    },
  ]);
}
