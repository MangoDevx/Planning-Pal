import { useCallback, useEffect, useMemo, useState } from "react";
import { createLabel, deleteLabel, fetchLabels, updateLabel } from "@/lib/api/labels";
import { labelDtoToLabel, type Label } from "@/lib/types/labels";

export function useLabels() {
  const [labels, setLabels] = useState<Label[]>([]);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);

    fetchLabels()
      .then((response) => {
        if (!active) return;
        setLabels(response.map(labelDtoToLabel).sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
        setLabels([]);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [nonce]);

  const refresh = useCallback(() => setNonce((value) => value + 1), []);

  const create = useCallback(async (payload: { name: string; colorId?: string | null }) => {
    const dto = await createLabel(payload);
    setLabels((existing) =>
      [...existing, labelDtoToLabel(dto)].sort((a, b) => a.name.localeCompare(b.name))
    );
    return dto.Id;
  }, []);

  const update = useCallback(
    async (id: string, payload: { name?: string; colorId?: string | null; removeColor?: boolean }) => {
      const dto = await updateLabel(id, payload);
      setLabels((existing) =>
        existing
          .map((label) => (label.id === id ? labelDtoToLabel(dto) : label))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
    },
    []
  );

  const remove = useCallback(async (id: string) => {
    await deleteLabel(id);
    setLabels((existing) =>
      existing.filter((label) => label.id !== id)
    );
  }, []);

  const byId = useMemo(() => new Map(labels.map((label) => [label.id, label])), [labels]);

  return {
    labels,
    labelsById: byId,
    isLoading,
    error,
    refresh,
    createLabel: create,
    updateLabel: update,
    deleteLabel: remove,
  };
}
