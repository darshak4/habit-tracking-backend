import { pool, getClient } from '../config/database';
import { logger } from '../utils/logger';
import { hashPassword } from '../utils/password';

const PRESET_CHALLENGES = [
  {
    title: '💧 7-Day Hydration Sprint',
    description: 'Drink 8 glasses of water daily for a week. Build the ultimate habit foundation.',
    category: 'Health',
    durationDays: 7,
    targetDays: 7,
  },
  {
    title: '📚 14-Day Reader Journey',
    description: 'Read at least 15 minutes every day. Expand your mind and learn something new.',
    category: 'Learning',
    durationDays: 14,
    targetDays: 14,
  },
  {
    title: '🧘 30 Days of Zen',
    description: 'Meditate or practice mindfulness daily. Reduce stress and find focus.',
    category: 'Mindfulness',
    durationDays: 30,
    targetDays: 30,
  },
];

const runSeeds = async () => {
  const client = await getClient();
  try {
    logger.info('Starting database seeds...');
    await client.query('BEGIN');

    // 1. Seed Demo User
    const demoEmail = 'demo@habittracking.com';
    const userCheck = await client.query('SELECT id FROM users WHERE email = $1', [demoEmail]);

    let demoUserId: string;

    if (userCheck.rows.length === 0) {
      const passwordHash = await hashPassword('Habits@123');
      const userRes = await client.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id`,
        ['Demo Explorer', demoEmail, passwordHash]
      );
      demoUserId = userRes.rows[0].id;

      await client.query(
        `INSERT INTO profiles (user_id, xp, level, points, badges, bio)
         VALUES ($1, 150, 2, 150, ARRAY['first_step'], 'Building consistency daily!')`,
        [demoUserId]
      );
      logger.info(`✅ Seeded demo user: ${demoEmail} (Password: Habits@123)`);
    } else {
      demoUserId = userCheck.rows[0].id;
      logger.info('Demo user already exists, skipping.');
    }

    // 2. Seed Preset Challenges
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    for (const ch of PRESET_CHALLENGES) {
      const existing = await client.query('SELECT id FROM challenges WHERE title = $1', [ch.title]);
      if (existing.rows.length === 0) {
        const endDate = new Date(today);
        endDate.setDate(endDate.getDate() + ch.durationDays);
        const endDateStr = endDate.toISOString().split('T')[0];

        await client.query(
          `INSERT INTO challenges (
            creator_id, title, description, category, start_date, end_date, target_days, is_preset
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)`,
          [demoUserId, ch.title, ch.description, ch.category, todayStr, endDateStr, ch.targetDays]
        );
        logger.info(`✅ Seeded preset challenge: ${ch.title}`);
      } else {
        logger.debug(`Preset challenge already exists: ${ch.title}`);
      }
    }

    await client.query('COMMIT');
    logger.info('🎉 Seeding completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
};

runSeeds();
