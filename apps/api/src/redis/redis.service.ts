import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

const REDIS_WATCH_MAX_RETRIES = 5;

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;

  constructor(configService: ConfigService) {
    this.client = new Redis(
      configService.get<string>('REDIS_URL', 'redis://localhost:6379'),
      {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
      },
    );
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    await this.client.set(key, value, 'EX', ttlSeconds);
  }

  async delete(key: string): Promise<void> {
    await this.client.del(key);
  }

  async deleteByPattern(pattern: string): Promise<void> {
    let cursor = '0';

    do {
      const [nextCursor, keys] = await this.client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100,
      );
      cursor = nextCursor;

      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } while (cursor !== '0');
  }

  async updateJson<T>(
    key: string,
    update: (current: T | null) => T | null,
  ): Promise<T | null> {
    const connection = this.client.duplicate();

    try {
      for (let attempt = 0; attempt < REDIS_WATCH_MAX_RETRIES; attempt += 1) {
        await connection.watch(key);
        const currentValue = await connection.get(key);
        const current = currentValue ? (JSON.parse(currentValue) as T) : null;
        const next = update(current);
        const transaction = connection.multi();

        if (next === null) {
          transaction.del(key);
        } else {
          transaction.set(key, JSON.stringify(next));
        }

        const result = await transaction.exec();
        if (result !== null) {
          return next;
        }
      }
      throw new Error(`Redis optimistic update failed for key ${key}`);
    } finally {
      await connection.unwatch();
      connection.disconnect();
    }
  }

  async takeJson<T>(key: string): Promise<T | null> {
    const connection = this.client.duplicate();

    try {
      for (let attempt = 0; attempt < REDIS_WATCH_MAX_RETRIES; attempt += 1) {
        await connection.watch(key);
        const currentValue = await connection.get(key);
        if (!currentValue) {
          await connection.unwatch();
          return null;
        }

        const result = await connection.multi().del(key).exec();
        if (result !== null) {
          return JSON.parse(currentValue) as T;
        }
      }
      throw new Error(`Redis optimistic take failed for key ${key}`);
    } finally {
      await connection.unwatch();
      connection.disconnect();
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client.status !== 'end') {
      await this.client.quit();
    }
  }
}
