/**
 * Recipe Page
 * Feature: 018-recipes
 */

'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Link, PageContainer, PageLoading } from '@/components/common';
import Dialog from '@/components/common/Dialog';
import RecipeLabelBadges from '@/components/recipes/RecipeLabelBadges';
import RecipeView from '@/components/recipes/RecipeView';
import ShareRecipeModal from '@/components/recipes/ShareRecipeModal';
import ShopRecipeModal from '@/components/recipes/ShopRecipeModal';
import { useSnackbar } from '@/contexts/SnackbarContext';
import { useRecipe } from '@/hooks/useRecipe';
import { useRecipeLabels } from '@/hooks/useRecipeLabels';
import { deleteRecipe } from '@/lib/api/recipes';

type OpenDialog = 'shop' | 'share' | 'delete' | null;

export default function RecipePage({ params }: { params: Promise<{ recipeId: string }> }) {
  const { recipeId } = use(params);
  const router = useRouter();
  const { showSnackbar } = useSnackbar();
  const { recipe, setRecipe, isAdmin, error } = useRecipe(recipeId);
  const { labels } = useRecipeLabels(recipe?.familyId);
  const [scale, setScale] = useState(1);
  const [open, setOpen] = useState<OpenDialog>(null);

  const back = (
    <Link href="/recipes" className="mb-4 inline-block">
      All recipes
    </Link>
  );

  if (error) {
    return (
      <PageContainer>
        {back}
        <Alert severity="error">{error}</Alert>
      </PageContainer>
    );
  }
  if (!recipe) return <PageLoading message="Loading recipe..." fullHeight={false} />;

  const handleDelete = async (): Promise<void> => {
    setOpen(null);
    try {
      await deleteRecipe(recipe.familyId, recipe.recipeId);
      showSnackbar({ variant: 'success', text: `${recipe.title} deleted` });
      router.push('/recipes');
    } catch (err) {
      showSnackbar({
        variant: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete recipe',
      });
    }
  };

  return (
    <PageContainer>
      {back}
      <RecipeView
        recipe={recipe}
        scale={scale}
        onScaleChange={setScale}
        badges={<RecipeLabelBadges recipe={recipe} labels={labels} />}
        actions={
          <>
            {isAdmin && <Button onClick={() => setOpen('shop')}>Add to shopping list</Button>}
            <Button variant="secondary" onClick={() => setOpen('share')}>
              Share
            </Button>
            {isAdmin && (
              <>
                <Button
                  variant="secondary"
                  onClick={() => router.push(`/recipes/${recipe.recipeId}/edit`)}
                >
                  Edit
                </Button>
                <Button variant="secondary" onClick={() => setOpen('delete')}>
                  Delete
                </Button>
              </>
            )}
          </>
        }
      />
      {open === 'shop' && (
        <ShopRecipeModal recipe={recipe} scale={scale} onClose={() => setOpen(null)} />
      )}
      {open === 'share' && (
        <ShareRecipeModal
          recipe={recipe}
          isAdmin={isAdmin}
          onChange={(shareId) => setRecipe({ ...recipe, shareId })}
          onClose={() => setOpen(null)}
        />
      )}
      <Dialog
        isOpen={open === 'delete'}
        type="error"
        title="Delete recipe"
        message={`Delete ${recipe.title}? ${recipe.shareId ? 'Its shared link will stop working too. ' : ''}This can't be undone.`}
        confirmLabel="Delete"
        onConfirm={() => void handleDelete()}
        onCancel={() => setOpen(null)}
      />
    </PageContainer>
  );
}
