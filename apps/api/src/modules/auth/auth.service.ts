import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';

import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma, type User } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../../database/prisma.service';
import { RedisService } from '../../redis/redis.service';
import type { LoginDto } from './dto/login.dto';
import type { RefreshTokenDto } from './dto/refresh-token.dto';
import type { RegisterDto } from './dto/register.dto';
import type {
  AccessTokenPayload,
  AuthUser,
  GoogleProfile,
  RefreshTokenPayload,
} from './interfaces/auth-user.interface';

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL = '7d';
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
const PASSWORD_SALT_ROUNDS = 12;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(input: RegisterDto): Promise<AuthTokens> {
    const email = input.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(
      input.password,
      PASSWORD_SALT_ROUNDS,
    );

    try {
      const user = await this.prisma.user.create({
        data: { email, passwordHash },
      });
      return this.issueTokenPair(user);
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async login(input: LoginDto): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
    });

    if (
      !user?.passwordHash ||
      !(await bcrypt.compare(input.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueTokenPair(user);
  }

  async refresh(input: RefreshTokenDto): Promise<{ accessToken: string }> {
    const payload = await this.verifyRefreshToken(input.refreshToken);
    const storedTokenHash = await this.redis.get(
      this.refreshKey(payload.sub, payload.tokenId),
    );

    if (
      !storedTokenHash ||
      !this.hashesMatch(storedTokenHash, this.hashToken(input.refreshToken))
    ) {
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    return {
      accessToken: await this.signAccessToken(user),
    };
  }

  async logout(input: RefreshTokenDto): Promise<void> {
    const payload = await this.verifyRefreshToken(input.refreshToken);
    await this.redis.delete(this.refreshKey(payload.sub, payload.tokenId));
  }

  async loginWithGoogle(profile: GoogleProfile): Promise<AuthTokens> {
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ googleId: profile.googleId }, { email: profile.email }],
      },
    });

    const user = existingUser
      ? await this.prisma.user.update({
          where: { id: existingUser.id },
          data: {
            googleId: profile.googleId,
            avatarUrl: existingUser.avatarUrl ?? profile.avatarUrl,
          },
        })
      : await this.prisma.user.create({
          data: {
            googleId: profile.googleId,
            email: profile.email,
            avatarUrl: profile.avatarUrl,
          },
        });

    return this.issueTokenPair(user);
  }

  private async issueTokenPair(user: User): Promise<AuthTokens> {
    const tokenId = randomUUID();
    const [accessToken, refreshToken] = await Promise.all([
      this.signAccessToken(user),
      this.jwtService.signAsync(
        {
          sub: user.id,
          tokenId,
          type: 'refresh',
        } satisfies RefreshTokenPayload,
        {
          secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
          expiresIn: REFRESH_TOKEN_TTL,
        },
      ),
    ]);

    await this.redis.set(
      this.refreshKey(user.id, tokenId),
      this.hashToken(refreshToken),
      REFRESH_TOKEN_TTL_SECONDS,
    );

    return { accessToken, refreshToken };
  }

  private signAccessToken(user: AuthUser): Promise<string> {
    return this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        type: 'access',
      } satisfies AccessTokenPayload,
      {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: ACCESS_TOKEN_TTL,
      },
    );
  }

  private async verifyRefreshToken(
    refreshToken: string,
  ): Promise<RefreshTokenPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        refreshToken,
        {
          secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        },
      );

      if (payload.type !== 'refresh' || !payload.tokenId) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      return payload;
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  private refreshKey(userId: string, tokenId: string): string {
    return `refresh:${userId}:${tokenId}`;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private hashesMatch(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return (
      leftBuffer.length === rightBuffer.length &&
      timingSafeEqual(leftBuffer, rightBuffer)
    );
  }
}
