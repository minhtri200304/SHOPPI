import type { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole, type User } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import type { PrismaService } from '../../database/prisma.service';
import type { RedisService } from '../../redis/redis.service';
import { AuthService } from './auth.service';

const ACCESS_SECRET = 'access-secret-at-least-32-characters-long';
const REFRESH_SECRET = 'refresh-secret-at-least-32-characters-long';

const baseUser: User = {
  id: '7c9f7cd6-576c-4c32-a40f-4d020a484dc4',
  email: 'buyer@shoppi.local',
  phone: null,
  passwordHash: null,
  googleId: null,
  role: UserRole.BUYER,
  avatarUrl: null,
  createdAt: new Date('2026-06-25T00:00:00.000Z'),
  updatedAt: new Date('2026-06-25T00:00:00.000Z'),
};

describe('AuthService', () => {
  const redisStore = new Map<string, string>();
  const prismaMock = {
    user: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };
  const redisMock = {
    get: jest.fn((key: string) => Promise.resolve(redisStore.get(key) ?? null)),
    set: jest.fn((key: string, value: string) => {
      redisStore.set(key, value);
      return Promise.resolve();
    }),
    delete: jest.fn((key: string) => {
      redisStore.delete(key);
      return Promise.resolve();
    }),
  };
  const configService = {
    getOrThrow: jest.fn((key: string) => {
      if (key === 'JWT_ACCESS_SECRET') {
        return ACCESS_SECRET;
      }
      if (key === 'JWT_REFRESH_SECRET') {
        return REFRESH_SECRET;
      }
      throw new Error(`Unexpected config key: ${key}`);
    }),
  };
  const jwtService = new JwtService();
  const authService = new AuthService(
    prismaMock as unknown as PrismaService,
    redisMock as unknown as RedisService,
    jwtService,
    configService as unknown as ConfigService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    redisStore.clear();
  });

  it('registers a user, hashes the password, and stores a refresh session', async () => {
    prismaMock.user.create.mockImplementation(
      ({ data }: { data: { email: string; passwordHash: string } }) =>
        Promise.resolve({ ...baseUser, ...data }),
    );

    const result = await authService.register({
      email: ' Buyer@Shoppi.Local ',
      password: 'Password123',
    });

    expect(result.accessToken).toEqual(expect.any(String));
    expect(result.refreshToken).toEqual(expect.any(String));
    expect(prismaMock.user.create).toHaveBeenCalledWith({
      data: {
        email: 'buyer@shoppi.local',
        passwordHash: expect.not.stringMatching('Password123'),
      },
    });
    expect(redisMock.set).toHaveBeenCalledWith(
      expect.stringMatching(`^refresh:${baseUser.id}:`),
      expect.stringMatching(/^[a-f0-9]{64}$/),
      604_800,
    );
  });

  it('logs in with a valid bcrypt password', async () => {
    const passwordHash = await bcrypt.hash('Password123', 4);
    prismaMock.user.findUnique.mockResolvedValue({
      ...baseUser,
      passwordHash,
    });

    const result = await authService.login({
      email: baseUser.email,
      password: 'Password123',
    });

    expect(result).toEqual({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
    });
  });

  it('rejects an invalid password', async () => {
    const passwordHash = await bcrypt.hash('Password123', 4);
    prismaMock.user.findUnique.mockResolvedValue({
      ...baseUser,
      passwordHash,
    });

    await expect(
      authService.login({
        email: baseUser.email,
        password: 'WrongPassword123',
      }),
    ).rejects.toThrow('Invalid email or password');
  });

  it('issues a new access token for an active refresh session', async () => {
    const passwordHash = await bcrypt.hash('Password123', 4);
    prismaMock.user.findUnique.mockImplementation(
      ({ where }: { where: { email?: string; id?: string } }) => {
        if (where.email === baseUser.email || where.id === baseUser.id) {
          return Promise.resolve({ ...baseUser, passwordHash });
        }
        return Promise.resolve(null);
      },
    );
    const tokens = await authService.login({
      email: baseUser.email,
      password: 'Password123',
    });

    const result = await authService.refresh({
      refreshToken: tokens.refreshToken,
    });

    expect(result.accessToken).toEqual(expect.any(String));
    expect(redisMock.get).toHaveBeenCalledWith(
      expect.stringMatching(`^refresh:${baseUser.id}:`),
    );
  });

  it('revokes the refresh session on logout', async () => {
    const passwordHash = await bcrypt.hash('Password123', 4);
    prismaMock.user.findUnique.mockResolvedValue({
      ...baseUser,
      passwordHash,
    });
    const tokens = await authService.login({
      email: baseUser.email,
      password: 'Password123',
    });

    await authService.logout({ refreshToken: tokens.refreshToken });
    await expect(
      authService.refresh({ refreshToken: tokens.refreshToken }),
    ).rejects.toThrow('Refresh token has been revoked');
    expect(redisMock.delete).toHaveBeenCalledWith(
      expect.stringMatching(`^refresh:${baseUser.id}:`),
    );
  });
});
