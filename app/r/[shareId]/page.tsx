/**
 * Shared Recipe Page
 * Feature: 018-recipes
 *
 * Open to anyone who has the link.
 */

import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SharedRecipe from '@/components/recipes/SharedRecipe';
import type { RecipeContent } from '@/types/recipe';

interface SharedRecipePageProps {
  params: Promise<{ shareId: string }>;
}

const API_BASE_URL = (process.env['NEXT_PUBLIC_API_URL'] || 'http://localhost:3001').replace(
  /\/$/,
  ''
);

/** Null when the link is unknown or turned off. Always fresh, so turning a link off is immediate. */
const loadRecipe = cache(async (shareId: string): Promise<RecipeContent | null> => {
  if (!/^[0-9A-Za-z]{22}$/.test(shareId)) return null;
  const response = await fetch(`${API_BASE_URL}/r/${shareId}`, { cache: 'no-store' });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Shared recipe request failed: ${response.status}`);
  const body = (await response.json()) as { data: RecipeContent };
  return body.data;
});

export async function generateMetadata({ params }: SharedRecipePageProps): Promise<Metadata> {
  const { shareId } = await params;
  const recipe = await loadRecipe(shareId);
  const title = recipe?.title ?? 'Recipe not available';
  const description = recipe?.description ?? 'A recipe shared from Inventory HQ.';
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { type: 'article', title, description, images: ['/og-image.png'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
  };
}

export default async function SharedRecipePage({ params }: SharedRecipePageProps) {
  const { shareId } = await params;
  const recipe = await loadRecipe(shareId);
  if (!recipe) notFound();
  return <SharedRecipe recipe={recipe} />;
}
