/**
 * RecipeView Component
 * Feature: 018-recipes
 *
 * The recipe as a cook reads it. Used for family members and for shared links.
 */

'use client';

import { Card, Text } from '@/components/common';
import { formatAmounts } from '@/lib/quantity';
import type { RecipeContent } from '@/types/recipe';
import ScaleControl from './ScaleControl';

interface RecipeViewProps {
  recipe: RecipeContent;
  scale: number;
  onScaleChange: (scale: number) => void;
  actions?: React.ReactNode;
  /** Category and tags. Left out on shared links. */
  badges?: React.ReactNode;
}

interface IngredientGroup<T> {
  heading: string | null;
  ingredients: T[];
}

/** Splits ingredients at each change of group, keeping their order. */
export const groupIngredients = <T extends { group: string | null }>(
  ingredients: T[]
): IngredientGroup<T>[] =>
  ingredients.reduce<IngredientGroup<T>[]>((groups, ingredient) => {
    const last = groups.at(-1);
    if (last && last.heading === ingredient.group) {
      last.ingredients.push(ingredient);
    } else {
      groups.push({ heading: ingredient.group, ingredients: [ingredient] });
    }
    return groups;
  }, []);

export default function RecipeView({
  recipe,
  scale,
  onScaleChange,
  actions,
  badges,
}: RecipeViewProps) {
  const isScaled = Math.abs(scale - 1) > 0.0001;

  return (
    <article className="space-y-6">
      <header className="space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <Text as="h1" variant="h1" className="break-words text-text-default">
              {recipe.title}
            </Text>
            {recipe.servings && (
              <Text variant="body" color="secondary" className="mt-1">
                Serves {recipe.servings}
              </Text>
            )}
            {badges}
          </div>
          {actions && <div className="flex flex-wrap gap-2 md:justify-end">{actions}</div>}
        </div>
        {recipe.description && (
          <Text variant="body" color="secondary" className="whitespace-pre-line break-words">
            {recipe.description}
          </Text>
        )}
      </header>

      <Card>
        <ScaleControl servings={recipe.servings} scale={scale} onChange={onScaleChange} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-labelledby="ingredients-heading" className="lg:col-span-1">
          <Card padding="lg">
            <Text as="h2" variant="h2" id="ingredients-heading" className="text-text-default">
              Ingredients
            </Text>
            {groupIngredients(recipe.ingredients).map((group, index) => (
              <div key={index} className="mt-4">
                {group.heading && (
                  <Text as="h3" variant="h5" className="mb-1 break-words text-text-default">
                    {group.heading}
                  </Text>
                )}
                <ul className="divide-y divide-border">
                  {group.ingredients.map((ingredient, position) => {
                    const amount = formatAmounts(ingredient.amounts, scale);
                    return (
                      <li key={position} className="break-words py-2 text-text-default">
                        {amount && <strong className="font-semibold">{amount} </strong>}
                        {ingredient.name}
                        {ingredient.note && (
                          <span className="text-text-secondary">, {ingredient.note}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </Card>
        </section>

        <section aria-labelledby="directions-heading" className="lg:col-span-2">
          <Card padding="lg">
            <Text as="h2" variant="h2" id="directions-heading" className="text-text-default">
              Directions
            </Text>
            {isScaled && (
              <Text variant="bodySmall" color="secondary" className="mt-2" role="note">
                Amounts and times in the directions are for the original recipe
                {recipe.servings ? `, which serves ${recipe.servings}` : ''}.
              </Text>
            )}
            <ol className="mt-4 space-y-6">
              {recipe.steps.map((step, index) => (
                <li key={index} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-contrast"
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1 pt-1">
                    {step.heading && (
                      <Text as="h3" variant="h5" className="mb-1 break-words text-text-default">
                        {step.heading}
                      </Text>
                    )}
                    <Text
                      variant="body"
                      className="whitespace-pre-line break-words text-text-default"
                    >
                      {step.text}
                    </Text>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </section>
      </div>
    </article>
  );
}
