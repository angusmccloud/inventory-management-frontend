/**
 * SharedRecipe Component
 * Feature: 018-recipes
 *
 * A recipe opened from a share link. Anyone can read and scale it.
 */

'use client';

import { useState } from 'react';
import type { RecipeContent } from '@/types/recipe';
import RecipeView from './RecipeView';

export default function SharedRecipe({ recipe }: { recipe: RecipeContent }) {
  const [scale, setScale] = useState(1);
  return <RecipeView recipe={recipe} scale={scale} onScaleChange={setScale} />;
}
