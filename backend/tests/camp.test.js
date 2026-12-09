import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';

let mongod;
let server;
let baseUrl;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('Blood Donation Camp API', () => {
  it('enforces slot capacity, waitlists overflow, and allows organiser promotion', async () => {
    // 1. Create camp
    const campRes = await fetch(`${baseUrl}/camps`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Test Camp',
        date: '2026-12-20',
        location: 'Main Hall',
        organiserName: 'Dr. Test',
      }),
    });
    assert.equal(campRes.status, 201);
    const { camp } = await campRes.json();

    // 2. Create slot with capacity 1
    const slotRes = await fetch(`${baseUrl}/camps/${camp._id}/slots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: '09:00 AM - 10:00 AM',
        startTime: '09:00',
        endTime: '10:00',
        capacity: 1,
      }),
    });
    assert.equal(slotRes.status, 201);
    const { slot } = await slotRes.json();

    // 3. Register first donor -> confirmed
    const reg1Res = await fetch(`${baseUrl}/camps/${camp._id}/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slotId: slot._id,
        donorName: 'Donor One',
        email: 'one@example.com',
        phone: '9999999991',
        bloodGroup: 'O+',
        age: 26,
      }),
    });
    assert.equal(reg1Res.status, 201);
    const reg1Data = await reg1Res.json();
    assert.equal(reg1Data.registration.status, 'confirmed');

    // 4. Register second donor -> waitlisted #1
    const reg2Res = await fetch(`${baseUrl}/camps/${camp._id}/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slotId: slot._id,
        donorName: 'Donor Two',
        email: 'two@example.com',
        phone: '9999999992',
        bloodGroup: 'A+',
        age: 30,
      }),
    });
    assert.equal(reg2Res.status, 201);
    const reg2Data = await reg2Res.json();
    assert.equal(reg2Data.registration.status, 'waitlisted');
    assert.equal(reg2Data.registration.waitlistPosition, 1);

    // 5. Promote while full -> 409
    const failPromote = await fetch(
      `${baseUrl}/registrations/${reg2Data.registration._id}/promote`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
    );
    assert.equal(failPromote.status, 409);

    // 6. Mark donor 1 as no_show, then promote donor 2 -> confirmed
    const noShowRes = await fetch(
      `${baseUrl}/registrations/${reg1Data.registration._id}/status`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'no_show' }),
      }
    );
    assert.equal(noShowRes.status, 200);

    const promoteRes = await fetch(
      `${baseUrl}/registrations/${reg2Data.registration._id}/promote`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
    );
    assert.equal(promoteRes.status, 200);
    const promoted = await promoteRes.json();
    assert.equal(promoted.registration.status, 'confirmed');
  });

  it('rejects underage donors with 400 validation error', async () => {
    const campRes = await fetch(`${baseUrl}/camps`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Validation Camp',
        date: '2026-12-21',
        location: 'Hall B',
        organiserName: 'Dr. Val',
      }),
    });
    const { camp } = await campRes.json();
    const slotRes = await fetch(`${baseUrl}/camps/${camp._id}/slots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: '10:00 AM - 11:00 AM',
        startTime: '10:00',
        endTime: '11:00',
        capacity: 2,
      }),
    });
    const { slot } = await slotRes.json();

    const badRes = await fetch(`${baseUrl}/camps/${camp._id}/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slotId: slot._id,
        donorName: 'Young Donor',
        email: 'young@example.com',
        phone: '9999999993',
        bloodGroup: 'B+',
        age: 16,
      }),
    });
    assert.equal(badRes.status, 400);
  });
});
