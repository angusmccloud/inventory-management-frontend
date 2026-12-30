/**
 * Settings Page - User Preferences and Reference Data
 *
 * Consolidated settings page with tabs for:
 * - Members: Family member and invitation management
 * - App Theme: Theme preferences
 * - Manage Stores: Store/vendor management
 * - Manage Storage Locations: Storage location management
 * - Recipe Categories and Recipe Tags: labels that can be set on recipes
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getUserContext, setUserContext as saveUserContext } from '@/lib/auth';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import {
  TabNavigation,
  PageLoading,
  Text,
  LoadingSpinner,
  Button,
  PageHeader,
  PageContainer,
} from '@/components/common';
import type { Tab } from '@/components/common/TabNavigation/TabNavigation.types';
import type {
  UserContext,
  StorageLocation,
  Store,
  Member,
  Invitation,
  MemberRole,
  ListMembersResponse,
} from '@/types/entities';
import StorageLocationList from '@/components/reference-data/StorageLocationList';
import StorageLocationForm from '@/components/reference-data/StorageLocationForm';
import StoreList from '@/components/reference-data/StoreList';
import StoreForm from '@/components/reference-data/StoreForm';
import ReferenceDataEmptyState from '@/components/reference-data/ReferenceDataEmptyState';
import NotificationsClient from '../../settings/notifications/NotificationsClient';
import { MemberList } from '@/components/members/MemberList';
import { InvitationList } from '@/components/members/InvitationList';
import { InviteMemberForm } from '@/components/members/InviteMemberForm';
import { RemoveMemberDialog } from '@/components/members/RemoveMemberDialog';
import {
  listStorageLocations,
  createStorageLocation,
  updateStorageLocation,
  deleteStorageLocation,
  listStores,
  createStore,
  updateStore,
  deleteStore,
} from '@/lib/api/reference-data';
import RecipeLabelManager from '@/components/recipes/RecipeLabelManager';
import { useRecipeLabels } from '@/hooks/useRecipeLabels';
import { listMembers, updateMember, removeMember } from '@/lib/api/members';
import { listInvitations, createInvitation, revokeInvitation, resendInvitation } from '@/lib/api/invitations';
import { listUserFamilies } from '@/lib/api/families';
import { getErrorMessage } from '@/lib/api-client';
import { useSnackbar } from '@/contexts/SnackbarContext';
import { UserSettingsProvider } from '../../settings/user-settings/useUserSettings';
import UserSettingsPanel from '../../settings/user-settings/user-settings-panel';

type DialogState =
  | { type: 'none' }
  | { type: 'create-location' }
  | { type: 'edit-location'; location: StorageLocation }
  | { type: 'create-store' }
  | { type: 'edit-store'; store: Store }
  | { type: 'create-recipe-label' }
  | { type: 'invite-member' };

const ADMIN_TABS = ['stores', 'locations', 'recipe-categories', 'recipe-tags'];

export default function SettingsPage() {
  const router = useRouter();
  const { showSnackbar } = useSnackbar();
  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('members');
  const isAdmin = userContext?.role === 'admin';

  // Reference data state
  const [locations, setLocations] = useState<StorageLocation[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const recipeLabels = useRecipeLabels(loading || !isAdmin ? undefined : userContext?.familyId);

  // Members state
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [summary, setSummary] = useState<ListMembersResponse['summary'] | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<Member | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  // Dialog state
  const [dialogState, setDialogState] = useState<DialogState>({ type: 'none' });

  // Handle URL query parameter for tab selection
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const tabParam = searchParams.get('tab');
    const allowedTabs = isAdmin
      ? ['members', 'theme', ...ADMIN_TABS, 'notifications', 'user-settings']
      : ['members', 'theme', 'notifications', 'user-settings'];

    if (tabParam && allowedTabs.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin && ADMIN_TABS.includes(activeTab)) {
      setActiveTab('members');
    }
  }, [activeTab, isAdmin]);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tabId);
      window.history.replaceState({}, '', url.toString());
    } catch (e) {
      // noop
    }
  };

  useEffect(() => {
    const context = getUserContext();
    if (!context) {
      router.push('/login');
      return;
    }
    setUserContext(context);

    const refreshUserRole = async () => {
      try {
        const families = await listUserFamilies();
        if (families && families.length > 0 && families[0]) {
          const family = families[0];
          const updatedContext = {
            ...context,
            familyId: family.familyId,
            role: family.role as 'admin' | 'suggester',
          };
          saveUserContext(updatedContext);
          setUserContext(updatedContext);
        }
      } catch (error) {
        console.error('Failed to refresh user role for settings:', error);
      } finally {
        setLoading(false);
      }
    };

    refreshUserRole();
  }, [router]);

  // Load reference data when user context is available
  const loadData = useCallback(async () => {
    if (!userContext?.familyId) return;

    setLoadingData(true);
    setError(null);
    try {
      const [locationsData, storesData, membersData, invitationsData] = await Promise.all([
        listStorageLocations(userContext.familyId),
        listStores(userContext.familyId),
        listMembers(userContext.familyId, false),
        isAdmin ? listInvitations(userContext.familyId, 'all') : Promise.resolve([]),
      ]);
      setLocations(locationsData);
      setStores(storesData);
      // Sort ascending by name
      membersData.members.sort((a, b) => a.name.localeCompare(b.name));
      setMembers(membersData.members);
      setSummary(membersData.summary);
      setInvitations(invitationsData);
    } catch (err) {
      setError('Failed to load data. Please try again.');
      console.error('Failed to load data:', err);
    } finally {
      setLoadingData(false);
    }
  }, [userContext?.familyId, userContext?.role]);

  useEffect(() => {
    if (!loading && userContext?.familyId) {
      loadData();
    }
  }, [loading, userContext?.familyId, loadData]);

  // Storage Location handlers
  const handleCreateLocation = async (
    data: { name: string; description?: string },
    keepModalOpen: boolean = false
  ) => {
    if (!userContext?.familyId) return;

    const newLocation = await createStorageLocation(userContext.familyId, data);
    setLocations((prev) => [...prev, newLocation]);

    // Only close modal if not quick-adding
    if (!keepModalOpen) {
      setDialogState({ type: 'none' });
    }
  };

  const handleUpdateLocation = async (data: { name: string; description?: string }) => {
    if (!userContext?.familyId || dialogState.type !== 'edit-location') return;

    const updated = await updateStorageLocation(
      userContext.familyId,
      dialogState.location.locationId,
      { ...data, version: dialogState.location.version }
    );
    setLocations((prev) =>
      prev.map((loc) => (loc.locationId === updated.locationId ? updated : loc))
    );
    setDialogState({ type: 'none' });
  };

  const handleDeleteLocation = async (locationId: string) => {
    if (!userContext?.familyId) return;

    try {
      await deleteStorageLocation(userContext.familyId, locationId);
      setLocations((prev) => prev.filter((loc) => loc.locationId !== locationId));
      showSnackbar({ variant: 'success', text: 'Storage location archived successfully' });
    } catch (err) {
      showSnackbar({ variant: 'error', text: getErrorMessage(err) });
      throw err;
    }
  };

  // Store handlers
  const handleCreateStore = async (
    data: { name: string; address?: string },
    keepModalOpen: boolean = false
  ) => {
    if (!userContext?.familyId) return;

    const newStore = await createStore(userContext.familyId, data);
    setStores((prev) => [...prev, newStore]);

    // Only close modal if not quick-adding
    if (!keepModalOpen) {
      setDialogState({ type: 'none' });
    }
  };

  const handleUpdateStore = async (data: { name: string; address?: string }) => {
    if (!userContext?.familyId || dialogState.type !== 'edit-store') return;

    const updated = await updateStore(userContext.familyId, dialogState.store.storeId, {
      ...data,
      version: dialogState.store.version,
    });
    setStores((prev) => prev.map((store) => (store.storeId === updated.storeId ? updated : store)));
    setDialogState({ type: 'none' });
  };

  const handleDeleteStore = async (storeId: string) => {
    if (!userContext?.familyId) return;

    try {
      await deleteStore(userContext.familyId, storeId);
      setStores((prev) => prev.filter((store) => store.storeId !== storeId));
      showSnackbar({ variant: 'success', text: 'Store archived successfully' });
    } catch (err) {
      showSnackbar({ variant: 'error', text: getErrorMessage(err) });
      throw err;
    }
  };

  // Member handlers
  const handleInviteMember = async (email: string, role: MemberRole) => {
    if (!userContext?.familyId) return;

    try {
      await createInvitation(userContext.familyId, { email, role });
      showSnackbar({ variant: 'success', text: `Invitation sent to ${email}` });
      setDialogState({ type: 'none' });

      // Refresh invitations
      const invitationsData = await listInvitations(userContext.familyId, 'all');
      setInvitations(invitationsData);
    } catch (err) {
      throw err; // Let the form handle the error
    }
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    if (!userContext?.familyId) return;

    try {
      await revokeInvitation(userContext.familyId, invitationId);
      showSnackbar({ variant: 'success', text: 'Invitation revoked' });

      // Refresh invitations
      const invitationsData = await listInvitations(userContext.familyId, 'all');
      setInvitations(invitationsData);
    } catch (err) {
      showSnackbar({ variant: 'error', text: getErrorMessage(err) });
    }
  };

  const handleResendInvitation = async (invitationId: string) => {
    if (!userContext?.familyId) return;

    try {
      await resendInvitation(userContext.familyId, invitationId);
      showSnackbar({ variant: 'success', text: 'Invitation resent with new expiration date' });

      // Refresh invitations
      const invitationsData = await listInvitations(userContext.familyId, 'all');
      setInvitations(invitationsData);
    } catch (err) {
      showSnackbar({ variant: 'error', text: getErrorMessage(err) });
    }
  };

  const handleUpdateRole = async (memberId: string, newRole: MemberRole) => {
    if (!userContext?.familyId) return;

    const member = members.find((m) => m.memberId === memberId);
    if (!member) return;

    try {
      const updatedMember = await updateMember(userContext.familyId, memberId, {
        role: newRole,
        version: member.version,
      });

      // Update local state
      setMembers((prev) => prev.map((m) => (m.memberId === memberId ? updatedMember : m)));

      showSnackbar({ variant: 'success', text: `Role updated to ${newRole}` });

      // Refresh to update summary
      await loadData();
    } catch (err) {
      showSnackbar({ variant: 'error', text: getErrorMessage(err) });
    }
  };

  const handleRemoveMember = (memberId: string) => {
    const member = members.find((m) => m.memberId === memberId);
    if (member) {
      setMemberToRemove(member);
    }
  };

  const confirmRemoveMember = async () => {
    if (!userContext?.familyId || !memberToRemove) return;

    setIsRemoving(true);

    try {
      await removeMember(userContext.familyId, memberToRemove.memberId, memberToRemove.version);

      // If removing self, clear user context and redirect
      if (memberToRemove.memberId === userContext.memberId) {
        localStorage.removeItem('user_context');
        router.push('/dashboard');
        return;
      }

      showSnackbar({ variant: 'success', text: `${memberToRemove.name} removed from family` });
      setMemberToRemove(null);

      // Refresh members
      await loadData();
    } catch (err) {
      showSnackbar({ variant: 'error', text: getErrorMessage(err) });
    } finally {
      setIsRemoving(false);
    }
  };

  if (loading) {
    return <PageLoading message="Loading settings..." />;
  }

  if (!userContext) {
    return null;
  }

  const isLastAdmin = summary ? summary.admins === 1 && userContext.role === 'admin' : false;

  const headerAction = isAdmin
    ? activeTab === 'members'
      ? (
          <Button variant="primary" onClick={() => setDialogState({ type: 'invite-member' })}>
            + Invite Member
          </Button>
        )
      : activeTab === 'stores'
      ? (
          <Button variant="primary" onClick={() => setDialogState({ type: 'create-store' })}>
            Add Store
          </Button>
        )
      : activeTab === 'locations'
      ? (
          <Button
            variant="primary"
            onClick={() => setDialogState({ type: 'create-location' })}
          >
            Add Storage Location
          </Button>
        )
      : activeTab === 'recipe-categories' || activeTab === 'recipe-tags'
      ? (
          <Button
            variant="primary"
            onClick={() => setDialogState({ type: 'create-recipe-label' })}
          >
            {activeTab === 'recipe-tags' ? 'Add Recipe Tag' : 'Add Recipe Category'}
          </Button>
        )
      : undefined
    : undefined;

  const tabs: Tab[] = [
    { id: 'members', label: 'Family', badge: summary?.total },
    { id: 'theme', label: 'App Theme' },
    { id: 'notifications', label: 'Notifications' },
    // { id: 'user-settings', label: 'User Settings' },
    ...(isAdmin
      ? [
          { id: 'stores', label: 'Manage Stores', badge: stores.length },
          { id: 'locations', label: 'Manage Storage Locations', badge: locations.length },
          {
            id: 'recipe-categories',
            label: 'Recipe Categories',
            badge: recipeLabels.labels?.categories.length,
          },
          { id: 'recipe-tags', label: 'Recipe Tags', badge: recipeLabels.labels?.tags.length },
        ]
      : []),
  ];

  return (
    <PageContainer>
      {/* Header */}
      <PageHeader
        title="Settings"
        description={`Manage your personal preferences and family reference data${!isAdmin ? ' (Reference data is view-only for suggesters)' : ''}`}
        action={headerAction}
      />

      {/* Error Message */}
      {error && (
        <div className="mb-6 rounded-md bg-error/10 p-4">
          <Text variant="bodySmall" color="error">
            {error}
          </Text>
        </div>
      )}

      {/* Tab Navigation */}
      <TabNavigation
        tabs={tabs}
        activeTab={activeTab}
        onChange={handleTabChange}
        responsiveMode="auto"
        className="flex-wrap"
      />

      {/* Tab Content */}
      <div className="mt-6">
        {/* Members Tab */}
        {activeTab === 'members' && (
          <div>
            {loadingData ? (
              <div className="flex flex-col items-center justify-center py-12">
                <LoadingSpinner size="lg" />
                <Text variant="body" className="mt-4 text-text-secondary">
                  Loading members...
                </Text>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <div>
                    <Text variant="h3" className="mb-1 text-text-default">
                      Family Members
                    </Text>
                    {summary && (
                      <Text variant="bodySmall" color="secondary">
                        {summary.total} member{summary.total !== 1 ? 's' : ''} ({summary.admins}{' '}
                        admin{summary.admins !== 1 ? 's' : ''}, {summary.suggesters} suggester
                        {summary.suggesters !== 1 ? 's' : ''})
                      </Text>
                    )}
                  </div>
                </div>

                {/* Active Members Section */}
                {isAdmin && invitations.length > 0 && (
                  <Text variant="h4" className="mb-4 text-text-default">
                    Active Members
                  </Text>
                )}

                <MemberList
                  members={members}
                  currentUserId={userContext.memberId}
                  onUpdateRole={isAdmin ? handleUpdateRole : undefined}
                  onRemove={isAdmin ? handleRemoveMember : undefined}
                  canManage={isAdmin}
                />

                {/* Pending Invitations Section */}
                {isAdmin && invitations.length > 0 && (
                  <>
                    <Text variant="h4" className="mb-4 mt-8 text-text-default">
                      Invitations
                    </Text>
                    <InvitationList
                      invitations={invitations}
                      onRevoke={handleRevokeInvitation}
                      onResend={handleResendInvitation}
                    />
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* Theme Tab */}
        {activeTab === 'theme' && (
          <div>
            <h2 className="mb-4 text-lg font-semibold text-text-default">Appearance</h2>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-text-default">Theme</label>
                <Text variant="bodySmall" color="secondary" className="mb-3">
                  Choose how the interface looks. Auto mode follows your system preference.
                </Text>
                <ThemeToggle />
              </div>
            </div>
          </div>
        )}

        {/* Stores Tab */}
        {activeTab === 'stores' && (
          <div>
            {loadingData ? (
              <div className="flex flex-col items-center justify-center py-12">
                <LoadingSpinner size="lg" />
                <Text variant="body" className="mt-4 text-text-secondary">
                  Loading stores...
                </Text>
              </div>
            ) : (
              <>
                {/* Primary action moved to PageHeader (top-right) */}
                {stores.length === 0 ? (
                  <ReferenceDataEmptyState
                    type="stores"
                    onAdd={() => setDialogState({ type: 'create-store' })}
                  />
                ) : (
                  <StoreList
                    stores={stores}
                    onEdit={(store) => setDialogState({ type: 'edit-store', store })}
                    onDelete={handleDeleteStore}
                  />
                )}
              </>
            )}
          </div>
        )}

        {/* Storage Locations Tab */}
        {activeTab === 'locations' && (
          <div>
            {loadingData ? (
              <div className="flex flex-col items-center justify-center py-12">
                <LoadingSpinner size="lg" />
                <Text variant="body" className="mt-4 text-text-secondary">
                  Loading storage locations...
                </Text>
              </div>
            ) : (
              <>
                {/* Primary action moved to PageHeader (top-right) */}
                {locations.length === 0 ? (
                  <ReferenceDataEmptyState
                    type="locations"
                    onAdd={() => setDialogState({ type: 'create-location' })}
                  />
                ) : (
                  <StorageLocationList
                    locations={locations}
                    onEdit={(location) => setDialogState({ type: 'edit-location', location })}
                    onDelete={handleDeleteLocation}
                  />
                )}
              </>
            )}
          </div>
        )}

        {/* Recipe Categories and Recipe Tags Tabs */}
        {(activeTab === 'recipe-categories' || activeTab === 'recipe-tags') && (
          <RecipeLabelManager
            key={activeTab}
            familyId={userContext.familyId}
            kind={activeTab === 'recipe-tags' ? 'tag' : 'category'}
            source={recipeLabels}
            isAdding={dialogState.type === 'create-recipe-label'}
            onAddingChange={(isAdding) =>
              setDialogState({ type: isAdding ? 'create-recipe-label' : 'none' })
            }
          />
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div>
            <NotificationsClient familyId={userContext.familyId} memberId={userContext.memberId} />
          </div>
        )}

        {/* User Settings Tab */}
        {activeTab === 'user-settings' && (
          <UserSettingsProvider>
            <UserSettingsPanel />
          </UserSettingsProvider>
        )}
      </div>

      {/* Storage Location Form Dialog */}
      {(dialogState.type === 'create-location' || dialogState.type === 'edit-location') && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-0">
            <div
              className="fixed inset-0 bg-surface-elevated bg-opacity-75 transition-opacity dark:bg-opacity-80"
              onClick={() => setDialogState({ type: 'none' })}
            />
            <div className="relative w-[90%] max-w-full transform overflow-hidden rounded-lg bg-surface px-4 pb-4 pt-5 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6">
              <h3 className="mb-4 text-lg font-semibold text-text-default">
                {dialogState.type === 'create-location'
                  ? 'Add Storage Location'
                  : 'Edit Storage Location'}
              </h3>
              <StorageLocationForm
                familyId={userContext.familyId}
                onSubmit={
                  dialogState.type === 'create-location'
                    ? handleCreateLocation
                    : handleUpdateLocation
                }
                onCancel={() => setDialogState({ type: 'none' })}
                initialData={
                  dialogState.type === 'edit-location' ? dialogState.location : undefined
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* Store Form Dialog */}
      {(dialogState.type === 'create-store' || dialogState.type === 'edit-store') && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-0">
            <div
              className="fixed inset-0 bg-surface-elevated bg-opacity-75 transition-opacity dark:bg-opacity-80"
              onClick={() => setDialogState({ type: 'none' })}
            />
            <div className="relative w-[90%] max-w-full transform overflow-hidden rounded-lg bg-surface px-4 pb-4 pt-5 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6">
              <h3 className="mb-4 text-lg font-semibold text-text-default">
                {dialogState.type === 'create-store' ? 'Add Store' : 'Edit Store'}
              </h3>
              <StoreForm
                familyId={userContext.familyId}
                onSubmit={
                  dialogState.type === 'create-store' ? handleCreateStore : handleUpdateStore
                }
                onCancel={() => setDialogState({ type: 'none' })}
                initialData={dialogState.type === 'edit-store' ? dialogState.store : undefined}
              />
            </div>
          </div>
        </div>
      )}

      {/* Invite Member Dialog */}
      {dialogState.type === 'invite-member' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setDialogState({ type: 'none' });
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border bg-surface shadow-xl">
            <div className="p-6">
              <Text variant="h2" className="mb-6 text-text-default">
                Invite New Member
              </Text>
              <InviteMemberForm
                onSubmit={handleInviteMember}
                onCancel={() => setDialogState({ type: 'none' })}
              />
            </div>
          </div>
        </div>
      )}

      {/* Remove Member Dialog */}
      <RemoveMemberDialog
        member={memberToRemove}
        isOpen={!!memberToRemove}
        onConfirm={confirmRemoveMember}
        onCancel={() => setMemberToRemove(null)}
        isRemoving={isRemoving}
        isSelfRemoval={memberToRemove?.memberId === userContext.memberId}
        isLastAdmin={isLastAdmin && memberToRemove?.memberId === userContext.memberId}
      />
    </PageContainer>
  );
}
