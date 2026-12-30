/**
 * Add Recipe Page
 * Feature: 018-recipes
 */

'use client';

import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, PageContainer, PageHeader } from '@/components/common';
import ImportRecipe from '@/components/recipes/ImportRecipe';
import RecipeForm from '@/components/recipes/RecipeForm';
import { useRecipeLabels } from '@/hooks/useRecipeLabels';
import { getUserContext } from '@/lib/auth';
import { createRecipe } from '@/lib/api/recipes';
import type { ImportedRecipe } from '@/types/recipe';

const subscribe = (): (() => void) => () => undefined;
const readRole = (): string => getUserContext()?.role ?? 'none';
const readFamilyId = (): string | undefined => getUserContext()?.familyId;

export default function NewRecipePage() {
  const router = useRouter();
  // The sign-in is only readable in the browser, so the server renders nothing
  const [imported, setImported] = useState<ImportedRecipe[]>([]);
  const role = useSyncExternalStore(subscribe, readRole, () => null);
  const familyId = useSyncExternalStore(subscribe, readFamilyId, () => undefined);
  const { labels, error: labelsError } = useRecipeLabels(familyId);

  if (!role) return null;
  if (role !== 'admin') {
    return <Alert severity="info">Only family admins can add recipes.</Alert>;
  }

  return (
    <PageContainer>
      <PageHeader title="Add recipe" />
      <div className="mb-6">
        <ImportRecipe
          familyId={familyId ?? ''}
          onImport={(recipe) => setImported((current) => [...current, recipe])}
        />
      </div>
      <RecipeForm
        // A new key starts the form again with what was just imported
        key={imported.length}
        initial={imported.at(-1)}
        labels={labels}
        labelsError={labelsError}
        submitLabel="Save recipe"
        onCancel={() => router.push('/recipes')}
        onSubmit={async (content) => {
          if (!familyId) throw new Error('Please sign in again to save this recipe.');
          const recipe = await createRecipe(familyId, content);
          router.replace(`/recipes/${recipe.recipeId}`);
        }}
      />
    </PageContainer>
  );
}
