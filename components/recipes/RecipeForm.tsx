/**
 * RecipeForm Component
 * Feature: 018-recipes
 *
 * Adds or edits a recipe.
 */

'use client';

import { useState } from 'react';
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Alert, Button, Card, IconButton, Input, Link, Select, Text } from '@/components/common';
import { parseAmounts } from '@/lib/quantity';
import type { RecipeDraft, RecipeInput, RecipeLabels } from '@/types/recipe';
import { groupIngredients } from './RecipeView';
import TagPicker from './TagPicker';

interface RecipeFormProps {
  initial?: RecipeDraft;
  /** The family's categories and tags, or null while they load. */
  labels: RecipeLabels | null;
  labelsError?: string | null;
  submitLabel: string;
  onSubmit: (content: RecipeInput) => Promise<void>;
  onCancel: () => void;
}

interface IngredientDraft {
  id: number;
  amount: string;
  name: string;
  note: string;
}

interface SectionDraft {
  id: number;
  heading: string;
  ingredients: IngredientDraft[];
}

interface StepDraft {
  id: number;
  heading: string;
  text: string;
}

const MAX_INGREDIENTS = 100;
const MAX_STEPS = 60;
const TEXTAREA =
  'block w-full rounded-md border border-border bg-surface px-4 py-2 text-base text-text-primary placeholder:text-text-disabled focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-border-focus';

// Row ids are only React keys, so they just need to differ from each other
let lastId = 0;
const newId = (): number => (lastId += 1);
const blankIngredient = (): IngredientDraft => ({ id: newId(), amount: '', name: '', note: '' });
const blankStep = (): StepDraft => ({ id: newId(), heading: '', text: '' });

const isBlank = (ingredient: IngredientDraft): boolean =>
  !ingredient.amount.trim() && !ingredient.name.trim() && !ingredient.note.trim();

const move = <T,>(items: T[], from: number, to: number): T[] => {
  const result = [...items];
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
};

interface RowButtonsProps {
  label: string;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onRemove: () => void;
}

function RowButtons({ label, index, count, onMove, onRemove }: RowButtonsProps) {
  return (
    <div className="flex flex-shrink-0 gap-1">
      <IconButton
        size="sm"
        variant="secondary"
        icon={<ArrowUpIcon className="h-4 w-4" />}
        aria-label={`Move ${label} up`}
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
      />
      <IconButton
        size="sm"
        variant="secondary"
        icon={<ArrowDownIcon className="h-4 w-4" />}
        aria-label={`Move ${label} down`}
        disabled={index === count - 1}
        onClick={() => onMove(index + 1)}
      />
      <IconButton
        size="sm"
        variant="secondary"
        icon={<TrashIcon className="h-4 w-4" />}
        aria-label={`Remove ${label}`}
        onClick={onRemove}
      />
    </div>
  );
}

