/**
 * TagPicker Component
 * Feature: 018-recipes
 *
 * Checkboxes that look like tags. Used to set a recipe's tags and to filter by them.
 */

'use client';

import { CheckIcon } from '@heroicons/react/24/outline';
import type { RecipeLabel } from '@/types/recipe';

interface TagPickerProps {
  legend: string;
  tags: RecipeLabel[];
  selected: string[];
  onChange: (tagIds: string[]) => void;
}

export default function TagPicker({ legend, tags, selected, onChange }: TagPickerProps) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-text-default">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {tags.map(({ labelId, name }) => (
          <label key={labelId} className="cursor-pointer">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={selected.includes(labelId)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...selected, labelId]
                    : selected.filter((tagId) => tagId !== labelId)
                )
              }
            />
            <span className="flex min-h-[44px] items-center break-all rounded-full border border-border bg-surface px-4 text-sm text-text-default transition-colors hover:bg-surface-elevated peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-contrast peer-focus-visible:ring-2 peer-focus-visible:ring-border-focus peer-focus-visible:ring-offset-2 md:min-h-[36px]">
              {selected.includes(labelId) && (
                <CheckIcon aria-hidden="true" className="-ml-1 mr-1.5 h-4 w-4 flex-shrink-0" />
              )}
              {name}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
