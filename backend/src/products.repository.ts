import { CreateProductDto, UpdateProductDto, QueryProductsDto } from "./products.dto";
import { ProductResponseDto } from "./products.response";

export type ProductsPage = {
  data: ProductResponseDto[];
  meta: { pagination: { page: number; pageSize: number; pageCount: number; total: number } };
};

// An abstract class is both the contract and the runtime injection token.
export abstract class ProductsRepository {
  abstract list(query: QueryProductsDto, admin?: boolean, random?: boolean): Promise<ProductsPage>;
  abstract one(id: number, admin?: boolean): Promise<ProductResponseDto>;
  abstract brands(): Promise<{ data: string[] }>;
  abstract create(dto: CreateProductDto): Promise<ProductResponseDto>;
  abstract update(id: number, dto: UpdateProductDto): Promise<ProductResponseDto>;
  abstract addImages(id: number, prepare: (count: number) => Promise<string[]>): Promise<void>;
  abstract deleteImage(id: number, imageId: number): Promise<{ url: string; shared: boolean }>;
  abstract reorder(id: number, imageIds: number[]): Promise<ProductResponseDto>;
}