export default function RecipeForm({
  initial,
  labels,
  labelsError,
  submitLabel,
  onSubmit,
  onCancel,
}: RecipeFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [servings, setServings] = useState(initial?.servings ? String(initial.servings) : '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [tagIds, setTagIds] = useState(initial?.tagIds ?? []);
  const [sections, setSections] = useState<SectionDraft[]>(() =>
    initial
      ? groupIngredients(initial.ingredients).map((group) => ({
          id: newId(),
          heading: group.heading ?? '',
          ingredients: group.ingredients.map((ingredient) => ({
            id: newId(),
            amount: ingredient.amount,
            name: ingredient.name,
            note: ingredient.note ?? '',
          })),
        }))
      : [
          {
            id: newId(),
            heading: '',
            ingredients: [blankIngredient(), blankIngredient(), blankIngredient()],
          },
        ]
  );
  const [steps, setSteps] = useState<StepDraft[]>(() =>
    initial
      ? initial.steps.map((step) => ({ id: newId(), heading: step.heading ?? '', text: step.text }))
      : [blankStep()]
  );
  const [focusId, setFocusId] = useState<number | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const ingredientCount = sections.reduce((sum, section) => sum + section.ingredients.length, 0);

  const updateSection = (id: number, change: (section: SectionDraft) => SectionDraft): void =>
    setSections((current) =>
      current.map((section) => (section.id === id ? change(section) : section))
    );

  const updateIngredient = (
    sectionId: number,
    ingredientId: number,
    change: Partial<IngredientDraft>
  ): void =>
    updateSection(sectionId, (section) => ({
      ...section,
      ingredients: section.ingredients.map((ingredient) =>
        ingredient.id === ingredientId ? { ...ingredient, ...change } : ingredient
      ),
    }));

  const addIngredientAfter = (sectionId: number, index: number): void => {
    if (ingredientCount >= MAX_INGREDIENTS) return;
    const added = blankIngredient();
    setFocusId(added.id);
    updateSection(sectionId, (section) => ({
      ...section,
      ingredients: [
        ...section.ingredients.slice(0, index + 1),
        added,
        ...section.ingredients.slice(index + 1),
      ],
    }));
  };

  const updateStep = (id: number, change: Partial<StepDraft>): void =>
    setSteps((current) => current.map((step) => (step.id === id ? { ...step, ...change } : step)));

  const amountError = (ingredient: IngredientDraft): string | undefined =>
    parseAmounts(ingredient.amount) === null ? 'Try 2, 1 1/2 cups or 2-3' : undefined;
  const nameError = (ingredient: IngredientDraft): string | undefined =>
    showErrors && !isBlank(ingredient) && !ingredient.name.trim() ? 'Add a name' : undefined;
  const isServingsValid = !servings.trim() || /^[1-9]\d{0,2}$/.test(servings.trim());

  /** The finished recipe, or a message saying what is missing. */
  const build = (): RecipeInput | string => {
    const ingredients = sections.flatMap((section) =>
      section.ingredients
        .filter((ingredient) => !isBlank(ingredient))
        .map((ingredient) => ({
          name: ingredient.name.trim(),
          amounts: parseAmounts(ingredient.amount),
          note: ingredient.note.trim() || null,
          group: section.heading.trim() || null,
        }))
    );
    const written = steps.filter((step) => step.text.trim() || step.heading.trim());

    if (!title.trim()) return 'Give the recipe a title.';
    if (!isServingsValid) return 'People served must be a whole number, or left blank.';
    if (ingredients.length === 0) return 'Add at least one ingredient.';
    if (ingredients.some(({ name, amounts }) => !name || amounts === null)) {
      return 'Fix the ingredients marked below.';
    }
    if (written.length === 0) return 'Add at least one step.';
    if (written.some((step) => !step.text.trim())) return 'Every step needs directions.';

    return {
      title: title.trim(),
      description: description.trim() || null,
      servings: servings.trim() ? Number(servings) : null,
      ingredients: ingredients.map((ingredient) => ({
        ...ingredient,
        amounts: ingredient.amounts ?? [],
      })),
      steps: written.map((step) => ({
        heading: step.heading.trim() || null,
        text: step.text.trim(),
      })),
      categoryId: categoryId || null,
      tagIds,
    };
  };

  const handleSubmit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    const content = build();
    if (typeof content === 'string') {
      setShowErrors(true);
      setError(content);
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await onSubmit(content);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save the recipe');
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-6" noValidate>
      <Card padding="lg">
        <div className="space-y-4">
          <Input
            label="Title"
            required
            maxLength={150}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Input
            label="People served"
            helpText="Leave blank if you don't know"
            inputMode="numeric"
            wrapperClassName="max-w-[14rem]"
            value={servings}
            error={isServingsValid ? undefined : 'Enter a whole number'}
            onChange={(event) => setServings(event.target.value)}
          />
          <div>
            <label
              htmlFor="recipe-description"
              className="mb-1.5 block text-sm font-semibold text-text-primary"
            >
              Description
            </label>
            <textarea
              id="recipe-description"
              className={TEXTAREA}
              rows={2}
              maxLength={1000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          {labels && labels.categories.length > 0 && (
            <Select
              label="Category"
              wrapperClassName="max-w-md"
              value={categoryId}
              onChange={setCategoryId}
              options={[
                { value: '', label: 'No category' },
                ...labels.categories.map(({ labelId, name }) => ({ value: labelId, label: name })),
              ]}
            />
          )}
          {labels && labels.tags.length > 0 && (
            <TagPicker legend="Tags" tags={labels.tags} selected={tagIds} onChange={setTagIds} />
          )}
          {labels && (labels.categories.length === 0 || labels.tags.length === 0) && (
            <Text variant="bodySmall" color="secondary">
              Add recipe{' '}
              {labels.categories.length === 0 && (
                <Link href="/settings?tab=recipe-categories">categories</Link>
              )}
              {labels.categories.length === 0 && labels.tags.length === 0 && ' and '}
              {labels.tags.length === 0 && <Link href="/settings?tab=recipe-tags">tags</Link>} in
              Settings to use them here.
            </Text>
          )}
          {labelsError && <Alert severity="warning">{labelsError}</Alert>}
        </div>
      </Card>

      <Card padding="lg">
        <Text as="h2" variant="h2" className="text-text-default">
          Ingredients
        </Text>
        <Text variant="bodySmall" color="secondary" className="mt-1">
          Amounts can be 2, 1 1/2 cups, 2-3, or 1/4 cup + 2 tbsp. Press Enter for a new line.
        </Text>
        {sections.map((section, sectionIndex) => (
          <fieldset key={section.id} className="mt-6 space-y-3">
            <legend className="sr-only">
              {section.heading || `Ingredient group ${sectionIndex + 1}`}
            </legend>
            {(sections.length > 1 || section.heading) && (
              <div className="flex items-end gap-2">
                <Input
                  label="Group name"
                  placeholder="For the sauce"
                  maxLength={100}
                  value={section.heading}
                  onChange={(event) =>
                    updateSection(section.id, (current) => ({
                      ...current,
                      heading: event.target.value,
                    }))
                  }
                />
                {sections.length > 1 && (
                  <RowButtons
                    label={section.heading || `group ${sectionIndex + 1}`}
                    index={sectionIndex}
                    count={sections.length}
                    onMove={(to) => setSections((current) => move(current, sectionIndex, to))}
                    onRemove={() =>
                      setSections((current) => current.filter((item) => item.id !== section.id))
                    }
                  />
                )}
              </div>
            )}
            {section.ingredients.map((ingredient, index) => {
              const label = ingredient.name.trim() || `ingredient ${index + 1}`;
              return (
                <div
                  key={ingredient.id}
                  className="flex flex-col gap-2 border-b border-border pb-3 md:flex-row md:items-start md:border-0 md:pb-0"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
                      event.preventDefault();
                      addIngredientAfter(section.id, index);
                    }
                  }}
                >
                  <Input
                    aria-label={`Amount of ${label}`}
                    placeholder="Amount"
                    wrapperClassName="md:w-44 md:flex-shrink-0"
                    value={ingredient.amount}
                    error={amountError(ingredient)}
                    autoFocus={ingredient.id === focusId}
                    onChange={(event) =>
                      updateIngredient(section.id, ingredient.id, { amount: event.target.value })
                    }
                  />
                  <Input
                    aria-label={`Name of ${label}`}
                    placeholder="Ingredient"
                    maxLength={200}
                    value={ingredient.name}
                    error={nameError(ingredient)}
                    onChange={(event) =>
                      updateIngredient(section.id, ingredient.id, { name: event.target.value })
                    }
                  />
                  <Input
                    aria-label={`Note for ${label}`}
                    placeholder="Note, such as chopped"
                    maxLength={300}
                    value={ingredient.note}
                    onChange={(event) =>
                      updateIngredient(section.id, ingredient.id, { note: event.target.value })
                    }
                  />
                  <RowButtons
                    label={label}
                    index={index}
                    count={section.ingredients.length}
                    onMove={(to) =>
                      updateSection(section.id, (current) => ({
                        ...current,
                        ingredients: move(current.ingredients, index, to),
                      }))
                    }
                    onRemove={() =>
                      updateSection(section.id, (current) => ({
                        ...current,
                        ingredients: current.ingredients.filter(
                          (item) => item.id !== ingredient.id
                        ),
                      }))
                    }
                  />
                </div>
              );
            })}
            <Button
              variant="secondary"
              size="sm"
              type="button"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              disabled={ingredientCount >= MAX_INGREDIENTS}
              onClick={() => addIngredientAfter(section.id, section.ingredients.length - 1)}
            >
              Add ingredient
            </Button>
          </fieldset>
        ))}
        <div className="mt-6 border-t border-border pt-4">
          <Button
            variant="secondary"
            size="sm"
            type="button"
            disabled={ingredientCount >= MAX_INGREDIENTS}
            onClick={() =>
              setSections((current) => [
                ...current,
                { id: newId(), heading: '', ingredients: [blankIngredient()] },
              ])
            }
          >
            Add a group, such as a sauce
          </Button>
        </div>
      </Card>

      <Card padding="lg">
        <Text as="h2" variant="h2" className="text-text-default">
          Directions
        </Text>
        <ol className="mt-4 space-y-6">
          {steps.map((step, index) => (
            <li key={step.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Text as="h3" variant="h5" className="text-text-default">
                  Step {index + 1}
                </Text>
                <RowButtons
                  label={`step ${index + 1}`}
                  index={index}
                  count={steps.length}
                  onMove={(to) => setSteps((current) => move(current, index, to))}
                  onRemove={() =>
                    setSteps((current) => current.filter((item) => item.id !== step.id))
                  }
                />
              </div>
              <Input
                aria-label={`Step ${index + 1} title`}
                placeholder="Short title (optional)"
                maxLength={150}
                value={step.heading}
                onChange={(event) => updateStep(step.id, { heading: event.target.value })}
                onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
              />
              <textarea
                aria-label={`Step ${index + 1} directions`}
                placeholder="What to do"
                className={TEXTAREA}
                rows={3}
                maxLength={3000}
                value={step.text}
                autoFocus={step.id === focusId}
                onChange={(event) => updateStep(step.id, { text: event.target.value })}
              />
            </li>
          ))}
        </ol>
        <Button
          variant="secondary"
          size="sm"
          type="button"
          className="mt-4"
          leftIcon={<PlusIcon className="h-4 w-4" />}
          disabled={steps.length >= MAX_STEPS}
          onClick={() => {
            const added = blankStep();
            setFocusId(added.id);
            setSteps((current) => [...current, added]);
          }}
        >
          Add step
        </Button>
      </Card>

      {error && <Alert severity="error">{error}</Alert>}
      <div className="flex justify-end gap-3">
        <Button variant="secondary" type="button" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" loading={isSaving}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
