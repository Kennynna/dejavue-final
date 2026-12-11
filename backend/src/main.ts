import "reflect-metadata";
import { ConsoleLogger, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { configureApplication } from "./configure-app";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({ json: process.env.NODE_ENV === "production" }),
  });
  configureApplication(app);
  await app.listen(app.get(ConfigService).getOrThrow<number>("PORT"));
}
bootstrap().catch(() => {
  // Configuration errors can contain connection strings; never print their values.
  new Logger("Bootstrap").error("API startup failed; check runtime configuration and database availability");
  process.exitCode = 1;
});
