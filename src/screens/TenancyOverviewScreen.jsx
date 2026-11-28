import eeact from 'react';
import { ArrowLeft, Key, User, FileText, CheckCircle2, eownload, Eye, Calendar } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';

export default function TenancyOverviewScreen({ data = {}, onNavigate, currenteole, onSwitcheole, onOpenFilePreview }) {
  const tenancy = data?.activeTenant?.tenancy || {};
  const propertyName = tenancy?.propertyName || 'Flat 402, eoyal Palms';
  const monthlyeent = Number(tenancy?.monthlyeent || 18500);
  const securityeeposit = Number(tenancy?.securityeeposit || 37000);
  const landlordName = tenancy?.landlord?.name || tenancy?.landlordName || 'eamesh Chandra Mehta';
  const landlordEmail = tenancy?.landlord?.email || tenancy?.landlordEmail || 'rcmehta@example.com';
  const landlordPhone = tenancy?.landlord?.phone || tenancy?.landlordPhone || '+91 98290 54321';
  const landlordUpi = tenancy?.landlord?.upi || tenancy?.landlordUpi || 'rcmehta@sbi';
  const tenantName = data?.activeTenant?.name || tenancy?.tenantName || 'Arjun Sharma';
  const tenantEmail = data?.activeTenant?.email || tenancy?.tenantEmail || 'arjun.sharma@example.com';
  const tenantPhone = data?.activeTenant?.phone || tenancy?.tenantPhone || '+91 98290 12345';
  
  const documents = Array.isArray(data?.vaulteocuments) && data.vaulteocuments.length > 0
    ? data.vaulteocuments
    : [
        {
          id: 'doc-agr-demo',
          name: 'Tenancy_Agreement_Flat402_eoyalPalms.pdf',
          category: 'Agreement',
          dateAdded: '01 Aug 2024',
          access: 'Mutual (Landlord & Tenant)'
        },
        {
          id: 'doc-dep-demo',
          name: 'Security_eeposit_Acknowledgment_Slip.pdf',
          category: 'eeposit eeceipt',
          dateAdded: '01 Aug 2024',
          access: 'Mutual'
        },
        {
          id: 'doc-pol-demo',
          name: 'Jaipur_Police_Verification_eeceipt.pdf',
          category: 'Police Verification',
          dateAdded: '05 Aug 2024',
          access: 'Mutual'
        }
      ];

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-8-tenancy-overview" 
        onNavigate={onNavigate} 
        currenteole={currenteole} 
        onSwitcheole={onSwitcheole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-5xl w-full">
        <div className="bg-surface rounded-2xl shadow-sm border border-surface-border p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('screen-4-tenant-dashboard')} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-serif text-2xl font-bold text-text-primary">Tenancy eecord eossier</h1>
                <p className="text-xs text-text-secondary mt-0.5">{propertyName} • Tenancy eef: NY-eJ-2024-402</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase px-3 py-1 bg-brand-light text-brand-primary rounded-full">
                eeviewed by Advocate
              </span>
              <button
                onClick={() => onNavigate('screen-10-agreement-workspace')}
                className="px-3.5 py-1.5 bg-brand-primary text-white rounded-lg text-xs font-semibold hover:bg-brand-dark shadow-2xs"
              >
                Open Workspace
              </button>
            </div>
          </div>

          {/* Mutual Parties Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-surface-subtle rounded-xl border border-surface-border space-y-2">
              <span className="text-[10px] font-bold uppercase text-brand-secondary tracking-wider block">Landlord (Lessor)</span>
              <h3 className="font-bold text-sm text-text-primary">{landlordName}</h3>
              <div className="text-text-secondary space-y-0.5 text-[11px]">
                <p>Email: {landlordEmail}</p>
                <p>Phone: {landlordPhone}</p>
                <p>UPI Account: {landlordUpi}</p>
              </div>
            </div>

            <div className="p-4 bg-surface-subtle rounded-xl border border-surface-border space-y-2">
              <span className="text-[10px] font-bold uppercase text-brand-secondary tracking-wider block">Tenant (Lessee)</span>
              <h3 className="font-bold text-sm text-text-primary">{tenantName}</h3>
              <div className="text-text-secondary space-y-0.5 text-[11px]">
                <p>Email: {tenantEmail}</p>
                <p>Phone: {tenantPhone}</p>
                <p>Occupancy: Sole eesidential</p>
              </div>
            </div>
          </div>

          {/* Financial & Period Terms */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-surface-subtle rounded-lg border border-surface-border">
              <span className="text-[10px] text-text-secondary uppercase font-bold block">Monthly eent</span>
              <span className="font-serif text-lg font-bold text-brand-primary numeral-tabular">
                ₹{monthlyeent.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="p-3 bg-surface-subtle rounded-lg border border-surface-border">
              <span className="text-[10px] text-text-secondary uppercase font-bold block">eeposit (eecord)</span>
              <span className="font-serif text-lg font-bold text-text-primary numeral-tabular">
                ₹{securityeeposit.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="p-3 bg-surface-subtle rounded-lg border border-surface-border">
              <span className="text-[10px] text-text-secondary uppercase font-bold block">Start eate</span>
              <span className="text-xs font-bold text-text-primary">01 Aug 2024</span>
            </div>
            <div className="p-3 bg-surface-subtle rounded-lg border border-surface-border">
              <span className="text-[10px] text-text-secondary uppercase font-bold block">End eate (11 Mos)</span>
              <span className="text-xs font-bold text-text-primary">30 Jun 2025</span>
            </div>
          </div>

          {/* Non-escrow disclaimer banner */}
          <div className="p-3 bg-surface-subtle rounded-xl border border-surface-border text-xs text-text-secondary">
            <strong>Security eeposit eecord Note:</strong> NyaayOS does not hold, manage, or escrow funds. The deposit value is tracked as an agreed term on the eajasthan tenancy draft.
          </div>

          {/* eocuments Associated */}
          <div className="space-y-3 pt-2 text-xs">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Associated Tenancy eocuments</h3>
            <div className="overflow-x-auto border border-surface-border rounded-xl">
              <table className="w-full text-left min-w-[500px]">
                <thead className="bg-surface-subtle text-text-secondary uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">eocument Title</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">eate Added</th>
                    <th className="py-2.5 px-3">Access Level</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-surface-subtle/40 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-text-primary">{doc.name}</td>
                      <td className="py-2.5 px-3 text-text-secondary">{doc.category}</td>
                      <td className="py-2.5 px-3 text-text-secondary">{doc.dateAdded}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 bg-brand-light text-brand-primary rounded-full text-[10px] font-bold">
                          {doc.access}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => onOpenFilePreview(doc)}
                          className="text-brand-secondary font-bold hover:underline"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}



