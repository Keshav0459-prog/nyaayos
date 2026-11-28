import React, { useState } from 'react';
import { ArrowLeft, Upload, FileText, Lock, Eye, Download, ShieldCheck } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';

export default function DocumentVaultScreen({ 
  data = {}, 
  onNavigate, 
  currentRole, 
  onSwitchRole, 
  onOpenUploadDoc, 
  onOpenFilePreview 
}) {
  const [activeTab, setActiveTab] = useState('All');

  const docs = Array.isArray(data?.vaultDocuments) && data.vaultDocuments.length > 0
    ? data.vaultDocuments
    : [
        {
          id: 'doc-1',
          name: 'Rajasthan_Tenancy_Agreement_RJ2024.pdf',
          category: 'Agreement',
          size: '1.8 MB',
          date: '01 Aug 2024',
          access: 'Shared (Landlord & Advocate)'
        },
        {
          id: 'doc-2',
          name: 'Security_Deposit_Fixed_Deposit_Lien.pdf',
          category: 'Deposit',
          size: '850 KB',
          date: '02 Aug 2024',
          access: 'Private (Tenant Vault)'
        },
        {
          id: 'doc-3',
          name: 'MoveIn_Premises_Inspection_Dossier.pdf',
          category: 'Inspection',
          size: '3.4 MB',
          date: '01 Aug 2024',
          access: 'Shared'
        }
      ];

  const filteredDocs = activeTab === 'All' 
    ? docs 
    : docs.filter(d => (d.category || '').toLowerCase().includes(activeTab.toLowerCase()));

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-9-document-vault" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-5xl w-full">
        <div className="bg-surface rounded-2xl shadow-sm border border-surface-border p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('screen-4-tenant-dashboard')} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-serif text-2xl font-bold text-text-primary">Tenancy Document Vault</h1>
                <p className="text-xs text-text-secondary mt-0.5">Demo document list. Secure file storage is not connected.</p>
              </div>
            </div>
            <button
              onClick={onOpenUploadDoc}
              className="px-4 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5 self-start sm:self-auto transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Document</span>
            </button>
          </div>

          {/* Filter Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-surface-border text-xs">
            {['All', 'Agreement', 'Deposit', 'Inspection', 'Utility'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors shrink-0 ${
                  activeTab === tab
                    ? 'bg-brand-primary text-white shadow-2xs'
                    : 'bg-surface-subtle text-text-secondary hover:text-text-primary'
                }`}
              >
                {tab === 'All' ? `All Files (${data.vaultDocuments.length})` : tab}
              </button>
            ))}
          </div>

          {/* Document Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-4 bg-surface-subtle rounded-xl border border-surface-border space-y-3 hover:border-brand-primary transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <FileText className="w-6 h-6 text-brand-primary" />
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-brand-light text-brand-primary rounded">
                      {doc.status}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-bold text-text-primary truncate" title={doc.name}>{doc.name}</h4>
                    <p className="text-[11px] text-text-secondary mt-0.5">{doc.size} • Added {doc.dateAdded}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-text-secondary">
                    <Lock className="w-3 h-3 text-brand-secondary" />
                    <span>{doc.access}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-surface-border flex items-center justify-between text-xs">
                  <span className="text-[11px] text-text-secondary">Flat 402, Jaipur</span>
                  <button
                    onClick={() => onOpenFilePreview(doc)}
                    className="text-brand-secondary font-bold hover:underline"
                  >
                    Preview
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}



