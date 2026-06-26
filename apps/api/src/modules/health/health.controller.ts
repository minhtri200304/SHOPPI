import { Controller, Get } from '@nestjs/common';
import type { HealthResponse } from '@shoppi/shared';

@Controller('health')
export class HealthController {
  @Get()
  getHealth(): HealthResponse {
    return {
      service: 'shoppi-api',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
