/**
 * Shopping List Page
 * Feature: 002-shopping-lists
 *
 * Main page for viewing and managing family shopping list.
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUserContext } from '@/lib/auth';
import ShoppingList from '@/components/shopping-list/ShoppingList';
import { PageLoading, PageContainer, PullToRefresh } from '@/components/common';
import { usePWAMode } from '@/hooks/usePWAMode';

export default function ShoppingListPage() {
  const router = useRouter();
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // refreshKey causes ShoppingList to remount and re-fetch on PTR (017-ios-pwa-enhancements)
  const [refreshKey, setRefreshKey] = useState(0);

  // Detect iOS PWA mode
  const { isPWA } = usePWAMode();

  const handleShoppingRefresh = async (): Promise<void> => {
    setRefreshKey((k) => k + 1);
  };

  useEffect(() => {
    // Get family ID from user context
    const userContext = getUserContext();

    if (!userContext?.familyId) {
      // Redirect to dashboard if no family is selected
      router.push('/dashboard');
      return;
    }

    setFamilyId(userContext.familyId);
    setIsLoading(false);
  }, [router]);

  if (isLoading) {
    return <PageLoading message="Loading shopping list..." fullHeight={false} />;
  }

  if (!familyId) {
    return null; // Will redirect
  }

  const shoppingContent = (
    <PageContainer>
      <ShoppingList key={refreshKey} familyId={familyId} />
    </PageContainer>
  );
  return isPWA ? (
    <PullToRefresh onRefresh={handleShoppingRefresh}>{shoppingContent}</PullToRefresh>
  ) : (
    shoppingContent
  );
}
