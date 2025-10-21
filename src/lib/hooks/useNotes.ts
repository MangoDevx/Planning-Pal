import { useCallback, useEffect, useMemo, useState } from "react";
import { createNote, deleteNote, fetchNotes, updateNote } from "@/lib/api/notes";
import { noteDtoToNote, type Note } from "@/lib/types/notes";

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>();
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);

    fetchNotes()
      .then((response) => {
        if (!active) return;
        setNotes(
          response
            .map((dto) => noteDtoToNote(dto))
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        );
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
        setNotes([]);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [nonce]);

  const refresh = useCallback(() => {
    setNonce((n) => n + 1);
  }, []);

  const handleCreate = useCallback(async (payload: { title: string; body: string; expiresAt?: Date | null; colorId?: string | null }) => {
    const dto = await createNote(payload);
    setNotes((prev) =>
      [noteDtoToNote(dto), ...prev].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    );
  }, []);

  const handleUpdate = useCallback(
    async (
      id: string,
      payload: { title: string; body: string; expiresAt?: Date | null; colorId?: string | null; removeColor?: boolean }
    ) => {
      const dto = await updateNote(id, payload);
      setNotes((prev) =>
        prev
          .map((note) => (note.id === id ? noteDtoToNote(dto) : note))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      );
    },
    []
  );

  const handleDelete = useCallback(async (id: string) => {
    await deleteNote(id);
    setNotes((prev) => prev.filter((note) => note.id !== id));
  }, []);

  const activeNotes = useMemo(
    () => notes.filter((note) => !note.expiresAt || note.expiresAt.getTime() > Date.now()),
    [notes]
  );

  return {
    notes,
    activeNotes,
    isLoading,
    error,
    refresh,
    createNote: handleCreate,
    updateNote: handleUpdate,
    deleteNote: handleDelete,
  };
}
