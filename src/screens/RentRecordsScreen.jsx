import React, { useState } from 'react';
import { ArrowLeft, Download, Plus, Receipt, Info, FileText, CheckCircle2 } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { rentRecordService } from '../services/rentRecordService';
import { useAuth } from '../context/AuthContext';

export default function RentRecordsScreen({ 
  data = {}, 
  onNavigate, 
  currentRole, 
  onSwitchRole, 
  onOpenRecordPayment,
  onOpenFilePreview,
  onPaymentAcknowledged
}) {
  const { currentUser } = useAuth();
  const rawRecords = Array.isArray(data?.rentRecords) && data.rentRecords.length > 0 
    ? data.rentRecords 
    : [
        {
          id: 'rec-oct-2026',
          period: 'October 2026',
          dueDate: '05 Oct 2026',
          amountPaid: 18500,
          amount: 18500,
          datePaid: '03 Oct 2026',
          mode: 'UPI (State Bank of India)',
          reference: 'UPI/2026/894719',
          status: 'Acknowledged',
          receiptFile: 'Rent_Receipt_Oct_2026.pdf'
        },
        {
          id: 'rec-sep-2026',
          period: 'September 2026',
          dueDate: '05 Sep 2026',
          amountPaid: 18500,
          amount: 18500,
          datePaid: '04 Sep 2026',
          mode: 'NEFT Transfer',
          reference: 'NEFT/2026/091244',
          status: 'Acknowledged',
          receiptFile: 'Rent_Receipt_Sep_2026.pdf'
        }
      ];
  const [records, setRecords] = useState(rawRecords);
  const [feedback, setFeedback] = useState('');

  const totalPaid = (records || []).reduce((sum, r) => sum + (Number(r.amountPaid || r.amount) || 0), 0);

  const handleAcknowledge = async (recordId) => {
    try {
      const updated = await rentRecordService.acknowledgePayment(recordId, currentUser?.uid || 'landlord-default');
      setRecords(updated);
      if (onPaymentAcknowledged) onPaymentAcknowledged(updated);
      setFeedback('Rent payment acknowledged in mutual ledger.');
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      alert('Failed to acknowledge payment: ' + err.message);
    }
  };

  const handleExport = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + ["Period,Due Date,Amount Paid,Date Paid,Mode,Reference,Status"]
      .concat(records.map(r => `"${r.period}","${r.dueDate}",${r.amountPaid},"${r.datePaid}","${r.mode}","${r.reference}","${r.status}"`))
      .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Rent_Records_Ledger_Jaipur.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-12-rent-records" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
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
                <h1 className="font-serif text-2xl font-bold text-text-primary">Tenancy Rent Records Ledger</h1>
                <p className="text-xs text-text-secondary mt-0.5">Flat 402, Royal Palms, Jaipur • User-recorded monthly payment tracker</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExport}
                className="px-3.5 py-2 border border-surface-border rounded-lg text-xs font-semibold text-text-primary hover:bg-surface-subtle flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Ledger</span>
              </button>
              <button
                onClick={onOpenRecordPayment}
                className="px-4 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Rent Payment</span>
              </button>
            </div>
          </div>

          {feedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Non-escrow callout */}
          <div className="p-3.5 bg-surface-subtle rounded-xl border border-surface-border text-xs text-text-secondary flex items-start gap-2.5">
            <Info className="w-4 h-4 text-brand-secondary shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>User-Recorded Ledger Notice:</strong> All entries below are self-reported by the tenant or landlord for mutual record-keeping and corporate HRA reimbursement documentation. NyaayOS does not facilitate money transfers, banking transactions, or escrow balances.
            </p>
          </div>

          {/* Table */}
          <div className="overflow-x-auto border border-surface-border rounded-2xl shadow-2xs bg-surface">
            <table className="w-full text-left text-xs min-w-[600px]">
              <thead className="bg-surface-subtle text-text-secondary uppercase text-[10px] font-bold tracking-wider border-b border-surface-border">
                <tr>
                  <th className="py-3.5 px-4">Billing Period</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4 text-right">Amount (Recorded)</th>
                  <th className="py-3.5 px-4">Date Paid</th>
                  <th className="py-3.5 px-4">Mode / Ref ID</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Receipt Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {(records || []).map((record, idx) => (
                  <tr key={record.id || idx} className={`hover:bg-surface-subtle/50 transition-colors ${idx % 2 === 1 ? 'bg-surface-subtle/25' : 'bg-surface'}`}>
                    <td className="py-3.5 px-4 font-bold text-text-primary">{record.period || 'Current Period'}</td>
                    <td className="py-3.5 px-4 text-text-secondary">{record.dueDate || '5th of month'}</td>
                    <td className="py-3.5 px-4 font-serif font-bold text-text-primary text-right numeral-tabular">
                      ₹{Number(record.amountPaid || record.amount || 18500).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-text-secondary">{record.datePaid}</td>
                    <td className="py-3.5 px-4 text-text-secondary text-[11px]">{record.mode} • {record.reference}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider ${
                          record.status === 'Acknowledged' 
                            ? 'bg-brand-light text-brand-primary border border-brand-primary/20' 
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}>
                          {record.status}
                        </span>
                        {currentRole === 'landlord' && record.status !== 'Acknowledged' && (
                          <button
                            onClick={() => handleAcknowledge(record.id)}
                            className="text-[10px] font-bold text-brand-primary hover:underline ml-1"
                          >
                            Acknowledge
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => onOpenFilePreview({ name: record.receiptFile, category: 'Rent Receipt' })}
                        className="text-brand-secondary font-bold hover:underline active:scale-[0.98] inline-flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View Slip</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary Box */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs pt-2">
            <div className="p-4 bg-surface-subtle rounded-2xl border border-surface-border shadow-2xs">
              <span className="text-text-secondary uppercase text-[10px] font-bold block tracking-wider">Total Recorded Paid</span>
              <span className="font-serif text-xl font-bold text-brand-primary block mt-1 numeral-tabular">
                ₹{totalPaid.toLocaleString('en-IN')}
              </span>
              <span className="text-[11px] text-text-secondary">{records.length} Months on Ledger</span>
            </div>
            <div className="p-4 bg-surface-subtle rounded-2xl border border-surface-border shadow-2xs">
              <span className="text-text-secondary uppercase text-[10px] font-bold block tracking-wider">Next Rent Due</span>
              <span className="font-serif text-xl font-bold text-text-primary block mt-1">
                05 February 2025
              </span>
              <span className="text-[11px] text-brand-secondary font-medium">₹28,500 agreed amount</span>
            </div>
            <div className="p-4 bg-surface-subtle rounded-2xl border border-surface-border shadow-2xs">
              <span className="text-text-secondary uppercase text-[10px] font-bold block tracking-wider">Receipts Attached</span>
              <span className="font-serif text-xl font-bold text-text-primary block mt-1">
                {records.length} of {records.length}
              </span>
              <span className="text-[11px] text-brand-secondary font-medium">Available for HRA claim</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}


