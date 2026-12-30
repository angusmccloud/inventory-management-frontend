/**
 * RecipeLabelBadges Component
 * Feature: 018-recipes
 *
 * Shows a recipe's category and tags by name.
 */

import { Badge } from '@/components/common';
import type { RecipeLabels } from '@/types/recipe';

interface RecipeLabelBadgesProps {
  recipe: { categoryId: string | null; tagIds: string[] };
  labels: RecipeLabels | null;
}

export default function RecipeLabelBadges({ recipe, labels }: RecipeLabelBadgesProps) {
  // A deleted category or tag has no name to show, so it is left out
  const category = labels?.categories.find(({ labelId }) => labelId === recipe.categoryId);
  const tags = labels?.tags.filter(({ labelId }) => recipe.tagIds.includes(labelId)) ?? [];
  if (!category && tags.length === 0) return null;

  return (
    <ul aria-label="Category and tags" className="mt-2 flex flex-wrap gap-1.5">
      {category && (
        <li>
          <Badge variant="primary" size="sm" className="whitespace-normal break-all">
            {category.name}
          </Badge>
        </li>
      )}
      {tags.map(({ labelId, name }) => (
        <li key={labelId}>
          <Badge size="sm" className="whitespace-normal break-all">
            {name}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
