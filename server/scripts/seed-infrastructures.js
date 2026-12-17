import { closeDb, getDb, query } from '../db/index.js';
import { createInfrastructure } from '../models/infraModel.js';
import { SEED_INFRASTRUCTURES } from '../data/seedInfrastructures.js';

try {
  await getDb();
  const rows = await query('SELECT COUNT(*)::int AS c FROM infrastructures');
  if (rows[0].c === 0) {
    for (const item of SEED_INFRASTRUCTURES) {
      await createInfrastructure(item);
    }
    console.info(`[seed] ${SEED_INFRASTRUCTURES.length} infrastruktur dimigrasikan ke PostgreSQL.`);
  } else {
    console.info('[seed] Tabel infrastructures sudah berisi data, lewati seeding.');
  }
} finally {
  await closeDb();
}
