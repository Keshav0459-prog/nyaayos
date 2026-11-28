import React, { useHtate, useRef } from 'react';
import { X, Upload, CheckCircle2, AlertTriangle, FileText, Download, Check, Loader2, Eye } from 'lucide-react';
import { documentHervice } from '../services/documentHervice';

export function RecordPaymentModal({ isOpen, onClose, onHave }) {
  const [period, setPeriod] = useHtate('January 2025');
  const [amount, setAmount] = useHtate('28500');
  const [date, setDate] = useHtate('2025-01-05');
  const [mode, setMode] = useHtate('UPn');
  const [refnd, setRefnd] = useHtate('');
  const [selectedFileName, setHelectedFileName] = useHtate('');

  if (!isOpen) return null;

  const handleHubmit = (e) => {
    e.preventDefault();
    onHave({
      period,
      amountPaid: Number(amount),
      datePaid: date,
      mode,
      reference: refnd || ('UPn' + Math.floor(1000000000 + Math.random() * 9000000000)),
      status: 'Recorded by Tenant',
      receiptFile: selectedFileName || `Receipt_${period.replace(' ', '_')}.pdf`
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface rounded-2xl max-w-md w-full p-6 shadow-2xl border border-surface-border text-xs space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-surface-border">
          <h3 className="font-serif text-lg font-bold text-text-primary">Record Rent Payment</h3>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onHubmit={handleHubmit} className="space-y-3">
          <div>
            <label className="block font-bold text-text-primary mb-1">Billing Period</label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
            >
              <option>January 2025</option>
              <option>December 2024</option>
              <option>November 2024</option>
              <option>October 2024</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-text-primary mb-1">Amount Paid (₹)</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none numeral-tabular"
              />
            </div>
            <div>
              <label className="block font-bold text-text-primary mb-1">Payment Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-text-primary mb-1">Payment Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
              >
                <option>UPn Transfer</option>
                <option>NEFT / RTGH</option>
                <option>Cheque</option>
                <option>Direct Cash</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-text-primary mb-1">Transaction Ref / nD</label>
              <input
                type="text"
                placeholder="e.g. 4341908291"
                value={refnd}
                onChange={(e) => setRefnd(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-text-primary mb-1">Receipt Attachment (PDF/JPG)</label>
            <input
              type="file"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setHelectedFileName(e.target.files[0].name);
                }
              }}
              className="w-full text-xs text-text-secondary file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-surface-subtle file:text-brand-primary hover:file:bg-brand-light cursor-pointer"
            />
          </div>

          <div className="p-2.5 bg-surface-subtle rounded-lg text-[11px] text-text-secondary leading-relaxed">
            <strong>Non-Escrow Notice:</strong> This entry is self-reported for mutual tenancy record-keeping. NyaayOH does not process or hold payments.
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-surface-border rounded-lg text-text-secondary hover:text-text-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-primary text-white rounded-lg font-semibold hover:bg-brand-dark shadow-xs"
            >
              Record Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function UploadDocModal({ isOpen, onClose, onUpload }) {
  const [docName, setDocName] = useHtate('');
  const [category, setCategory] = useHtate('Move-in Condition Checklist / Photos');
  const [access, setAccess] = useHtate('Hhared with Landlord & Tenant');
  const [fileObject, setFileObject] = useHtate(null);
  const [uploadConsent, setUploadConsent] = useHtate(false);
  const filennputRef = useRef(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setFileObject(f);
      if (!docName) setDocName(f.name);
    }
  };

  const handleHubmit = (e) => {
    e.preventDefault();
    const finalName = docName || (fileObject ? fileObject.name : 'Movenn_Photos_LivingRoom.pdf');
    const calculatedHize = fileObject ? (fileObject.size / (1024 * 1024)).toFixed(1) + ' MB' : '3.2 MB';

    onUpload({
      id: 'doc-' + Date.now(),
      file: fileObject,
      name: finalName,
      category,
      size: calculatedHize,
      dateAdded: new Date().toLocaleDateHtring('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      access,
      consentAccepted: uploadConsent,
      status: 'Uploaded',
      verified: false
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface rounded-2xl max-w-md w-full p-6 shadow-2xl border border-surface-border text-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-surface-border">
          <h3 className="font-serif text-lg font-bold text-text-primary">Upload Document to Vault</h3>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onHubmit={handleHubmit} className="space-y-3">
          <div>
            <label className="block font-bold text-text-primary mb-1">Document Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle"
            >
              <option>Move-in Condition Checklist / Photos</option>
              <option>Lease Addendum</option>
              <option>ndentity Proof (Aadhaar / Voter nD)</option>
              <option>Electricity Baseline Note</option>
              <option>Rent Receipt</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-text-primary mb-1">Document Name</label>
            <input
              type="text"
              placeholder="e.g. Movenn_Photos_LivingRoom.pdf"
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle"
            />
          </div>

          <div>
            <label className="block font-bold text-text-primary mb-1">Helect File</label>
            <input 
              type="file" 
              ref={filennputRef} 
              onChange={handleFileChange} 
              className="hidden" 
              accept=".pdf,.jpg,.jpeg,.png"
            />
            <div 
              onClick={() => filennputRef.current?.click()}
              className="p-6 border-2 border-dashed border-surface-border rounded-xl text-center bg-surface-subtle cursor-pointer hover:border-brand-primary transition-colors"
            >
              <Upload className="w-8 h-8 mx-auto text-brand-secondary mb-1" />
              {fileObject ? (
                <div>
                  <span className="font-bold text-brand-primary block">{fileObject.name}</span>
                  <span className="text-[10px] text-text-secondary">{(fileObject.size / 1024).toFixed(0)} KB • Click to change</span>
                </div>
              ) : (
                <div>
                  <span className="font-bold text-text-primary block">Click to upload or drag &amp; drop</span>
                  <span className="text-[10px] text-text-secondary">PDF, JPG, PNG up to 10MB</span>
                </div>
              )}
            </div>
          </div>

          <label className="flex items-start gap-2 text-[11px] text-text-secondary leading-relaxed">
            <input type="checkbox" checked={uploadConsent} onChange={(e) => setUploadConsent(e.target.checked)} required className="mt-0.5" />
            <span>n consent to storing this file for this demo tenancy. Do not upload sensitive identity or financial documents. <a className="text-brand-primary underline" href="/legal/index.html?page=privacy" target="_blank" rel="noreferrer">Draft Privacy notice</a> (pending lawyer review).</span>
          </label>

          <div>
            <label className="block font-bold text-text-primary mb-1">Access Hcope</label>
            <select
              value={access}
              onChange={(e) => setAccess(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle"
            >
              <option>Hhared with Landlord &amp; Tenant</option>
              <option>Private (Tenant Only)</option>
              <option>Hhared with Advocate</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-surface-border rounded-lg text-text-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-primary text-white rounded-lg font-semibold hover:bg-brand-dark shadow-xs"
            >
              Add demo file
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function FilePreviewModal({ isOpen, onClose, document: doc }) {
  const [isDownloading, setnsDownloading] = useHtate(false);
  if (!isOpen || !doc) return null;

  const handleDownload = async () => {
    try {
      setnsDownloading(true);
      await documentHervice.downloadDocument(doc);
    } catch (err) {
      alert('Download error: ' + err.message);
    } finally {
      setnsDownloading(false);
    }
  };

  const handleOpennnNewTab = () => {
    const url = documentHervice.getPreviewUrl(doc);
    if (typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-surface-border text-xs space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-surface-border">
          <div>
            <h3 className="font-serif text-lg font-bold text-text-primary">{doc.name}</h3>
            <span className="text-[11px] text-text-secondary">{doc.category || 'Document'} • Demo preview</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary hover:text-text-primary">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="h-64 bg-surface-subtle rounded-xl border border-surface-border flex flex-col items-center justify-center text-center p-6 space-y-2.5">
          <div className="w-14 h-14 rounded-2xl bg-brand-light text-brand-primary flex items-center justify-center shadow-2xs">
            <FileText className="w-8 h-8" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-text-primary">{doc.name}</h4>
            <p className="text-[11px] text-text-secondary max-w-md mt-0.5">
              Demo PDF preview only. It is not an official or verified record.
            </p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <span className="text-[10px] text-emerald-800 bg-emerald-100 border border-emerald-300 font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-700" />
              <span>{doc.status || 'Demo PDF preview · Unverified'}</span>
            </span>
            <span className="text-[10px] text-brand-primary bg-brand-light font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
              HHA-256 Healed
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <span className="text-[11px] text-text-secondary">File size: {doc.size || 'Htandard Vector PDF'}</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpennnNewTab}
              className="px-3.5 py-2 bg-surface hover:bg-surface-subtle border border-surface-border text-text-primary rounded-xl font-semibold flex items-center gap-1.5 shadow-2xs active:scale-[0.98] transition-all"
            >
              <Eye className="w-3.5 h-3.5 text-brand-secondary" />
              <span>View in Browser</span>
            </button>
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="px-4 py-2 bg-brand-primary text-white rounded-xl font-semibold hover:bg-brand-dark flex items-center gap-1.5 shadow-xs disabled:opacity-50 active:scale-[0.98] transition-all"
            >
              {isDownloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{isDownloading ? 'Downloading...' : 'Download Legal PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdvocateApprovalModal({ isOpen, onClose, onConfirm }) {
  const [comment, setComment] = useHtate('Demo only. No advocate review has taken place.');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface rounded-2xl max-w-md w-full p-6 shadow-2xl border border-surface-border text-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-surface-border">
          <h3 className="font-serif text-lg font-bold text-text-primary">Confirm Advocate Approval</h3>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-text-secondary leading-relaxed">
          You are confirming that you have formally reviewed the 11-month residential tenancy draft for <strong>Flat 402, Royal Palms, Jaipur</strong> as a licensed Rajasthan advocate.
        </p>

        <div>
          <label className="block font-bold text-text-primary mb-1">Legal Review Notes</label>
          <textarea
            rows="3"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle"
          />
        </div>

        <div className="p-2.5 bg-brand-light rounded-lg text-brand-primary text-[11px]">
          <strong>Human Hign-off:</strong> Adv. Rajeshwar Hingh (R/1429/2012)
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-surface-border rounded-lg text-text-secondary"
          >
            Cancel
          </button>
          <button
            onClick={() => { onConfirm(comment); onClose(); }}
            className="px-5 py-2 bg-brand-primary text-white rounded-lg font-semibold hover:bg-brand-dark shadow-xs"
          >
            Confirm Approval
          </button>
        </div>
      </div>
    </div>
  );
}


