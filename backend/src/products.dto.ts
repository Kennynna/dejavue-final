import { Transform, Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
  ArrayMaxSize,
  ArrayUnique,
  ValidateIf,
} from "class-validator";
import { PartialType } from "@nestjs/mapped-types";

export class CreateProductDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  name!: string;
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  brand!: string;
  @IsInt() @Min(0) @Max(2147483647) price!: number;
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsInt() @Min(1) @Max(2147483647)
  salePrice?: number | null;
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isNew?: boolean;
  @IsInt() @Min(1) @Max(100000) volumeMl!: number;
  @IsIn(["male", "female", "unisex"]) gender!: string;
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(5)
  rating?: number;
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(20000)
  description?: string;
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  featured?: boolean;
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
export class UpdateProductDto extends PartialType(CreateProductDto, {
  skipNullProperties: false,
}) {}

const array = ({ value }: { value: unknown }) =>
  Array.isArray(value) ? value : [value];
export class QueryProductsDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  page = 1;
  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 16;
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(array)
  @IsArray()
  @ArrayMaxSize(3)
  @IsIn(["male", "female", "unisex"], { each: true })
  genders?: string[];
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(array)
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(255, { each: true })
  brands?: string[];
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(["all", "30", "50", "75", "100+"])
  volume?: string;
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(["default", "price-asc", "price-desc", "rating", "name"])
  sortBy?: string;
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value)
  @IsBoolean()
  sale?: boolean;
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value)
  @IsBoolean()
  new?: boolean;
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MaxLength(255)
  search?: string;
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    value === "true" ? true : value === "false" ? false : value,
  )
  @IsBoolean()
  featured?: boolean;
}
export class ReorderImagesDto {
  @IsArray()
  @ArrayMaxSize(3)
  @ArrayUnique()
  @IsInt({ each: true })
  imageIds!: number[];
}
