import 'dotenv/config';
import { connectDatabase } from '../config/db.ts';
import { ensureSeedProducts } from '../services/storeService.ts';

async function runSeed() {
  await connectDatabase();
  await ensureSeedProducts();
  console.log('[Seed] Database seeding complete.');
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
