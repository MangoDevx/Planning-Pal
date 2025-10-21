import { useEffect, useMemo, useState } from "react";
import { fetchColors } from "@/lib/api/colors";
import { colorDtoToOption, type ColorOption } from "@/lib/types/colors";

export function useColors() {
  const [colors, setColors] = useState<ColorOption[]>([]);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);

    fetchColors()
      .then((response) => {
        if (!active) return;
        setColors(
          response
            .map((dto) => colorDtoToOption(dto))
            .sort((a, b) => {
              if (a.isDefault && !b.isDefault) return -1;
              if (!a.isDefault && b.isDefault) return 1;
              return a.name.localeCompare(b.name);
            })
        );
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
        setColors([]);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const defaultColor = useMemo(() => colors.find((color) => color.isDefault) ?? colors[0], [colors]);

  return { colors, defaultColor, isLoading, error };
}
