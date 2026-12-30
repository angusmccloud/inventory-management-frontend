/**
 * Add Recipe Page
 * Feature: 018-recipes
 */

'use client';

import { useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, PageContainer, PageHeader } from '@/components/common';
import RecipeForm from '@/components/recipes/RecipeForm';
import { getUserContext } from '@/lib/auth';
import { createRecipe } from '@/lib/api/recipes';

const subscribe = (): (() => void) => () => undefined;
const readRole = (): string => getUserContext()?.role ?? 'none';

export default function NewRecipePage() {
  const router = useRouter();
  // The sign-in is only readable in the browser, so the server renders nothing
  const role = useSyncExternalStore(subscribe, readRole, () => null);

  if (!role) return null;
  if (role !== 'admin') {
    return <Alert severity="info">Only family admins can add recipes.</Alert>;
  }

  return (
    <PageContainer>
      <PageHeader title="Add recipe" />
      <RecipeForm
        submitLabel="Save recipe"
        onCancel={() => router.push('/recipes')}
        onSubmit={async (content) => {
          const familyId = getUserContext()?.familyId;
          if (!familyId) throw new Error('Please sign in again to save this recipe.');
          const recipe = await createRecipe(familyId, content);
          router.replace(`/recipes/${recipe.recipeId}`);
        }}
      />
    </PageContainer>
  );
}
