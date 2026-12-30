/**
 * ShopRecipeModal Component
 * Feature: 018-recipes
 *
 * Lists a recipe's ingredients, all checked, to add to the shopping list.
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Checkbox, LoadingSpinner, Modal, Text } from '@/components/common';
import { useSnackbar } from '@/contexts/SnackbarContext';
import { ApiClientError } from '@/lib/api-client';
import { addRecipeToShopping, reviewRecipeShopping } from '@/lib/api/recipes';
import { formatAmounts } from '@/lib/quantity';
import type { Recipe, ShoppingReview, ShoppingReviewRow } from '@/types/recipe';

interface ShopRecipeModalProps {
  recipe: Recipe;
  scale: number;
  onClose: () => void;
}

const onListText = (row: ShoppingReviewRow): string => {
  const amounts = formatAmounts(row.onList?.amounts ?? []);
  return amounts ? `${amounts} on list` : 'On list';
};

export default function ShopRecipeModal({ recipe, scale, onClose }: ShopRecipeModalProps) {
  const { showSnackbar } = useSnackbar();
  const { familyId, recipeId } = recipe;
  const [review, setReview] = useState<ShoppingReview | null>(null);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [needsReload, setNeedsReload] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Kept across retries so that nothing is added twice
  const requestId = useRef('');

  useEffect(() => {
    let isCurrent = true;
    const load = async (): Promise<void> => {
      try {
        const loaded = await reviewRecipeShopping(familyId, recipeId, scale);
        if (!isCurrent) return;
        requestId.current = crypto.randomUUID();
        setReview(loaded);
        setChosen(new Set(loaded.rows.map((row) => row.key)));
      } catch (err) {
        if (!isCurrent) return;
        setError(err instanceof Error ? err.message : 'Failed to load ingredients');
        setNeedsReload(true);
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [familyId, recipeId, scale, attempt]);

  const reload = (): void => {
    setReview(null);
    setError(null);
    setNeedsReload(false);
    setAttempt((current) => current + 1);
  };

  const toggle = (key: string, isChecked: boolean): void => {
    setChosen((current) => {
      const next = new Set(current);
      if (isChecked) next.add(key);
      else next.delete(key);
      return next;
    });
  };

  const handleAdd = async (): Promise<void> => {
    if (!review) return;
    setIsSaving(true);
    setError(null);
    try {
      const result = await addRecipeToShopping(familyId, recipeId, {
        scale,
        recipeVersion: review.recipeVersion,
        requestId: requestId.current,
        keys: [...chosen],
      });
      if (result.failed.length > 0) {
        // Leave only the ones that still need adding
        const failed = new Set(result.failed);
        setReview({ ...review, rows: review.rows.filter((row) => failed.has(row.key)) });
        setChosen(failed);
        setError(
          `${result.added.length} added. These could not be added, so please try them again.`
        );
        return;
      }
      showSnackbar({
        variant: 'success',
        text: `${result.added.length} ${result.added.length === 1 ? 'ingredient' : 'ingredients'} added to your shopping list`,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add ingredients');
      setNeedsReload(err instanceof ApiClientError && err.statusCode === 409);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Add to shopping list" closeOnBackdrop={!isSaving}>
      <div className="space-y-4">
        {error && <Alert severity="error">{error}</Alert>}
        {!review && !error && (
          <div className="flex justify-center py-8">
            <LoadingSpinner size="lg" />
          </div>
        )}
        {review && (
          <>
            <Text variant="body" color="secondary">
              Uncheck anything you don&apos;t need.
            </Text>
            <ul className="divide-y divide-border">
              {review.rows.map((row) => (
                <li key={row.key} className="flex flex-wrap items-center gap-2 py-2.5">
                  <Checkbox
                    className="min-w-0 flex-1 break-words"
                    label={[formatAmounts(row.amounts), row.name].filter(Boolean).join(' ')}
                    checked={chosen.has(row.key)}
                    disabled={isSaving}
                    onChange={(isChecked) => toggle(row.key, isChecked)}
                  />
                  {row.onList && (
                    <Badge variant="info" size="sm">
                      {onListText(row)}
                    </Badge>
                  )}
                  {row.inInventory && (
                    <Badge variant="success" size="sm">
                      In inventory
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          {needsReload ? (
            <Button onClick={reload}>Reload ingredients</Button>
          ) : (
            <Button
              onClick={() => void handleAdd()}
              disabled={!review || chosen.size === 0}
              loading={isSaving}
            >
              {chosen.size > 0 ? `Add ${chosen.size} to list` : 'Add to list'}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
