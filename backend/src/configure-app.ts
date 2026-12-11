import { BadRequestException, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestExpressApplication } from "@nestjs/platform-express";
import helmet from "helmet";
import {
  flattenValidationErrors,
  hasMissingFields,
} from "./common/validation/flatten-errors";

export function configureApplication(app: NestExpressApplication) {
  const config = app.get(ConfigService);
  app.set("trust proxy", config.get<number>("TRUST_PROXY_HOPS", 0));
  app.enableShutdownHooks();
  app.set("query parser", "extended");
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  const origin = config.getOrThrow<string>("FRONTEND_ORIGIN");
  app.setGlobalPrefix("api");
  app.enableCors({
    origin,
    credentials: false,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
      exceptionFactory: (errors) => {
        const details = flattenValidationErrors(errors);
        return new BadRequestException({
          message: hasMissingFields(errors)
            ? "Не все поля заполнены"
            : "Ошибка валидации",
          details,
        });
      },
    }),
  );
  app.useStaticAssets(config.getOrThrow<string>("UPLOADS_DIR"), {
    prefix: "/uploads/",
  });

}

