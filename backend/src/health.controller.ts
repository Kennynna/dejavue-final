import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { Public } from "./common/decorators/public.decorator";
import { Database } from "./database";

@Public()
@SkipThrottle()
@Controller("health")
export class HealthController {
  constructor(private readonly db: Database) {}
  @Get()
  async ready() {
    try {
      await this.db.query("SELECT 1");
      return { status: "ok" };
    } catch {
      throw new ServiceUnavailableException("Database unavailable");
    }
  }
}
