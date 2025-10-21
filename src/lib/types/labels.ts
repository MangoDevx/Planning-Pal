export type LabelDto = {
  Id: string;
  UserId: string;
  Name: string;
  ColorId?: string | null;
  ColorSlug?: string | null;
  ColorName?: string | null;
  ColorHex?: string | null;
};

export type Label = {
  id: string;
  userId: string;
  name: string;
  colorId?: string;
  colorSlug?: string;
  colorName?: string;
  colorHex?: string;
};

export function labelDtoToLabel(dto: LabelDto): Label {
  return {
    id: dto.Id,
    userId: dto.UserId,
    name: dto.Name,
    colorId: dto.ColorId ?? undefined,
    colorSlug: dto.ColorSlug ?? undefined,
    colorName: dto.ColorName ?? undefined,
    colorHex: dto.ColorHex ?? undefined,
  };
}
