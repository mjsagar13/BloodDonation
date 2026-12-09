import { Router } from 'express';
import { Camp } from '../models/Camp.js';
import { TimeSlot } from '../models/TimeSlot.js';
import { Registration } from '../models/Registration.js';
import {
  createCampSchema,
  createSlotSchema,
  createRegistrationSchema,
  updateStatusSchema,
} from '../validators/campValidators.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();
const OCCUPIED_STATUSES = ['confirmed', 'checked_in', 'donated'];

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

async function buildSlotStats(campId) {
  const [slots, registrations] = await Promise.all([
    TimeSlot.find({ campId }).sort({ startTime: 1 }).lean(),
    Registration.find({ campId }).lean(),
  ]);

  return slots.map((slot) => {
    const slotRegs = registrations.filter(
      (r) => r.slotId.toString() === slot._id.toString()
    );
    const occupiedCount = slotRegs.filter((r) =>
      OCCUPIED_STATUSES.includes(r.status)
    ).length;
    const waitlistedCount = slotRegs.filter((r) => r.status === 'waitlisted').length;
    const checkedInCount = slotRegs.filter((r) => r.status === 'checked_in').length;
    const donatedCount = slotRegs.filter((r) => r.status === 'donated').length;

    return {
      ...slot,
      occupiedCount,
      waitlistedCount,
      checkedInCount,
      donatedCount,
      availableSpots: Math.max(0, slot.capacity - occupiedCount),
      isFull: occupiedCount >= slot.capacity,
    };
  });
}

// GET /api/camps
router.get(
  '/camps',
  asyncHandler(async (_req, res) => {
    const camps = await Camp.find().sort({ date: 1, createdAt: -1 }).lean();
    const campsWithStats = await Promise.all(
      camps.map(async (camp) => {
        const slots = await buildSlotStats(camp._id);
        const totalCapacity = slots.reduce((sum, s) => sum + s.capacity, 0);
        const totalOccupied = slots.reduce((sum, s) => sum + s.occupiedCount, 0);
        const totalWaitlisted = slots.reduce((sum, s) => sum + s.waitlistedCount, 0);
        const totalDonated = slots.reduce((sum, s) => sum + s.donatedCount, 0);
        return {
          ...camp,
          stats: {
            slotCount: slots.length,
            totalCapacity,
            totalOccupied,
            totalWaitlisted,
            totalDonated,
          },
        };
      })
    );
    res.json({ camps: campsWithStats });
  })
);

// POST /api/camps
router.post(
  '/camps',
  asyncHandler(async (req, res) => {
    const data = createCampSchema.parse(req.body);
    const camp = await Camp.create(data);
    res.status(201).json({ camp });
  })
);

// GET /api/camps/:campId
router.get(
  '/camps/:campId',
  asyncHandler(async (req, res) => {
    const camp = await Camp.findById(req.params.campId).lean();
    if (!camp) throw new AppError('Camp not found', 404);
    const slots = await buildSlotStats(camp._id);
    res.json({ camp, slots });
  })
);

// POST /api/camps/:campId/slots
router.post(
  '/camps/:campId/slots',
  asyncHandler(async (req, res) => {
    const camp = await Camp.findById(req.params.campId);
    if (!camp) throw new AppError('Camp not found', 404);
    const data = createSlotSchema.parse(req.body);
    const slot = await TimeSlot.create({ ...data, campId: camp._id });
    res.status(201).json({ slot });
  })
);

// GET /api/camps/:campId/registrations
router.get(
  '/camps/:campId/registrations',
  asyncHandler(async (req, res) => {
    const { slotId, status, search } = req.query;
    const filter = { campId: req.params.campId };
    if (slotId) filter.slotId = slotId;
    if (status) filter.status = status;
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ donorName: regex }, { email: regex }, { phone: regex }];
    }

    const registrations = await Registration.find(filter)
      .populate('slotId', 'label startTime endTime capacity')
      .sort({ createdAt: 1 })
      .lean();

    res.json({ registrations });
  })
);

