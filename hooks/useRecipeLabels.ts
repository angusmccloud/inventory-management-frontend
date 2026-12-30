import { useCallback, useEffect, useState } from 'react';
import { listRecipeLabels } from '@/lib/api/recipes';
import type { RecipeLabels } from '@/types/recipe';

export interface UseRecipeLabelsResult {
  labels: RecipeLabels | null;
  error: string | null;
  reload: () => Promise<void>;
}

/** Loads a family's recipe categories and tags. Waits while the family is not known yet. */
export function useRecipeLabels(familyId: string | undefined): UseRecipeLabelsResult {
  const [labels, setLabels] = useState<RecipeLabels | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async (): Promise<void> => {
    if (!familyId) return;
    try {
      setLabels(await listRecipeLabels(familyId));
      setError(null);
    } catch {
      setError("We couldn't load your recipe categories and tags. Reload the page to try again.");
    }
  }, [familyId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the request
    void reload();
  }, [reload]);

  return { labels, error, reload };
}
