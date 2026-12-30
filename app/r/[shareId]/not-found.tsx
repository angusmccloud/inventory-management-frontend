import { Text } from '@/components/common';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-12 text-center">
      <Text as="h1" variant="h1" className="text-text-default">
        Recipe not available
      </Text>
      <Text variant="body" color="secondary" className="mt-3">
        The link may be incomplete, or the person who shared it may have turned it off. Ask them for
        a new one.
      </Text>
    </div>
  );
}
