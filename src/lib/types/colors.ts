export type ColorDto = {
  Id: string;
  Slug: string;
  Name: string;
  Hex: string;
  IsDefault: boolean;
};

export type ColorOption = {
  id: string;
  slug: string;
  name: string;
  hex: string;
  isDefault: boolean;
};

export function colorDtoToOption(dto: ColorDto): ColorOption {
  return {
    id: dto.Id,
    slug: dto.Slug,
    name: dto.Name,
    hex: dto.Hex,
    isDefault: dto.IsDefault,
  };
}
