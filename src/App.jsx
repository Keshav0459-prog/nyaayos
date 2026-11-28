import React, { useState, useEffect, lazy, Suspense } from 'react';
import StudioToolbar from './components/StudioToolbar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MOCK_DATA } from './data/mockData';
import { useAuth } from './context/AuthContext';
import { isDemoMode, isFirebaseConfigured } from './lib/firebase';
import { authService } from './services/authService';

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
const CreateTenancyWizardScreen = lazy(() => import('./screens/CreateTenancyWizardScreen'));
const TenancyOverviewScreen = lazy(() => import('./screens/TenancyOverviewScreen'));
const DocumentVaultScreen = lazy(() => import('./screens/DocumentVaultScreen'));
const AgreementWorkspaceScreen = lazy(() => import('./screens/AgreementWorkspaceScreen'));
const AdvocateWorkspaceScreen = lazy(() => import('./screens/AdvocateWorkspaceScreen'));
const RentRecordsScreen = lazy(() => import('./screens/RentRecordsScreen'));
const CollaborationScreen = lazy(() => import('./screens/CollaborationScreen'));
const NotificationsScreen = lazy(() => import('./screens/NotificationsScreen'));
const AdminScreen = lazy(() => import('./screens/AdminScreen'));
const DesignSystemScreen = lazy(() => import('./screens/DesignSystemScreen'));

// Modals
import { 
  RecordPaymentModal, 
  UploadDocModal, 
  FilePreviewModal, 
  AdvocateApprovalModal 
} from './components/Modals';

export default function App() {
  const { currentUser, userRole, loading: authLoading, switchDemoRole } = useAuth();
  const [currentScreen, setCurrentScreen] = useState('screen-1-homepage');
  const [currentRole, setCurrentRole] = useState(userRole || 'tenant');
  const [currentViewport, setCurrentViewport] = useState('desktop');

  // Application Data State
  const [appData, setAppData] = useState(MOCK_DATA);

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

  // Load user data asynchronously when authenticated
  useEffect(() => {
    async function loadUserData() {
      if (!currentUser) {
        setAppData(MOCK_DATA);
        return;
      }

      setDataLoading(true);
      setDataError(null);

      try {
        const uid = currentUser.uid;
        const role = currentUser.role || 'tenant';

        // Load tenancies
        const tenancies = await tenancyService.getTenancies(uid, role);
        const activeTenancy = tenancies[0] || MOCK_DATA.activeTenant.tenancy;
        const tenancyId = activeTenancy?.id || activeTenancy?.tenancyId || 'tenancy-demo-402';

        // Parallel queries for user data
        const [props, docs, rentRecs, notifs, queue] = await Promise.all([
          role === 'landlord' ? propertyService.getProperties(uid) : Promise.resolve([]),
          tenancyId ? documentService.getDocuments(tenancyId, role) : Promise.resolve([]),
          tenancyId ? rentRecordService.getRentRecords(tenancyId) : Promise.resolve([]),
          notificationService.getNotifications(uid),
          role === 'advocate' ? advocateService.getQueue(uid) : Promise.resolve([])
        ]);

        setAppData(prev => ({
          ...prev,
          activeTenant: {
            name: currentUser.displayName || 'Arjun Sharma',
            email: currentUser.email || 'arjun.sharma@example.com',
            phone: currentUser.phone || '+91 98290 12345',
            tenancy: activeTenancy || prev.activeTenant.tenancy
          },
          landlordProperties: props.length > 0 ? props : prev.landlordProperties,
          vaultDocuments: docs.length > 0 ? docs : prev.vaultDocuments,
          rentRecords: rentRecs.length > 0 ? rentRecs : prev.rentRecords,
          notifications: notifs.length > 0 ? notifs : prev.notifications,
          advocateQueue: queue.length > 0 ? queue : prev.advocateQueue
        }));
      } catch (err) {
        console.warn('A background operation failed.');
        setDataError(err.message || 'Unable to sync data with cloud database.');
        setAppData(MOCK_DATA);
      } finally {
        setDataLoading(false);
      }
    }

    loadUserData();
  }, [currentUser]);

  // Screen selection with route protection
  const handleSelectScreen = (screenId) => {
    const sessionUser = currentUser || authService.getCachedProfile();
    const isPublicScreen = [
      'screen-1-homepage',
      'screen-2-signin',
      'screen-3-register',
      'screen-16-design-system'
    ].includes(screenId);

    // If accessing protected workspace without active auth in non-demo mode, redirect to sign-in
    if (!isPublicScreen && !sessionUser && !isDemoMode) {
      setCurrentScreen('screen-2-signin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const requiredRole = {
      'screen-5-landlord-dashboard': 'landlord',
      'screen-6-property-details': 'landlord',
      'screen-7-create-wizard': 'landlord',
      'screen-11-advocate-workspace': 'advocate',
      'screen-15-admin': 'admin'
    }[screenId];
    if (requiredRole && !isDemoMode && sessionUser?.role !== requiredRole) {
      setCurrentScreen(sessionUser ? 'screen-4-tenant-dashboard' : 'screen-2-signin');
      return;
    }

    setCurrentScreen(screenId);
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

  // Viewport Frame Styles
  const viewportStyles = {
    desktop: 'w-full',
    tablet: 'max-w-[768px] mx-auto my-6 border-8 border-[#2B3432] rounded-[32px] shadow-2xl overflow-hidden min-h-[900px] bg-canvas',
    mobile: 'max-w-[390px] mx-auto my-6 border-8 border-[#2B3432] rounded-[44px] shadow-2xl overflow-hidden min-h-[844px] bg-canvas'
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
      {/* Top Studio Control Bar (Dev Only) */}
      <StudioToolbar
        currentScreen={currentScreen}
        onSelectScreen={handleSelectScreen}
        currentRole={currentRole}
        onSelectRole={isDemoMode ? handleSelectDemoRole : undefined}
        currentViewport={currentViewport}
        onSelectViewport={setCurrentViewport}
      />

      <div role="status" className="bg-amber-50 border-y border-amber-200 px-4 py-2 text-center text-xs text-amber-950">
        <strong>Demo preview:</strong> example data only. No real payment processing, escrow, KYC, or advocate review is active.
      </div>

      {/* Main Content Viewport Wrapper with ErrorBoundary & Suspense */}
      <div className={`flex-1 transition-all duration-300 ${viewportStyles[currentViewport]}`}>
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
              onPaymentAcknowledged={(updatedRecords) => {
                setAppData(prev => ({ ...prev, rentRecords: updatedRecords }));
              }}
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


