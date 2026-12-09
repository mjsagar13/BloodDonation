import 'dotenv/config';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { seedIfEmpty } from './seed.js';

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  await seedIfEmpty();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Blood Donation Camp API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
