export type NoteDto = {
  Id: string;
  UserId: string;
  Title: string;
  Body: string;
  CreatedAt: string;
  UpdatedAt?: string | null;
  ExpiresAt?: string | null;
};

export type Note = {
  id: string;
  userId: string;
  title: string;
  body: string;
  createdAt: Date;
  updatedAt?: Date;
  expiresAt?: Date;
};

export function noteDtoToNote(dto: NoteDto): Note {
  const createdAt = new Date(dto.CreatedAt);
  const updatedAt = dto.UpdatedAt ? new Date(dto.UpdatedAt) : undefined;
  const expiresAt = dto.ExpiresAt ? new Date(dto.ExpiresAt) : undefined;

  return {
    id: dto.Id,
    userId: dto.UserId,
    title: dto.Title,
    body: dto.Body,
    createdAt,
    updatedAt,
    expiresAt,
  };
}
