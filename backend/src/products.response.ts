import { Expose, Type } from "class-transformer";
import type { Longevity, ProductType } from './domain/product-profile';

class FragranceNotesResponseDto {
  @Expose() top!: string[];
  @Expose() heart!: string[];
  @Expose() base!: string[];
}

export class ProductImageResponseDto {
  @Expose() id!: number;
  @Expose() url!: string;
}

// Preserve the existing storefront/admin API, explicitly allowlisting fields.
export class ProductResponseDto {
  @Expose() productType!: ProductType;
  @Expose() @Type(() => FragranceNotesResponseDto) notes!: FragranceNotesResponseDto;
  @Expose() longevity!: Longevity;
  @Expose() id!: number;
  @Expose() name!: string;
  @Expose() brand!: string;
  @Expose() price!: number;
  @Expose() salePrice!: number | null;
  @Expose() isNew!: boolean;
  @Expose() gender!: string;
  @Expose() volume!: string;
  @Expose() rating!: number;
  @Expose() description!: string;
  @Expose() featured!: boolean;
  @Expose() isActive!: boolean;
  @Expose() images!: string[];
  @Expose() @Type(() => ProductImageResponseDto) imageDetails!: ProductImageResponseDto[];
}