// POST /api/camps/:campId/registrations
router.post(
  '/camps/:campId/registrations',
  asyncHandler(async (req, res) => {
    const camp = await Camp.findById(req.params.campId);
    if (!camp) throw new AppError('Camp not found', 404);

    const data = createRegistrationSchema.parse(req.body);
    const slot = await TimeSlot.findOne({ _id: data.slotId, campId: camp._id });
    if (!slot) throw new AppError('Time slot not found for this camp', 404);

    const duplicate = await Registration.findOne({
      campId: camp._id,
      email: data.email.toLowerCase(),
      status: { $ne: 'cancelled' },
    });
    if (duplicate) {
      throw new AppError(
        'A registration with this email already exists for this camp',
        409
      );
    }

    const occupiedCount = await Registration.countDocuments({
      slotId: slot._id,
      status: { $in: OCCUPIED_STATUSES },
    });

    let status = 'confirmed';
    let waitlistPosition = null;

    if (occupiedCount >= slot.capacity) {
      status = 'waitlisted';
      const currentWaitlisted = await Registration.countDocuments({
        slotId: slot._id,
        status: 'waitlisted',
      });
      waitlistPosition = currentWaitlisted + 1;
    }

    const registration = await Registration.create({
      ...data,
      campId: camp._id,
      slotId: slot._id,
      status,
      waitlistPosition,
    });

    const populated = await registration.populate(
      'slotId',
      'label startTime endTime capacity'
    );

    res.status(201).json({
      registration: populated,
      message:
        status === 'confirmed'
          ? 'Registration confirmed!'
          : `Slot is full. Added to waitlist at position #${waitlistPosition}.`,
    });
  })
);

// PATCH /api/registrations/:id/status
router.patch(
  '/registrations/:id/status',
  asyncHandler(async (req, res) => {
    const data = updateStatusSchema.parse(req.body);
    const registration = await Registration.findById(req.params.id);
    if (!registration) throw new AppError('Registration not found', 404);

    registration.status = data.status;
    if (data.notes !== undefined) registration.notes = data.notes;
    if (data.status === 'checked_in' && !registration.checkedInAt) {
      registration.checkedInAt = new Date();
    }
    if (data.status === 'donated') {
      if (!registration.checkedInAt) registration.checkedInAt = new Date();
      registration.donatedAt = new Date();
    }
    if (data.status !== 'waitlisted') {
      registration.waitlistPosition = null;
    }

    await registration.save();
    const populated = await registration.populate(
      'slotId',
      'label startTime endTime capacity'
    );
    res.json({ registration: populated });
  })
);

// POST /api/registrations/:id/promote
router.post(
  '/registrations/:id/promote',
  asyncHandler(async (req, res) => {
    const registration = await Registration.findById(req.params.id);
    if (!registration) throw new AppError('Registration not found', 404);
    if (registration.status !== 'waitlisted') {
      throw new AppError('Only waitlisted registrations can be promoted', 400);
    }

    const slot = await TimeSlot.findById(registration.slotId);
    if (!slot) throw new AppError('Associated time slot not found', 404);

    const occupiedCount = await Registration.countDocuments({
      slotId: slot._id,
      status: { $in: OCCUPIED_STATUSES },
    });

    const force = Boolean(req.body?.force);
    if (occupiedCount >= slot.capacity && !force) {
      throw new AppError(
        'Slot is currently at full capacity. Cancel/mark no-show for an existing donor or use force promote.',
        409
      );
    }

    registration.status = 'confirmed';
    registration.waitlistPosition = null;
    await registration.save();

    // Re-number remaining waitlisted donors in this slot
    const remaining = await Registration.find({
      slotId: slot._id,
      status: 'waitlisted',
    }).sort({ waitlistPosition: 1, createdAt: 1 });

    await Promise.all(
      remaining.map((item, idx) => {
        item.waitlistPosition = idx + 1;
        return item.save();
      })
    );

    const populated = await registration.populate(
      'slotId',
      'label startTime endTime capacity'
    );
    res.json({
      registration: populated,
      message: 'Donor promoted from waitlist to confirmed.',
    });
  })
);

export default router;
