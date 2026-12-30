import { PrismaClient } from '@prisma/client';

interface GlobalWithPrisma {
  __ucabPenguinPrisma?: PrismaClient | undefined;
}

const globalForPrisma = globalThis as unknown as GlobalWithPrisma;

let prismaInstance: PrismaClient | undefined = globalForPrisma.__ucabPenguinPrisma;

export function getPrismaClient(): PrismaClient {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      log: process.env['NODE_ENV'] === 'development' ? ['warn', 'error'] : ['error'],
    });

    if (process.env['NODE_ENV'] !== 'production') {
      globalForPrisma.__ucabPenguinPrisma = prismaInstance;
    }
  }

  return prismaInstance;
}

export async function disconnectPrisma(): Promise<void> {
  const client = prismaInstance ?? globalForPrisma.__ucabPenguinPrisma;
  prismaInstance = undefined;
  globalForPrisma.__ucabPenguinPrisma = undefined;

  if (client) {
    await client.$disconnect();
  }
}
