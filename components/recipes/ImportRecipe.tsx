/**
 * ImportRecipe Component
 * Feature: 018-recipes
 *
 * Reads a pasted recipe into the form below it. Nothing is saved here.
 */

'use client';

import { useId, useState } from 'react';
import { Alert, Button, Card, Text } from '@/components/common';
import { ApiClientError } from '@/lib/api-client';
import { importRecipe } from '@/lib/api/recipes';
import type { ImportedRecipe } from '@/types/recipe';

interface ImportRecipeProps {
  familyId: string;
  onImport: (recipe: ImportedRecipe) => void;
}

interface Message {
  severity: 'success' | 'warning' | 'error';
  text: string;
}

const MAX_LENGTH = 15000;

const failureText = (error: unknown): string => {
  if (!(error instanceof ApiClientError)) return 'Something went wrong. Please try again.';
  const resetsAt = (error.details as { resetsAt?: string } | undefined)?.resetsAt;
  if (error.statusCode === 429 && resetsAt) {
    const when = new Date(resetsAt).toLocaleString([], {
      weekday: 'long',
      hour: 'numeric',
      minute: '2-digit',
    });
    return `${error.message} You can import again from ${when}, or type the recipe in below.`;
  }
  return error.message;
};

export default function ImportRecipe({ familyId, onImport }: ImportRecipeProps) {
  const id = useId();
  const [text, setText] = useState('');
  const [isReading, setIsReading] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  const handleImport = async (): Promise<void> => {
    setIsReading(true);
    setMessage(null);
    try {
      const recipe = await importRecipe(familyId, text);
      if (!recipe) {
        setMessage({
          severity: 'warning',
          text: "We couldn't find a recipe in that text. Check that it includes the ingredients.",
        });
        return;
      }
      onImport(recipe);
      setMessage({
        severity: 'success',
        text: `The form below is filled in. Check it against your text, then save.${
          recipe.titleIsSuggested ? ' There was no title, so we suggested one.' : ''
        }`,
      });
    } catch (error) {
      setMessage({ severity: 'error', text: failureText(error) });
    } finally {
      setIsReading(false);
    }
  };

  return (
    <Card padding="lg">
      <Text as="h2" variant="h2" className="text-text-default">
        <label htmlFor={id}>Paste a recipe</label>
      </Text>
      <Text variant="bodySmall" color="secondary" className="mt-1" id={`${id}-help`}>
        We&apos;ll fill in the form for you to check, replacing anything already in it. An AI
        service reads the text. It isn&apos;t used to train AI.
      </Text>
      <textarea
        id={id}
        aria-describedby={`${id}-help`}
        className="mt-4 block w-full rounded-md border border-border bg-surface px-4 py-2 text-base text-text-primary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-border-focus"
        rows={8}
        maxLength={MAX_LENGTH}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="mt-4 space-y-4" aria-live="polite">
        <Button loading={isReading} disabled={!text.trim()} onClick={() => void handleImport()}>
          {isReading ? 'Reading recipe…' : 'Fill in the form'}
        </Button>
        {message && <Alert severity={message.severity}>{message.text}</Alert>}
      </div>
    </Card>
  );
}
