import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MOCK_DATA } from './data/mockData';
import { useAuth } from './context/AuthContext';
import { isDemoMode } from './lib/firebase';
import { authService } from './services/authService';
import { userPreferencesCache } from './lib/userPreferencesCache';
import { PUBLIC_SCREENS, resolveRoute } from './lib/navigationRouter';

// Services
import { rentRecordService } from './services/rentRecordService';
import { documentService } from './services/documentService';
import { advocateService } from './services/advocateService';
import { tenancyService } from './services/tenancyService';
import { propertyService } from './services/propertyService';
import { notificationService } from './services/notificationService';

// Lazy-loaded Screens for performance & optimal bundle splitting
const HomeScreen = lazy(() => import('./screens/HomeScreen'));
const SignInScreen = lazy(() => import('./screens/SignInScreen'));
const RegisterScreen = lazy(() => import('./screens/RegisterScreen'));
const TenantDashboardScreen = lazy(() => import('./screens/TenantDashboardScreen'));
const LandlordDashboardScreen = lazy(() => import('./screens/LandlordDashboardScreen'));
const PropertyDetailsScreen = lazy(() => import('./screens/PropertyDetailsScreen'));
const CreateTenancyWizardScreen = lazy(() => import('./screens/TenancyInviteScreen'));
const TenancyOverviewScreen = lazy(() => import('./screens/TenancyOverviewScreen'));
const DocumentVaultScreen = lazy(() => import('./screens/DocumentVaultScreen'));
const AgreementWorkspaceScreen = lazy(() => import('./screens/AgreementWorkspaceScreen'));
const AdvocateWorkspaceScreen = lazy(() => import('./screens/AdvocateWorkspaceScreen'));
const RentRecordsScreen = lazy(() => import('./screens/RentRecordsScreen'));
const CollaborationScreen = lazy(() => import('./screens/CollaborationScreen'));
const NotificationsScreen = lazy(() => import('./screens/NotificationsScreen'));
const AdminScreen = lazy(() => import('./screens/AdminScreen'));
const DesignSystemScreen = lazy(() => import('./screens/DesignSystemScreen'));
const ConditionReportScreen = lazy(() => import('./screens/ConditionReportScreen'));
const DepositClockScreen = lazy(() => import('./screens/DepositClockScreen'));
const PrivacyDataScreen = lazy(() => import('./screens/PrivacyDataScreen'));
const LegalMediationScreen = lazy(() => import('./screens/LegalMediationScreen'));

// Modals
import { 
  RecordPaymentModal, 
  UploadDocModal, 
  FilePreviewModal, 
  AdvocateApprovalModal 
} from './components/Modals';

