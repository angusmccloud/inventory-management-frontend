/**
 * Recipe types
 * Feature: 018-recipes
 */

export interface RecipeAmount {
  quantity: number;
  /** Upper end of a range such as "2-3" */
  quantityMax: number | null;
  unit: string | null;
}

export interface RecipeIngredient {
  name: string;
  amounts: RecipeAmount[];
  note: string | null;
  group: string | null;
}

export interface RecipeStep {
  heading: string | null;
  text: string;
}

export interface RecipeContent {
  title: string;
  description: string | null;
  servings: number | null;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
}

export type RecipeLabelKind = 'category' | 'tag';

/** A recipe category or tag. */
export interface RecipeLabel {
  labelId: string;
  name: string;
}

export interface RecipeLabels {
  categories: RecipeLabel[];
  tags: RecipeLabel[];
}

/** What a family saves. Shared links only get RecipeContent. */
export interface RecipeInput extends RecipeContent {
  categoryId: string | null;
  tagIds: string[];
}

export interface Recipe extends RecipeInput {
  recipeId: string;
  familyId: string;
  shareId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface RecipeSummary {
  recipeId: string;
  title: string;
  description: string | null;
  servings: number | null;
  categoryId: string | null;
  tagIds: string[];
  updatedAt: string;
}

export interface ShoppingAmount {
  quantity: number;
  unit: string | null;
}

export interface ShoppingReviewRow {
  key: string;
  name: string;
  amounts: ShoppingAmount[];
  onList: { amounts: ShoppingAmount[] } | null;
  inInventory: boolean;
}

export interface ShoppingReview {
  recipeVersion: number;
  rows: ShoppingReviewRow[];
}

export interface ShoppingResult {
  added: string[];
  failed: string[];
}

/** A recipe as it is typed in the form, with each amount as text such as "1 1/2 cups". */
export interface RecipeDraft {
  title: string | null;
  description?: string | null;
  servings: number | null;
  ingredients: { amount: string; name: string; note: string | null; group: string | null }[];
  steps: RecipeStep[];
  categoryId?: string | null;
  tagIds?: string[];
}

export interface ImportedRecipe extends RecipeDraft {
  titleIsSuggested: boolean;
}
