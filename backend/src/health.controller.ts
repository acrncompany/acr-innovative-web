import { Controller, Get, Header } from '@nestjs/common';

/** Liveness check for the host (e.g. Render health check / uptime pings). Deliberately does NOT touch the database. */
@Controller()
export class HealthController {
  @Get('health')
  @Header('Cache-Control', 'no-store')
  health() {
    return { ok: true };
  }
}
