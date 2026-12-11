import { Module } from "@nestjs/common";
import { DatabaseModule } from "./database.module";
import { ProductsController, AdminProductsController } from "./products.controller";
import { ProductsService } from "./products.service";
import { ProductsRepository } from "./products.repository";
import { PostgresProductsRepository } from "./products.postgres";
import { UploadsModule } from "./uploads/uploads.module";

@Module({
  imports: [DatabaseModule, UploadsModule],
  controllers: [ProductsController, AdminProductsController],
  providers: [
    ProductsService,
    { provide: ProductsRepository, useClass: PostgresProductsRepository },
  ],
  exports: [ProductsService],
})
export class ProductsModule {}
