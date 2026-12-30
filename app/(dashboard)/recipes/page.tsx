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
  Select,
  Text,
} from '@/components/common';
import RecipeLabelBadges from '@/components/recipes/RecipeLabelBadges';
import TagPicker from '@/components/recipes/TagPicker';
import { useRecipeLabels } from '@/hooks/useRecipeLabels';
import { getUserContext } from '@/lib/auth';
import { listRecipes } from '@/lib/api/recipes';
import type { RecipeSummary } from '@/types/recipe';

export default function RecipesPage() {
  const router = useRouter();
  const [recipes, setRecipes] = useState<RecipeSummary[] | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [familyId, setFamilyId] = useState<string>();
  const { labels, error: labelsError } = useRecipeLabels(familyId);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagIds, setTagIds] = useState<string[]>([]);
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
        setFamilyId(user.familyId);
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
  const found = recipes.filter(
    (recipe) =>
      words.every((word) => recipe.title.toLowerCase().includes(word)) &&
      (!categoryId || recipe.categoryId === categoryId) &&
      tagIds.every((tagId) => recipe.tagIds.includes(tagId))
  );
  // Only offer filters that would find something
  const categories = (labels?.categories ?? []).filter(({ labelId }) =>
    recipes.some((recipe) => recipe.categoryId === labelId)
  );
  const tags = (labels?.tags ?? []).filter(({ labelId }) =>
    recipes.some((recipe) => recipe.tagIds.includes(labelId))
  );
  const clearFilters = (): void => {
    setSearch('');
    setCategoryId('');
    setTagIds([]);
  };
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
          {labelsError && <Alert severity="warning">{labelsError}</Alert>}
          <div className="flex flex-col gap-4 md:flex-row">
            <Input
              label="Search"
              type="text"
              wrapperClassName="md:max-w-md"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {categories.length > 0 && (
              <Select
                label="Category"
                wrapperClassName="md:max-w-xs"
                value={categoryId}
                onChange={setCategoryId}
                options={[
                  { value: '', label: 'All categories' },
                  ...categories.map(({ labelId, name }) => ({ value: labelId, label: name })),
                ]}
              />
            )}
          </div>
          {tags.length > 0 && (
            <TagPicker legend="Tags" tags={tags} selected={tagIds} onChange={setTagIds} />
          )}
          {found.length === 0 && (
            <div className="space-y-3">
              <Text variant="body" color="secondary">
                No recipes match.
              </Text>
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear search and filters
              </Button>
            </div>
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
                  <RecipeLabelBadges recipe={recipe} labels={labels} />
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
