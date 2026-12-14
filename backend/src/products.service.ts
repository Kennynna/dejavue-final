import { BadRequestException, Injectable } from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { ProductsRepository } from "./products.repository";
import { ProductResponseDto } from "./products.response";
import { CreateProductDto, UpdateProductDto, QueryProductsDto, BulkProductsDto } from "./products.dto";
import { UploadsService } from "./uploads/uploads.service";

const serialize = (product: ProductResponseDto) =>
  plainToInstance(ProductResponseDto, product, { excludeExtraneousValues: true });

@Injectable()
export class ProductsService {
  constructor(
    private readonly repository: ProductsRepository,
    private readonly uploads: UploadsService,
  ) {}

  async list(query: QueryProductsDto, admin = false) {
    const result = await this.repository.list(query, admin);
    return { ...result, data: result.data.map(serialize) };
  }
  async one(id: number, admin = false) {
    return serialize(await this.repository.one(id, admin));
  }
  async saleSelection() {
    const query = Object.assign(new QueryProductsDto(), { sale: true, pageSize: 6 });
    const result = await this.repository.list(query, false, true);
    return { ...result, data: result.data.map(serialize) };
  }
  brands() { return this.repository.brands(); }
  async create(dto: CreateProductDto) {
    return serialize(await this.repository.create(dto));
  }
  async update(id: number, dto: UpdateProductDto) {
    return serialize(await this.repository.update(id, dto));
  }
  bulk(dto: BulkProductsDto) {
    if (dto.action === 'discount' ? dto.percent === undefined : dto.percent !== undefined) {
      throw new BadRequestException('Процент обязателен только для действия «Установить скидку».');
    }
    return this.repository.bulk(dto);
  }
  async upload(id: number, files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException("Выберите фотографии");
    let saved: string[] = [];
    try {
      // Lock the product before counting and inserting images.
      await this.repository.addImages(id, async (count) => {
        saved = await this.uploads.saveImages("products", files, count);
        return saved;
      });
    } catch (error) {
      await this.uploads.removeFiles(saved);
      throw error;
    }
    return this.one(id, true);
  }
  async deleteImage(id: number, imageId: number) {
    const { url, shared } = await this.repository.deleteImage(id, imageId);
    if (!shared) await this.uploads.removeFile(url);
    return this.one(id, true);
  }
  async reorder(id: number, imageIds: number[]) {
    return serialize(await this.repository.reorder(id, imageIds));
  }
}
