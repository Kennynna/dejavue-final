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
  ValidateNested,
  IsDefined,
  IsObject,
  ArrayMinSize,
} from "class-validator";
import { PartialType } from "@nestjs/mapped-types";
import { PRODUCT_TYPES, type ProductType, LONGEVITY_LEVELS, MAX_NOTE_LENGTH, MAX_NOTES_PER_TIER, type Longevity } from './domain/product-profile';
import { BULK_PRODUCT_ACTIONS, MAX_BULK_PRODUCTS, type BulkProductAction } from './domain/product-bulk';

const trimNotes = ({ value }: { value: unknown }) => Array.isArray(value)
  ? value.map(note => typeof note === 'string' ? note.trim() : note) : value;
const noteIdentity = (note: unknown) => typeof note === 'string' ? note.trim().toLowerCase() : note;

export class FragranceNotesDto {
  @Transform(trimNotes) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(MAX_NOTES_PER_TIER) @ArrayUnique(noteIdentity)
  @IsString({ each: true }) @IsNotEmpty({ each: true }) @MaxLength(MAX_NOTE_LENGTH, { each: true })
  top!: string[];
  @Transform(trimNotes) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(MAX_NOTES_PER_TIER) @ArrayUnique(noteIdentity)
  @IsString({ each: true }) @IsNotEmpty({ each: true }) @MaxLength(MAX_NOTE_LENGTH, { each: true })
  heart!: string[];
  @Transform(trimNotes) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(MAX_NOTES_PER_TIER) @ArrayUnique(noteIdentity)
  @IsString({ each: true }) @IsNotEmpty({ each: true }) @MaxLength(MAX_NOTE_LENGTH, { each: true })
  base!: string[];
}

export class CreateProductDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(PRODUCT_TYPES)
  productType?: ProductType;
  @IsDefined() @IsObject() @ValidateNested() @Type(() => FragranceNotesDto)
  notes!: FragranceNotesDto;
  @IsIn(LONGEVITY_LEVELS)
  longevity!: Longevity;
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

export class BulkProductsDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(MAX_BULK_PRODUCTS) @ArrayUnique()
  @IsInt({ each: true }) @Min(1, { each: true }) @Max(2147483647, { each: true })
  ids!: number[];
  @IsIn(BULK_PRODUCT_ACTIONS)
  action!: BulkProductAction;
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt() @Min(1) @Max(99)
  percent?: number;
}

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
