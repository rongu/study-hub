import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { CATEGORY_COLORS, CategoryColor } from './create-category.dto';

export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nameVi?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  nameJa?: string;

  @IsOptional()
  @IsIn(CATEGORY_COLORS as unknown as string[])
  color?: CategoryColor;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  emoji?: string;

  @IsOptional()
  @IsString()
  descriptionVi?: string;

  @IsOptional()
  @IsString()
  descriptionJa?: string;
}
