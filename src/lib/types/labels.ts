export type LabelDto = {
  Id: string;
  UserId: string;
  Name: string;
  ColorId: string;
  ColorSlug: string;
  ColorName: string;
  ColorHex: string;
};

export type Label = {
  id: string;
  userId: string;
  name: string;
  colorId: string;
  colorSlug: string;
  colorName: string;
  colorHex: string;
};

export function labelDtoToLabel(dto: LabelDto): Label {
  return {
    id: dto.Id,
    userId: dto.UserId,
    name: dto.Name,
    colorId: dto.ColorId,
    colorSlug: dto.ColorSlug,
    colorName: dto.ColorName,
    colorHex: dto.ColorHex,
  };
}
