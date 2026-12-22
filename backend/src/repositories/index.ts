import { config } from '../config';
import { Repository } from '../types';
import { createMemoryRepository } from './memory';
import { createPrismaRepository } from './prisma';

export function createRepository(): Repository {
  if (config.dataMode === 'prisma') {
    console.log('[data] DATA_MODE=prisma → PostgreSQL через Prisma');
    return createPrismaRepository();
  }
  console.log('[data] DATA_MODE=memory → данные в памяти (seed). Для PostgreSQL: DATA_MODE=prisma');
  return createMemoryRepository();
}
