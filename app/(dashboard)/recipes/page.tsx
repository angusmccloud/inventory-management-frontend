/**
 * Recipes Page
 * Feature: 018-recipes
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import NextLink from 'next/link';
import { BookOpenIcon } from '@heroicons/react/24/outline';
import {
  Alert,
  Button,
  EmptyState,
  Input,
  PageContainer,
  PageHeader,
  PageLoading,
  Text,
} from '@/components/common';
import { getUserContext } from '@/lib/auth';
import { listRecipes } from '@/lib/api/recipes';
import type { RecipeSummary } from '@/types/recipe';

export default function RecipesPage() {
  const router = useRouter();
  const [recipes, setRecipes] = useState<RecipeSummary[] | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const user = getUserContext();
    if (!user?.familyId) {
      router.push('/dashboard');
      return;
    }
    listRecipes(user.familyId)
      .then((loaded) => {
        setIsAdmin(user.role === 'admin');
        setRecipes(loaded);
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Failed to load recipes')
      );
    // Load once. The router object is not stable in every environment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!recipes) return <PageLoading message="Loading recipes..." fullHeight={false} />;

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = recipes.filter((recipe) =>
    words.every((word) => recipe.title.toLowerCase().includes(word))
  );
  const addRecipe = (): void => router.push('/recipes/new');

  return (
    <PageContainer>
      <PageHeader
        title="Recipes"
        mobileVertical
        action={isAdmin ? <Button onClick={addRecipe}>Add recipe</Button> : undefined}
      />
      {recipes.length === 0 ? (
        <EmptyState
          icon={<BookOpenIcon />}
          title="No recipes yet"
          description={
            isAdmin
              ? 'Add one to scale it, share it and shop for it.'
              : 'An admin in your family can add recipes.'
          }
          action={isAdmin ? { label: 'Add recipe', onClick: addRecipe } : undefined}
        />
      ) : (
        <div className="space-y-6">
          <Input
            label="Search"
            type="text"
            wrapperClassName="max-w-md"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {found.length === 0 && (
            <Text variant="body" color="secondary">
              No recipes match &ldquo;{search.trim()}&rdquo;.
            </Text>
          )}
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {found.map((recipe) => (
              <li key={recipe.recipeId}>
                <NextLink
                  href={`/recipes/${recipe.recipeId}`}
                  className="block h-full rounded-lg border border-border bg-surface p-4 shadow-sm transition-colors hover:bg-surface-elevated focus:outline-none focus:ring-2 focus:ring-border-focus"
                >
                  <Text as="h2" variant="h4" className="break-words text-text-default">
                    {recipe.title}
                  </Text>
                  {recipe.servings && (
                    <Text variant="bodySmall" color="secondary" className="mt-1">
                      Serves {recipe.servings}
                    </Text>
                  )}
                  {recipe.description && (
                    <Text variant="bodySmall" color="secondary" className="mt-2 line-clamp-2">
                      {recipe.description}
                    </Text>
                  )}
                </NextLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </PageContainer>
  );
}
