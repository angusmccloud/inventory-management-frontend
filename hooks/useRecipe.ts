import { useEffect, useState } from 'react';
import { getUserContext } from '@/lib/auth';
import { getRecipe } from '@/lib/api/recipes';
import type { Recipe } from '@/types/recipe';

interface UseRecipeResult {
  recipe: Recipe | null;
  setRecipe: (recipe: Recipe) => void;
  isAdmin: boolean;
  error: string | null;
}

/** Loads one of the signed-in family's recipes. */
export function useRecipe(recipeId: string): UseRecipeResult {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    const load = async (): Promise<void> => {
      try {
        const user = getUserContext();
        if (!user?.familyId) throw new Error('Join or create a family to see recipes.');
        const loaded = await getRecipe(user.familyId, recipeId);
        if (!isCurrent) return;
        setIsAdmin(user.role === 'admin');
        setRecipe(loaded);
      } catch (err) {
        if (isCurrent) setError(err instanceof Error ? err.message : 'Failed to load recipe');
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [recipeId]);

  return { recipe, setRecipe, isAdmin, error };
}
