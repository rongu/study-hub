import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export const CATEGORY_COLORS = [
  'blue',
  'green',
  'purple',
  'red',
  'yellow',
  'indigo',
  'pink',
  'orange',
] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nameVi: string;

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
