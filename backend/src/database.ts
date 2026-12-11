import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Pool } from "pg";

@Injectable()
export class Database extends Pool implements OnModuleDestroy {
  constructor(config: ConfigService) {
    super({
      connectionString: config.getOrThrow<string>("DATABASE_URL"),
      max: config.get<number>("DB_POOL_MAX", 10),
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      statement_timeout: 15000,
    });
    const logger = new Logger(Database.name);
    this.on("error", (error: Error) => logger.error("Idle database connection failed", error.stack));
  }
  async onModuleDestroy() {
    await this.end();
  }
}
