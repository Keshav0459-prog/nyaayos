export const PUBLIC_SCREENS = new Set([
  'screen-1-homepage',
  'screen-2-signin',
  'screen-3-register',
  'screen-16-design-system'
]);

export const VALID_SCREENS = new Set([
  ...PUBLIC_SCREENS,
  'screen-4-tenant-dashboard',
  'screen-5-landlord-dashboard',
  'screen-6-property-details',
  'screen-7-create-wizard',
  'screen-8-tenancy-overview',
  'screen-9-document-vault',
  'screen-10-agreement-workspace',
  'screen-11-advocate-workspace',
  'screen-12-rent-records',
  'screen-13-collaboration',
  'screen-14-notifications',
  'screen-15-admin',
  'screen-17-condition-report',
  'screen-18-deposit-clock',
  'screen-19-privacy-data',
  'screen-20-legal-mediation'
]);

export const SCREEN_ALIASES = {
  'screen-17-legal-mediation': 'screen-20-legal-mediation',
  'screen-19-condition-report': 'screen-17-condition-report'
};

export const ROLE_REQUIRED_SCREENS = {
  'screen-5-landlord-dashboard': 'landlord',
  'screen-6-property-details': 'landlord',
  'screen-7-create-wizard': 'landlord',
  'screen-11-advocate-workspace': 'advocate',
  'screen-15-admin': 'admin'
};

export const SCREEN_METADATA = {
  'screen-1-homepage': { title: 'Home', section: 'Public' },
  'screen-2-signin': { title: 'Sign In', section: 'Account' },
  'screen-3-register': { title: 'Create Account', section: 'Account' },
  'screen-4-tenant-dashboard': { title: 'Overview', section: 'Tenant Workspace' },
  'screen-5-landlord-dashboard': { title: 'Properties & Tenancies', section: 'Landlord Workspace' },
  'screen-6-property-details': { title: 'Register Property', section: 'Landlord Workspace' },
  'screen-7-create-wizard': { title: 'Create Tenancy Draft', section: 'Landlord Workspace' },
  'screen-8-tenancy-overview': { title: 'Tenancy Dossier', section: 'Tenancy' },
  'screen-9-document-vault': { title: 'Document Vault', section: 'Documents' },
  'screen-10-agreement-workspace': { title: 'Agreement Workspace', section: 'Agreements' },
  'screen-11-advocate-workspace': { title: 'Advocate Review Queue', section: 'Advocate Portal' },
  'screen-12-rent-records': { title: 'Rent Records Ledger', section: 'Payments & Receipts' },
  'screen-13-collaboration': { title: 'Invitations & Access', section: 'Collaboration' },
  'screen-14-notifications': { title: 'Notifications', section: 'Alerts' },
  'screen-15-admin': { title: 'Admin Governance', section: 'Administration' },
  'screen-16-design-system': { title: 'Design System', section: 'Reference' },
  'screen-17-condition-report': { title: 'Condition Reports', section: 'Inspections' },
  'screen-18-deposit-clock': { title: 'Deposit Reminder & Fair Guide', section: 'Sec 22F Clock' },
  'screen-19-privacy-data': { title: 'Privacy & Data Controls', section: 'DPDP Controls' },
  'screen-20-legal-mediation': { title: 'Legal Notice & Mediation', section: 'Dispute Resolution' },
  'screen-403-unauthorized': { title: 'Access Restricted', section: 'Security' },
  'screen-404-not-found': { title: 'Page Not Found', section: 'Navigation' }
};

export function normalizeScreenId(raw) {
  if (typeof raw !== 'string') return 'screen-1-homepage';
  const cleaned = raw.trim().replace(/^#/, '');
  if (!cleaned) return 'screen-1-homepage';
  return SCREEN_ALIASES[cleaned] || cleaned;
}

export function resolveRoute(requestedScreen, { sessionUser = null, isDemoMode = false } = {}) {
  const normalized = normalizeScreenId(requestedScreen);

  if (!VALID_SCREENS.has(normalized)) {
    return {
      screen: 'screen-404-not-found',
      isUnknown: true,
      isUnauthorized: false,
      requested: normalized
    };
  }

  const isPublic = PUBLIC_SCREENS.has(normalized);
  if (!isPublic && !sessionUser && !isDemoMode) {
    return {
      screen: 'screen-2-signin',
      isUnknown: false,
      isUnauthorized: true,
      redirectReason: 'auth_required',
      requested: normalized
    };
  }

  const requiredRole = ROLE_REQUIRED_SCREENS[normalized];
  if (requiredRole && !isDemoMode) {
    const hasPendingLandlord = requiredRole === 'landlord' && sessionUser?.agentStatus === 'pending';
    const hasAdvocateAccess = requiredRole === 'advocate' && sessionUser?.role === 'advocate';
    if (sessionUser?.role !== requiredRole && !hasPendingLandlord && !hasAdvocateAccess) {
      return {
        screen: 'screen-403-unauthorized',
        isUnknown: false,
        isUnauthorized: true,
        redirectReason: 'role_restricted',
        requiredRole,
        requested: normalized
      };
    }
  }

  return {
    screen: normalized,
    isUnknown: false,
    isUnauthorized: false,
    requested: normalized
  };
}
