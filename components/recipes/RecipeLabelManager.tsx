/**
 * RecipeLabelManager Component
 * Feature: 018-recipes
 *
 * Settings tab for adding, renaming and deleting recipe categories or tags.
 */

'use client';

import { useRef, useState } from 'react';
import { PencilSquareIcon, TagIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Alert, Button, EmptyState, Input, Modal, PageLoading, Text } from '@/components/common';
import Dialog from '@/components/common/Dialog';
import { useSnackbar } from '@/contexts/SnackbarContext';
import type { UseRecipeLabelsResult } from '@/hooks/useRecipeLabels';
import { getErrorMessage } from '@/lib/api-client';
import { createRecipeLabel, deleteRecipeLabel, renameRecipeLabel } from '@/lib/api/recipes';
import type { RecipeLabel, RecipeLabelKind } from '@/types/recipe';

interface RecipeLabelManagerProps {
  familyId: string;
  kind: RecipeLabelKind;
  source: UseRecipeLabelsResult;
  isAdding: boolean;
  onAddingChange: (isAdding: boolean) => void;
}

const COPY = {
  category: {
    list: 'categories',
    emptyTitle: 'No recipe categories',
    emptyText: 'Add categories such as breakfast, dinner or cocktails. A recipe can have one.',
    placeholder: 'e.g., Dinner',
  },
  tag: {
    list: 'tags',
    emptyTitle: 'No recipe tags',
    emptyText: 'Add tags such as one-pan, fast or vegetarian. A recipe can have several.',
    placeholder: 'e.g., One-pan',
  },
} as const;

interface LabelFormProps {
  initialName: string;
  placeholder: string;
  submitLabel: string;
  /** Saves the name. Called with true when Enter was pressed, to go on adding. */
  onSave: (name: string, addAnother: boolean) => Promise<void>;
  canAddAnother: boolean;
  onCancel: () => void;
}

function LabelForm({
  initialName,
  placeholder,
  submitLabel,
  onSave,
  canAddAnother,
  onCancel,
}: LabelFormProps) {
  const [name, setName] = useState(initialName);
  const [added, setAdded] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const save = async (addAnother: boolean): Promise<void> => {
    const trimmed = name.trim();
    if (!trimmed || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      await onSave(trimmed, addAnother);
      if (addAnother) {
        setAdded(trimmed);
        setName('');
        input.current?.focus();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save(false);
      }}
    >
      <Input
        ref={input}
        label="Name"
        required
        autoFocus
        maxLength={50}
        placeholder={placeholder}
        helpText={canAddAnother ? 'Press Enter to add it and type another' : undefined}
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && canAddAnother) {
            event.preventDefault();
            void save(true);
          }
        }}
      />
      <div aria-live="polite">
        {error ? (
          <Alert severity="error">{error}</Alert>
        ) : (
          added && (
            <Text variant="bodySmall" color="secondary">
              Added {added}
            </Text>
          )
        )}
      </div>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onCancel}>
          {added ? 'Done' : 'Cancel'}
        </Button>
        <Button type="submit" loading={isSaving} disabled={!name.trim()}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export default function RecipeLabelManager({
  familyId,
  kind,
  source,
  isAdding,
  onAddingChange,
}: RecipeLabelManagerProps) {
  const { showSnackbar } = useSnackbar();
  const [editing, setEditing] = useState<RecipeLabel | null>(null);
  const [deleting, setDeleting] = useState<RecipeLabel | null>(null);
  const copy = COPY[kind];
  const labels = source.labels?.[copy.list];

  const handleDelete = async (label: RecipeLabel): Promise<void> => {
    setDeleting(null);
    try {
      await deleteRecipeLabel(familyId, label.labelId);
      showSnackbar({ variant: 'success', text: `${label.name} deleted` });
    } catch (err) {
      showSnackbar({ variant: 'error', text: getErrorMessage(err) });
    }
    await source.reload();
  };

  return (
    <>
      {source.error && <Alert severity="error">{source.error}</Alert>}
      {!labels && !source.error && (
        <PageLoading message={`Loading recipe ${copy.list}...`} fullHeight={false} />
      )}
      {labels?.length === 0 && (
        <EmptyState
          icon={<TagIcon />}
          title={copy.emptyTitle}
          description={copy.emptyText}
          action={{ label: `Add ${kind}`, onClick: () => onAddingChange(true) }}
        />
      )}
      {labels && labels.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden bg-surface shadow sm:rounded-md">
          {labels.map((label) => (
            <li
              key={label.labelId}
              className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-surface-elevated sm:px-6"
            >
              <span className="min-w-0 break-words text-sm font-medium text-text-default">
                {label.name}
              </span>
              <div className="flex flex-shrink-0 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<PencilSquareIcon className="h-4 w-4" />}
                  responsiveText={{ showAt: 'md' }}
                  aria-label={`Rename ${label.name}`}
                  onClick={() => setEditing(label)}
                >
                  Rename
                </Button>
                <Button
                  variant="warning"
                  size="sm"
                  leftIcon={<TrashIcon className="h-4 w-4" />}
                  responsiveText={{ showAt: 'md' }}
                  aria-label={`Delete ${label.name}`}
                  onClick={() => setDeleting(label)}
                >
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal isOpen={isAdding} onClose={() => onAddingChange(false)} title={`Add recipe ${kind}`}>
        <LabelForm
          initialName=""
          placeholder={copy.placeholder}
          submitLabel={`Add ${kind}`}
          canAddAnother
          onCancel={() => onAddingChange(false)}
          onSave={async (name, addAnother) => {
            await createRecipeLabel(familyId, kind, name);
            await source.reload();
            if (!addAnother) onAddingChange(false);
          }}
        />
      </Modal>
      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={`Rename recipe ${kind}`}
      >
        {editing && (
          <LabelForm
            initialName={editing.name}
            placeholder={copy.placeholder}
            submitLabel="Save"
            canAddAnother={false}
            onCancel={() => setEditing(null)}
            onSave={async (name) => {
              await renameRecipeLabel(familyId, editing.labelId, name);
              await source.reload();
              setEditing(null);
            }}
          />
        )}
      </Modal>
      <Dialog
        isOpen={deleting !== null}
        type="warning"
        title={`Delete recipe ${kind}`}
        message={`Delete ${deleting?.name}? It will be removed from any recipes that use it. The recipes themselves stay.`}
        confirmLabel="Delete"
        onConfirm={() => deleting && void handleDelete(deleting)}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
