/**
 * ShareRecipeModal Component
 * Feature: 018-recipes
 *
 * Creates, copies and turns off a recipe's public link.
 */

'use client';

import { useState } from 'react';
import { Alert, Button, Input, Modal, Text } from '@/components/common';
import { shareRecipe, stopSharingRecipe } from '@/lib/api/recipes';
import type { Recipe } from '@/types/recipe';

interface ShareRecipeModalProps {
  recipe: Recipe;
  isAdmin: boolean;
  onChange: (shareId: string | null) => void;
  onClose: () => void;
}

export default function ShareRecipeModal({
  recipe,
  isAdmin,
  onChange,
  onClose,
}: ShareRecipeModalProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [isConfirmingStop, setIsConfirmingStop] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const url = recipe.shareId ? `${window.location.origin}/r/${recipe.shareId}` : '';
  const canUseDeviceShare = typeof navigator.share === 'function';

  const run = async (action: () => Promise<void>): Promise<void> => {
    setIsBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsBusy(false);
    }
  };

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
    } catch {
      setError('Could not copy the link. Select it and copy it yourself.');
    }
  };

  const shareFromDevice = async (): Promise<void> => {
    try {
      await navigator.share({ title: recipe.title, url });
    } catch {
      // The person closed the share sheet
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Share recipe">
      <div className="space-y-4">
        {error && <Alert severity="error">{error}</Alert>}
        <Text variant="body" color="secondary">
          Anyone with the link can see this recipe, even without an account. They can&apos;t see
          anything else about your family, and they always see the latest version.
        </Text>

        {!recipe.shareId ? (
          <Button
            loading={isBusy}
            onClick={() =>
              void run(async () => onChange(await shareRecipe(recipe.familyId, recipe.recipeId)))
            }
          >
            Create link
          </Button>
        ) : (
          <>
            <Input
              label="Link"
              value={url}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
            />
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => void copy()}>{isCopied ? 'Copied' : 'Copy link'}</Button>
              {canUseDeviceShare && (
                <Button variant="secondary" onClick={() => void shareFromDevice()}>
                  Send…
                </Button>
              )}
            </div>
            <span className="sr-only" role="status">
              {isCopied ? 'Link copied' : ''}
            </span>
            {isAdmin && (
              <div className="border-t border-border pt-4">
                {isConfirmingStop ? (
                  <div className="space-y-3">
                    <Text variant="body" className="text-text-default">
                      This link will stop working for good. Sharing again makes a new link.
                    </Text>
                    <div className="flex gap-3">
                      <Button
                        variant="danger"
                        loading={isBusy}
                        onClick={() =>
                          void run(async () => {
                            await stopSharingRecipe(recipe.familyId, recipe.recipeId);
                            setIsConfirmingStop(false);
                            setIsCopied(false);
                            onChange(null);
                          })
                        }
                      >
                        Stop sharing
                      </Button>
                      <Button variant="secondary" onClick={() => setIsConfirmingStop(false)}>
                        Keep link
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button variant="secondary" onClick={() => setIsConfirmingStop(true)}>
                    Turn off link
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
