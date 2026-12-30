/**
 * Navigation Configuration
 *
 * Single source of truth for dashboard navigation menu items and their access control.
 */

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon?: string;
  requiresAdmin?: boolean;
  badge?: 'notifications' | 'suggestions';
  matchPaths?: string[]; // Additional paths that should show this item as active
}

/**
 * Dashboard navigation items in display order.
 * Role-based access is controlled via requiresAdmin flag.
 */
export const navigationItems: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/dashboard',
  },
  {
    id: 'inventory',
    label: 'Inventory',
    href: '/inventory',
  },
  {
    id: 'shopping',
    label: 'Shopping',
    href: '/shopping-list',
  },
  {
    id: 'recipes',
    label: 'Recipes',
    href: '/recipes',
    matchPaths: ['/recipes'],
  },
  {
    id: 'suggestions',
    label: 'Suggestions',
    href: '/suggestions',
    matchPaths: ['/suggestions/suggest'],
    badge: 'suggestions',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    href: '/notifications',
    requiresAdmin: true,
    badge: 'notifications',
    // icon: 'bell',
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/settings',
  },
  {
    id: 'help',
    label: 'Help',
    href: '/help',
    matchPaths: ['/help'],
  },
];

/**
 * Get navigation items filtered by user role.
 */
export function getNavigationItems(isAdmin: boolean): NavItem[] {
  return navigationItems.filter((item) => !item.requiresAdmin || isAdmin);
}

/**
 * Check if a navigation item should be highlighted as active.
 */
export function isNavItemActive(item: NavItem, currentPath: string): boolean {
  // Exact match
  if (currentPath === item.href) {
    return true;
  }

  // Check additional match paths
  if (item.matchPaths) {
    return item.matchPaths.some((path) => currentPath.startsWith(path));
  }

  return false;
}

/**
 * Root pages are the top-level navigation destinations.
 * Returns true when `pathname` exactly matches one of the primary nav item hrefs.
 * Used by the iOS PWA back button to decide whether to show navigation controls.
 * Feature: 017-ios-pwa-enhancements
 */
export function isRootPage(pathname: string): boolean {
  return navigationItems.some((item) => item.href === pathname);
}

/**
 * Returns the logical parent path for a given pathname by stripping
 * the last path segment (e.g. `/inventory/item-123` → `/inventory`).
 *
 * Used as a cold-launch fallback when `window.history.length` is shallow
 * and `router.back()` would exit the app.
 * Feature: 017-ios-pwa-enhancements
 *
 * @param pathname - The current pathname (e.g. `/inventory/item-123`).
 * @returns The parent segment path, or `/` if no parent exists.
 */
export function getLogicalParent(pathname: string): string {
  const segments = pathname.replace(/\/$/, '').split('/');
  if (segments.length <= 2) {
    // e.g. `/inventory` — no deeper parent; return root
    return '/';
  }
  // Drop the last segment; re-join
  return segments.slice(0, -1).join('/') || '/';
}
