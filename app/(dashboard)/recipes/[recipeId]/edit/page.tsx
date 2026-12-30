/**
 * Edit Recipe Page
 * Feature: 018-recipes
 */

'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, PageContainer, PageHeader, PageLoading } from '@/components/common';
import RecipeForm from '@/components/recipes/RecipeForm';
import { useRecipe } from '@/hooks/useRecipe';
import { updateRecipe } from '@/lib/api/recipes';
import { toRecipeDraft } from '@/lib/quantity';

export default function EditRecipePage({ params }: { params: Promise<{ recipeId: string }> }) {
  const { recipeId } = use(params);
  const router = useRouter();
  const { recipe, isAdmin, error } = useRecipe(recipeId);
  const back = (): void => router.replace(`/recipes/${recipeId}`);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!recipe) return <PageLoading message="Loading recipe..." fullHeight={false} />;
  if (!isAdmin) return <Alert severity="info">Only family admins can edit recipes.</Alert>;

  return (
    <PageContainer>
      <PageHeader title="Edit recipe" />
      <RecipeForm
        initial={toRecipeDraft(recipe)}
        submitLabel="Save changes"
        onCancel={back}
        onSubmit={async (content) => {
          await updateRecipe(recipe.familyId, recipeId, recipe.version, content);
          back();
        }}
      />
    </PageContainer>
  );
}
