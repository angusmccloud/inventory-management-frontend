'use client';

import { Button, Text } from '@/components/common';

export default function SharedRecipeError({ retry }: { retry: () => void }) {
  return (
    <div className="mx-auto max-w-md py-12 text-center">
      <Text as="h1" variant="h1" className="text-text-default">
        We couldn&apos;t load this recipe
      </Text>
      <Text variant="body" color="secondary" className="mb-6 mt-3">
        This is usually temporary.
      </Text>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
