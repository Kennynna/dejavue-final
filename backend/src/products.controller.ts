import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { Public } from "./common/decorators/public.decorator";
import { imagesInterceptor } from "./uploads/images.interceptor";
import { ProductsService } from "./products.service";
import { ParseIdPipe } from "./common/pipes/parse-id.pipe";
import {
  CreateProductDto,
  UpdateProductDto,
  QueryProductsDto,
  ReorderImagesDto,
  BulkProductsDto,
} from "./products.dto";

@Public()
@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() list(@Query() q: QueryProductsDto) {
    return this.products.list(q);
  }
  @Get("brands") brands() {
    return this.products.brands();
  }
  @Get("featured") featured() {
    return this.products.list(
      Object.assign(new QueryProductsDto(), { featured: true, pageSize: 6 }),
    );
  }
  @Get('sale') sale() {
    return this.products.saleSelection();
  }
  @Get(":id") one(@Param("id", ParseIdPipe) id: number) {
    return this.products.one(id);
  }
}
@Controller("admin/products")
export class AdminProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() list(@Query() q: QueryProductsDto) {
    return this.products.list(q, true);
  }
  @Get(":id") one(@Param("id", ParseIdPipe) id: number) {
    return this.products.one(id, true);
  }
  @Post() create(@Body() dto: CreateProductDto) {
    return this.products.create(dto);
  }
  @Patch('bulk') bulk(@Body() dto: BulkProductsDto) {
    return this.products.bulk(dto);
  }
  @Patch(":id") update(
    @Param("id", ParseIdPipe) id: number,
    @Body() dto: UpdateProductDto,
  ) {
    return this.products.update(id, dto);
  }
  @Delete(":id") remove(@Param("id", ParseIdPipe) id: number) {
    return this.products.update(id, { isActive: false });
  }
  @Post(":id/images")
  @UseInterceptors(imagesInterceptor())
  upload(
    @Param("id", ParseIdPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.products.upload(id, files);
  }
  @Delete(":id/images/:imageId") deleteImage(
    @Param("id", ParseIdPipe) id: number,
    @Param("imageId", ParseIdPipe) imageId: number,
  ) {
    return this.products.deleteImage(id, imageId);
  }
  @Patch(":id/images/reorder") reorder(
    @Param("id", ParseIdPipe) id: number,
    @Body() dto: ReorderImagesDto,
  ) {
    return this.products.reorder(id, dto.imageIds);
  }
}
