import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthService, type AuthTokens } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import type { GoogleProfile } from './interfaces/auth-user.interface';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() input: RegisterDto): Promise<AuthTokens> {
    return this.authService.register(input);
  }

  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(@Body() input: LoginDto): Promise<AuthTokens> {
    return this.authService.login(input);
  }

  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  refresh(@Body() input: RefreshTokenDto): Promise<{ accessToken: string }> {
    return this.authService.refresh(input);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('logout')
  async logout(@Body() input: RefreshTokenDto): Promise<void> {
    await this.authService.logout(input);
  }

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  googleLogin(): void {}

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  googleCallback(@Req() request: { user: GoogleProfile }): Promise<AuthTokens> {
    return this.authService.loginWithGoogle(request.user);
  }
}