export default function App() {
  const { currentUser, userRole, loading: authLoading, switchDemoRole, signOut } = useAuth();
  const [currentScreen, setCurrentScreen] = useState(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
    if (!hash) return 'screen-1-homepage';
    const sessionUser = authService.getCachedProfile();
    return resolveRoute(hash, { sessionUser, isDemoMode }).screen;
  });
  const [currentRole, setCurrentRole] = useState(userRole || 'tenant');
  const didRestoreCacheRef = useRef(false);

  const navigateToScreen = (targetScreen, { replace = false } = {}) => {
    setCurrentScreen(targetScreen);
    if (typeof window !== 'undefined') {
      const nextUrl = targetScreen === 'screen-1-homepage' ? '/' : `#${targetScreen}`;
      if (replace) {
        window.history.replaceState({ nyaayosScreen: targetScreen }, '', nextUrl);
      } else if (window.history.state?.nyaayosScreen !== targetScreen || window.location.hash !== (targetScreen === 'screen-1-homepage' ? '' : `#${targetScreen}`)) {
        window.history.pushState({ nyaayosScreen: targetScreen }, '', nextUrl);
      }
    }
  };

  useEffect(() => {
    const rawHash = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
    const sessionUser = currentUser || authService.getCachedProfile();
    const initialResolved = rawHash
      ? resolveRoute(rawHash, { sessionUser, isDemoMode }).screen
      : 'screen-1-homepage';

    if (!window.history.state?.nyaayosScreen && !window.location.search) {
      window.history.replaceState(
        { nyaayosScreen: initialResolved },
        '',
        initialResolved === 'screen-1-homepage' ? '/' : `#${initialResolved}`
      );
    }

    const syncFromBrowserHistory = (candidateScreen) => {
      const activeUser = currentUser || authService.getCachedProfile();
      const resolved = resolveRoute(candidateScreen, { sessionUser: activeUser, isDemoMode });
      setCurrentScreen(resolved.screen);
      if (resolved.isUnauthorized && resolved.screen === 'screen-2-signin') {
        window.history.replaceState({ nyaayosScreen: 'screen-2-signin' }, '', '#screen-2-signin');
      }
    };

    const handlePopState = (event) => {
      didRestoreCacheRef.current = true;
      const hashScreen = window.location.hash.replace(/^#/, '');
      const candidate = event.state?.nyaayosScreen || hashScreen || 'screen-1-homepage';
      syncFromBrowserHistory(candidate);
    };

    const handleHashChange = () => {
      const hashScreen = window.location.hash.replace(/^#/, '') || 'screen-1-homepage';
      syncFromBrowserHistory(hashScreen);
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [currentUser]);

  // Application Data State (live SQLite records loaded after authentication)
  const [appData, setAppData] = useState({
    activeTenant: { name: '', email: '', phone: '', tenancy: null },
    landlordProperties: [],
    vaultDocuments: [],
    rentRecords: [],
    notifications: [],
    advocateQueue: []
  });

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState(null);

  // Modal States
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [isUploadDocOpen, setIsUploadDocOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [isAdvocateModalOpen, setIsAdvocateModalOpen] = useState(false);

  // Synchronize role state from auth profile
  useEffect(() => {
    if (userRole && userRole !== currentRole) {
      setCurrentRole(userRole);
    }
  }, [userRole]);

  // Route to workspace after Oracle Cloud IAM or Google OAuth callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if ((params.get('oracle_auth') === 'success' || params.get('google_auth') === 'success') && currentUser) {
      const intent = params.get('intent') || currentUser.role || 'tenant';
      if (currentUser.uid) {
        userPreferencesCache.set(currentUser.uid, { selectedRoleIntent: intent });
      }
      window.history.replaceState({}, '', '/');
      if (intent === 'dispute_victim') {
        navigateToScreen('screen-18-deposit-clock', { replace: true });
      } else {
        const r = currentUser.role || intent || 'tenant';
        navigateToScreen(r === 'landlord' ? 'screen-5-landlord-dashboard' : r === 'advocate' ? 'screen-11-advocate-workspace' : r === 'admin' ? 'screen-15-admin' : 'screen-4-tenant-dashboard', { replace: true });
      }
    } else if (params.get('oracle_auth_error') || params.get('google_auth_error')) {
      setDataError(params.get('oracle_auth_error') || params.get('google_auth_error'));
      window.history.replaceState({}, '', '/');
      navigateToScreen('screen-2-signin', { replace: true });
    } else if (currentUser && !didRestoreCacheRef.current && currentScreen === 'screen-1-homepage' && !window.location.hash) {
      didRestoreCacheRef.current = true;
      const cached = userPreferencesCache.get(currentUser.uid);
      if (cached.lastScreen && !PUBLIC_SCREENS.has(cached.lastScreen)) {
        handleSelectScreen(cached.lastScreen);
      }
    }
  }, [currentUser]);

  // Load user data asynchronously when authenticated
  useEffect(() => {
    async function loadUserData() {
      if (!currentUser) {
        setAppData({
          activeTenant: { name: '', email: '', phone: '', tenancy: null },
          landlordProperties: [], vaultDocuments: [], rentRecords: [], notifications: [], advocateQueue: []
        });
        return;
      }

      setDataLoading(true);
      setDataError(null);
      setAppData({ activeTenant: { name: currentUser.displayName || '', email: currentUser.email || '', phone: currentUser.phone || '', tenancy: null }, landlordProperties: [], vaultDocuments: [], rentRecords: [], notifications: [], advocateQueue: [] });

      try {
        const uid = currentUser.uid;
        const role = currentUser.role || 'tenant';

        // Load tenancies
        const tenancies = await tenancyService.getTenancies(uid, role);
        const activeTenancy = tenancies[0] || null;
        const tenancyId = activeTenancy?.id || activeTenancy?.tenancyId || null;

        // Parallel queries for user data
        const [props, docs, rentRecs, notifs, queue] = await Promise.all([
          role === 'landlord' ? propertyService.getProperties(uid) : Promise.resolve([]),
          tenancyId ? documentService.getDocuments(tenancyId, role) : Promise.resolve([]),
          tenancyId ? rentRecordService.getRentRecords(tenancyId) : Promise.resolve([]),
          notificationService.getNotifications(uid),
          role === 'advocate' ? advocateService.getQueue(uid) : Promise.resolve([])
        ]);

        setAppData({
          activeTenant: {
            name: currentUser.displayName || '',
            email: currentUser.email || '',
            phone: currentUser.phone || '',
            tenancy: activeTenancy
          },
          landlordProperties: props,
          vaultDocuments: docs,
          rentRecords: rentRecs,
          notifications: notifs,
          advocateQueue: queue
        });
      } catch (err) {
        console.warn('A background operation failed.');
        setDataError(err.message || 'Unable to sync data with cloud database.');
        setAppData({
          activeTenant: { name: currentUser.displayName || '', email: currentUser.email || '', phone: currentUser.phone || '', tenancy: null },
          landlordProperties: [], vaultDocuments: [], rentRecords: [], notifications: [], advocateQueue: []
        });
      } finally {
        setDataLoading(false);
      }
    }

    loadUserData();
  }, [currentUser]);

  // Screen selection with route protection
  const handleSelectScreen = (screenId) => {
    const sessionUser = currentUser || authService.getCachedProfile();
    const resolved = resolveRoute(screenId, { sessionUser, isDemoMode });

    if (resolved.isUnauthorized && resolved.redirectReason === 'auth_required') {
      navigateToScreen('screen-2-signin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (resolved.isUnauthorized && resolved.redirectReason === 'role_restricted') {
      navigateToScreen('screen-403-unauthorized');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (resolved.isUnknown) {
      navigateToScreen('screen-404-not-found');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (sessionUser?.uid && !PUBLIC_SCREENS.has(resolved.screen)) {
      userPreferencesCache.set(sessionUser.uid, { lastScreen: resolved.screen });
    }
    navigateToScreen(resolved.screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Demo role switching (development only)
  const handleSelectDemoRole = (role) => {
    if (switchDemoRole) {
      switchDemoRole(role);
      setCurrentRole(role);
      if (role === 'tenant') handleSelectScreen('screen-4-tenant-dashboard');
      else if (role === 'landlord') handleSelectScreen('screen-5-landlord-dashboard');
      else if (role === 'advocate') handleSelectScreen('screen-11-advocate-workspace');
    }
  };

  // Save new rent payment
  const handleSavePayment = async (newRecord) => {
    const activeTenancyId = appData.activeTenant?.tenancy?.id || appData.activeTenant?.tenancy?.tenancyId || 'tenancy-demo-402';
    const landlordId = appData.activeTenant?.tenancy?.landlordId || 'demo-landlord-mehta';

    const saved = await rentRecordService.recordPayment({
      ...newRecord,
      tenancyId: activeTenancyId,
      landlordId: landlordId,
      tenantId: currentUser?.uid || 'demo-tenant-arjun'
    });

    setAppData(prev => ({
      ...prev,
      rentRecords: [saved, ...prev.rentRecords]
    }));
    window.dispatchEvent(new CustomEvent('nyaayos:rent-record-saved', { detail: saved }));
  };

  // Upload new doc
  const handleUploadDocument = async (newDoc) => {
    const activeTenancyId = appData.activeTenant?.tenancy?.id || appData.activeTenant?.tenancy?.tenancyId || 'tenancy-demo-402';

    const uploaded = await documentService.uploadDocument({
      file: newDoc.file,
      name: newDoc.name,
      category: newDoc.category,
      access: newDoc.access,
      tenancyId: activeTenancyId,
      uploaderUid: currentUser?.uid || 'demo-tenant-arjun',
      uploaderRole: currentRole,
      consentAccepted: newDoc.consentAccepted
    });

    setAppData(prev => ({
      ...prev,
      vaultDocuments: [uploaded, ...prev.vaultDocuments]
    }));
  };

  // Advocate Approval
  const handleConfirmAdvocateApproval = async (notes) => {
    const activeTenancyId = appData.activeTenant?.tenancy?.id || appData.activeTenant?.tenancy?.tenancyId || 'tenancy-demo-402';

    await advocateService.approveCase(activeTenancyId, {
      uid: currentUser?.uid,
      name: currentUser?.displayName || 'Adv. Rajeshwar Singh',
      barReg: 'R/1429/2012'
    }, notes);

    setAppData(prev => ({
      ...prev,
      activeTenant: {
        ...prev.activeTenant,
        tenancy: {
          ...prev.activeTenant.tenancy,
          agreementStatus: 'Demo review recorded (unverified)',
          status: 'demo_review'
        }
      }
    }));
    handleSelectScreen('screen-10-agreement-workspace');
  };

  // Handle draft creation from wizard
  const handleDraftCreated = (draft) => {
    setAppData(prev => ({
      ...prev,
      activeTenant: {
        ...prev.activeTenant,
        tenancy: {
          ...prev.activeTenant.tenancy,
          propertyName: draft.propertyName,
          monthlyRent: draft.monthlyRent,
          securityDeposit: draft.securityDeposit,
          agreementStatus: draft.agreementStatus,
          status: draft.status
        }
      }
    }));
  };

  // Handle property added
  const handlePropertyAdded = (newProp) => {
    setAppData(prev => ({
      ...prev,
      landlordProperties: [newProp, ...prev.landlordProperties]
    }));
  };

  // Auth Loading Screen
  if (authLoading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <span className="font-serif font-bold text-2xl text-brand-primary">NyaayOS</span>
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <span className="w-2 h-2 rounded-full bg-brand-primary animate-ping"></span>
            <span>Verifying session integrity...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-text-primary">
      {currentUser && dataLoading && <div role="status" className="px-4 py-2 text-center text-xs text-text-secondary bg-surface border-b border-surface-border">Loading account data from the API…</div>}
      {currentUser && dataError && <div role="alert" className="bg-red-50 border-b border-red-200 px-4 py-2 text-center text-xs text-red-900">Account data did not load from the API. Cached account data was cleared. {dataError}</div>}

      {/* Main Content Viewport Wrapper with ErrorBoundary & Suspense */}
      <div className="flex-1 w-full">
        <ErrorBoundary onNavigate={handleSelectScreen} onReset={() => setAppData(MOCK_DATA)}>
          <Suspense fallback={
            <div className="flex items-center justify-center min-h-[400px] text-xs text-text-secondary">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-primary animate-ping"></span>
                <span>Loading workspace view...</span>
              </div>
            </div>
          }>
          {currentScreen === 'screen-1-homepage' && (
            <HomeScreen onNavigate={handleSelectScreen} />
          )}

          {currentScreen === 'screen-2-signin' && (
            <SignInScreen onNavigate={handleSelectScreen} />
          )}

          {currentScreen === 'screen-3-register' && (
            <RegisterScreen onNavigate={handleSelectScreen} />
          )}

          {currentScreen === 'screen-4-tenant-dashboard' && (
            <TenantDashboardScreen 
              data={appData}
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
              onOpenRecordPayment={() => setIsRecordPaymentOpen(true)}
              onOpenUploadDoc={() => setIsUploadDocOpen(true)}
              onOpenFilePreview={(doc) => setPreviewDoc(doc)}
              onTenancyCreated={(tenancy) => setAppData(prev => ({
                ...prev,
                activeTenant: { ...prev.activeTenant, tenancy }
              }))}
            />
          )}

          {currentScreen === 'screen-5-landlord-dashboard' && (
            <LandlordDashboardScreen 
              data={appData}
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
            />
          )}

          {currentScreen === 'screen-6-property-details' && (
            <PropertyDetailsScreen 
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
              onPropertyAdded={handlePropertyAdded}
            />
          )}

          {currentScreen === 'screen-7-create-wizard' && (
            <CreateTenancyWizardScreen 
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
              onDraftCreated={handleDraftCreated}
            />
          )}

          {currentScreen === 'screen-8-tenancy-overview' && (
            <TenancyOverviewScreen 
              data={appData}
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
              onOpenFilePreview={(doc) => setPreviewDoc(doc)}
            />
          )}

          {currentScreen === 'screen-9-document-vault' && (
            <DocumentVaultScreen 
              data={appData}
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
              onOpenUploadDoc={() => setIsUploadDocOpen(true)}
              onOpenFilePreview={(doc) => setPreviewDoc(doc)}
            />
          )}

          {currentScreen === 'screen-10-agreement-workspace' && (
            <AgreementWorkspaceScreen 
              data={appData}
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
            />
          )}

          {currentScreen === 'screen-11-advocate-workspace' && (
            <AdvocateWorkspaceScreen 
              data={appData}
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
              onOpenApproveModal={() => setIsAdvocateModalOpen(true)}
              onOpenFilePreview={(doc) => setPreviewDoc(doc)}
            />
          )}

          {currentScreen === 'screen-12-rent-records' && (
            <RentRecordsScreen 
              data={appData}
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
              onOpenRecordPayment={() => setIsRecordPaymentOpen(true)}
              onOpenFilePreview={(doc) => setPreviewDoc(doc)}
            />
          )}

          {currentScreen === 'screen-13-collaboration' && (
            <CollaborationScreen 
              data={appData}
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
            />
          )}

          {currentScreen === 'screen-14-notifications' && (
            <NotificationsScreen 
              data={appData}
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
            />
          )}

          {currentScreen === 'screen-15-admin' && (
            <AdminScreen 
              data={appData}
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
            />
          )}

          {currentScreen === 'screen-16-design-system' && (
            <DesignSystemScreen 
              onNavigate={handleSelectScreen}
              currentRole={currentRole}
              onSwitchRole={handleSelectDemoRole}
            />
          )}

          {currentScreen === 'screen-17-condition-report' && (
            <ConditionReportScreen onNavigate={handleSelectScreen} currentRole={currentRole} onSwitchRole={handleSelectDemoRole} />
          )}

          {currentScreen === 'screen-18-deposit-clock' && (
            <DepositClockScreen onNavigate={handleSelectScreen} currentRole={currentRole} onSwitchRole={handleSelectDemoRole} />
          )}

          {currentScreen === 'screen-20-legal-mediation' && (
            <LegalMediationScreen onNavigate={handleSelectScreen} currentRole={currentRole} onSwitchRole={handleSelectDemoRole} />
          )}

          {currentScreen === 'screen-19-privacy-data' && (
            <PrivacyDataScreen onNavigate={handleSelectScreen} currentRole={currentRole} onSwitchRole={handleSelectDemoRole} onAccountDeleted={signOut} />
          )}

          {(currentScreen === 'screen-403-unauthorized' || currentScreen === 'screen-404-not-found' || !PUBLIC_SCREENS.has(currentScreen) && ![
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
            'screen-20-legal-mediation',
            'screen-19-privacy-data'
          ].includes(currentScreen)) && (
            <main className="min-h-[70vh] flex items-center justify-center p-6">
              <section className="max-w-lg w-full bg-surface rounded-[22px] border border-surface-border shadow-card-modern p-8 text-center space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                  {currentScreen === 'screen-403-unauthorized' ? 'Access Restricted' : 'Page Not Found'}
                </p>
                <h1 className="font-serif text-2xl font-bold text-text-primary">
                  {currentScreen === 'screen-403-unauthorized'
                    ? 'This workspace is restricted to another role'
                    : 'We could not find that screen'}
                </h1>
                <p className="text-xs text-text-secondary leading-relaxed">
                  {currentScreen === 'screen-403-unauthorized'
                    ? 'Your current account role does not have permission to open this route. Return to your workspace or sign in with the appropriate account.'
                    : 'The requested link or hash does not match an active NyaayOS screen.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSelectScreen('screen-1-homepage')}
                    className="btn-tactile px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs font-bold"
                  >
                    Return to Home
                  </button>
                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => handleSelectScreen('screen-4-tenant-dashboard')}
                      className="btn-tactile px-4 py-2.5 rounded-xl border border-surface-border bg-surface-subtle hover:bg-surface text-text-primary text-xs font-bold"
                    >
                      Open My Workspace
                    </button>
                  )}
                </div>
              </section>
            </main>
          )}
        </Suspense>
        </ErrorBoundary>
      </div>

      {/* Global Modals */}
      <RecordPaymentModal
        isOpen={isRecordPaymentOpen}
        onClose={() => setIsRecordPaymentOpen(false)}
        onSave={handleSavePayment}
      />

      <UploadDocModal
        isOpen={isUploadDocOpen}
        onClose={() => setIsUploadDocOpen(false)}
        onUpload={handleUploadDocument}
      />

      <FilePreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        document={previewDoc}
      />

      <AdvocateApprovalModal
        isOpen={isAdvocateModalOpen}
        onClose={() => setIsAdvocateModalOpen(false)}
        onConfirm={handleConfirmAdvocateApproval}
      />
    </div>
  );
}


