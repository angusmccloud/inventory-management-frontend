/**
 * Recipes API Client
 * Feature: 018-recipes
 */

import { apiClient } from '../api-client';
import type {
  ImportedRecipe,
  Recipe,
  RecipeInput,
  RecipeLabel,
  RecipeLabelKind,
  RecipeLabels,
  RecipeSummary,
  ShoppingResult,
  ShoppingReview,
} from '@/types/recipe';

const base = (familyId: string): string => `/families/${familyId}/recipes`;
const one = (familyId: string, recipeId: string): string =>
  `${base(familyId)}/${encodeURIComponent(recipeId)}`;

export const listRecipes = async (familyId: string): Promise<RecipeSummary[]> => {
  const result = await apiClient.get<{ recipes: RecipeSummary[] }>(base(familyId));
  return result.recipes ?? [];
};

export const getRecipe = (familyId: string, recipeId: string): Promise<Recipe> =>
  apiClient.get<Recipe>(one(familyId, recipeId));

export const createRecipe = (familyId: string, content: RecipeInput): Promise<Recipe> =>
  apiClient.post<Recipe>(base(familyId), content);

/** Reads pasted text into a recipe to check. Returns null when it has no recipe. */
export const importRecipe = async (
  familyId: string,
  text: string
): Promise<ImportedRecipe | null> => {
  const result = await apiClient.post<{ recipe: ImportedRecipe | null }>(
    `${base(familyId)}/import`,
    { text }
  );
  return result.recipe;
};

export const updateRecipe = (
  familyId: string,
  recipeId: string,
  version: number,
  content: RecipeInput
): Promise<Recipe> => apiClient.put<Recipe>(one(familyId, recipeId), { ...content, version });

export const deleteRecipe = (familyId: string, recipeId: string): Promise<void> =>
  apiClient.delete<void>(one(familyId, recipeId));

/** Turns on sharing, or returns the link that already exists. */
export const shareRecipe = async (familyId: string, recipeId: string): Promise<string> => {
  const result = await apiClient.post<{ shareId: string }>(`${one(familyId, recipeId)}/share`);
  return result.shareId;
};

export const stopSharingRecipe = (familyId: string, recipeId: string): Promise<void> =>
  apiClient.delete<void>(`${one(familyId, recipeId)}/share`);

export const reviewRecipeShopping = (
  familyId: string,
  recipeId: string,
  scale: number
): Promise<ShoppingReview> =>
  apiClient.get<ShoppingReview>(`${one(familyId, recipeId)}/shopping?scale=${scale}`);

export const addRecipeToShopping = (
  familyId: string,
  recipeId: string,
  request: { scale: number; recipeVersion: number; requestId: string; keys: string[] }
): Promise<ShoppingResult> =>
  apiClient.post<ShoppingResult>(`${one(familyId, recipeId)}/shopping`, request);

const labels = (familyId: string): string => `/families/${familyId}/recipe-labels`;

export const listRecipeLabels = (familyId: string): Promise<RecipeLabels> =>
  apiClient.get<RecipeLabels>(labels(familyId));

export const createRecipeLabel = (
  familyId: string,
  kind: RecipeLabelKind,
  name: string
): Promise<RecipeLabel> => apiClient.post<RecipeLabel>(labels(familyId), { kind, name });

export const renameRecipeLabel = (
  familyId: string,
  labelId: string,
  name: string
): Promise<RecipeLabel> =>
  apiClient.put<RecipeLabel>(`${labels(familyId)}/${encodeURIComponent(labelId)}`, { name });

export const deleteRecipeLabel = (familyId: string, labelId: string): Promise<void> =>
  apiClient.delete<void>(`${labels(familyId)}/${encodeURIComponent(labelId)}`);
