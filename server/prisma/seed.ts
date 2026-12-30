import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { INITIAL_CATALOG_ITEMS } from '../src/db/seedData.js';

const dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(dirname, '../../.env') });
dotenv.config();

async function seedCatalog(prisma: PrismaClient): Promise<number> {
  for (const item of INITIAL_CATALOG_ITEMS) {
    await prisma.item.upsert({
      where: { id: item.id },
      update: {
        name: item.name,
        category: item.category,
        priceTokens: item.priceTokens,
        spriteKey: item.spriteKey,
      },
      create: {
        id: item.id,
        name: item.name,
        category: item.category,
        priceTokens: item.priceTokens,
        spriteKey: item.spriteKey,
      },
    });
  }

  return INITIAL_CATALOG_ITEMS.length;
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    const upsertedCount = await seedCatalog(prisma);
    console.log(`[seed] Upserted ${upsertedCount} catalog items into items.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('[seed] Failed to seed catalog items:', error);
  process.exitCode = 1;
});
