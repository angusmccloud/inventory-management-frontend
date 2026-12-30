/**
 * ScaleControl Component
 * Feature: 018-recipes
 *
 * Changes how much of a recipe to make, by people or by multiple.
 */

'use client';

import { useState } from 'react';
import { MinusIcon, PlusIcon } from '@heroicons/react/24/outline';
import { Button, IconButton, Input } from '@/components/common';
import { parseQuantity, quantityToInput } from '@/lib/quantity';

interface ScaleControlProps {
  servings: number | null;
  scale: number;
  onChange: (scale: number) => void;
}

const PRESETS = [
  { scale: 0.5, label: '½×', name: 'Half' },
  { scale: 1, label: '1×', name: 'Original amount' },
  { scale: 2, label: '2×', name: 'Double' },
  { scale: 3, label: '3×', name: 'Triple' },
];
const MAX_SCALE = 100;

export default function ScaleControl({ servings, scale, onChange }: ScaleControlProps) {
  // The box shows people when the recipe says how many it serves, otherwise a multiple
  const base = servings ?? 1;
  const amount = Number((scale * base).toFixed(4));
  // What is being typed, or null when the box should just show the current amount
  const [draft, setDraft] = useState<string | null>(null);

  const setAmount = (value: number): void => {
    const next = value / base;
    if (next > 0 && next <= MAX_SCALE) onChange(next);
  };

  const label = servings ? 'People' : 'Multiply by';

  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div className="flex items-end gap-2">
        {servings && (
          <IconButton
            icon={<MinusIcon className="h-5 w-5" />}
            aria-label="Fewer people"
            variant="secondary"
            disabled={amount <= 1}
            onClick={() => setAmount(Math.max(1, Math.ceil(amount) - 1))}
          />
        )}
        <Input
          label={label}
          value={draft ?? quantityToInput(amount)}
          inputMode={servings ? 'numeric' : 'text'}
          autoComplete="off"
          wrapperClassName="w-24"
          className="text-center"
          onChange={(event) => {
            setDraft(event.target.value);
            const value = parseQuantity(event.target.value);
            if (value) setAmount(value);
          }}
          onBlur={() => setDraft(null)}
        />
        {servings && (
          <IconButton
            icon={<PlusIcon className="h-5 w-5" />}
            aria-label="More people"
            variant="secondary"
            onClick={() => setAmount(Math.floor(amount) + 1)}
          />
        )}
      </div>
      <div className="flex gap-2" role="group" aria-label="Recipe size">
        {PRESETS.map((preset) => {
          const isActive = Math.abs(scale - preset.scale) < 0.0001;
          return (
            <Button
              key={preset.scale}
              variant={isActive ? 'primary' : 'secondary'}
              aria-pressed={isActive}
              aria-label={preset.name}
              title={preset.name}
              onClick={() => onChange(preset.scale)}
            >
              {preset.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
