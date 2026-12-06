import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft, Scale, MessageSquare, Award, Mic, MicOff,
  Send, CheckCircle2, FileText, Globe, ShieldCheck, RefreshCw
} from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { apiRequest, formatPaise } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { userPreferencesCache } from '../lib/userPreferencesCache';

const LABELS = {
  en: {
    title: 'Legal Notices, Mediation & Rental Certificate',
    subtitle: 'Year 1–2 Legal Tools: Notices, Section 22F(3) Rent Authority Applications, Advocate Mediation & Rental History',
    tabNotice: 'Legal Notice & Sec 22F(3)',
    tabMediation: 'Mediation Room',
    tabCertificate: 'Rental History Certificate',
    draftHeading: 'Draft Legal Notice or Section 22F(3) Application',
    voiceBtn: 'Dictate Hindi Voice Note',
    listeningBtn: 'Stop Dictation (Listening in Hindi...)',
    submitNotice: 'Submit for Advocate Review',
    mediationHeading: 'Three-Party Mediation Room (Tenant / Owner / Advocate)',
    sendMsg: 'Send Message',
    certHeading: 'Verified Rental History Certificate (Consent-Based)'
  },
  hi: {
    title: 'कानूनी नोटिस, मध्यस्थता कक्ष और किराया प्रमाणपत्र',
    subtitle: 'राजस्थान किराया नियंत्रण अधिनियम 2001: नोटिस, धारा 22F(3) आवेदन, अधिवक्ता मध्यस्थता और किराया इतिहास',
    tabNotice: 'कानूनी नोटिस व धारा 22F(3)',
    tabMediation: 'मध्यस्थता कक्ष',
    tabCertificate: 'किराया इतिहास प्रमाणपत्र',
    draftHeading: 'कानूनी नोटिस या धारा 22F(3) किराया प्राधिकरण आवेदन लिखें',
    voiceBtn: 'हिंदी वॉइस नोट रिकॉर्ड करें',
    listeningBtn: 'रिकॉर्डिंग रोकें (हिंदी सुन रहे हैं...)',
    submitNotice: 'अधिवक्ता समीक्षा के लिए भेजें',
    mediationHeading: 'त्रि-पक्षीय मध्यस्थता कक्ष (किरायेदार / मकान मालिक / अधिवक्ता)',
    sendMsg: 'संदेश भेजें',
    certHeading: 'सत्यापित किराया इतिहास प्रमाणपत्र (सहमति-आधारित)'
  }
};

export default function LegalMediationScreen({ onNavigate, currentRole, onSwitchRole }) {
  const { currentUser } = useAuth();
  const cachedPrefs = userPreferencesCache.get(currentUser?.uid);
  const [lang, setLang] = useState(cachedPrefs.language === 'hi' ? 'hi' : 'en');
  const [activeTab, setActiveTab] = useState(cachedPrefs.legalTab || 'notices');
  const [tenancies, setTenancies] = useState([]);
  const [tenancyId, setTenancyId] = useState(cachedPrefs.selectedTenancyId || '');
  const [notices, setNotices] = useState([]);
  const [messages, setMessages] = useState([]);
  const [certificate, setCertificate] = useState(null);

  // Notice form
  const [noticeType, setNoticeType] = useState('legal_notice');
  const [subject, setSubject] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [voiceTranscriptHi, setVoiceTranscriptHi] = useState('');
  const [isListening, setIsListening] = useState(false);

  // Mediation form
  const [chatInput, setChatInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const t = LABELS[lang];

  const loadTenancies = useCallback(async () => {
    const list = await apiRequest('/api/tenancies');
    const arr = Array.isArray(list) ? list : [];
    setTenancies(arr);
    setTenancyId(curr => curr || arr[0]?.id || arr[0]?.tenancyId || '');
  }, []);

  const loadTabDetails = useCallback(async (id) => {
    if (!id) return;
    const [noticeRows, medRows, certData] = await Promise.all([
      apiRequest(`/api/legal-notices?tenancyId=${encodeURIComponent(id)}`).catch(() => []),
      apiRequest(`/api/mediation?tenancyId=${encodeURIComponent(id)}`).catch(() => []),
      apiRequest(`/api/rental-history-certificate?tenancyId=${encodeURIComponent(id)}`).catch(() => null)
    ]);
    setNotices(Array.isArray(noticeRows) ? noticeRows : []);
    setMessages(Array.isArray(medRows) ? medRows : []);
    setCertificate(certData);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadTenancies()
      .catch(err => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [loadTenancies]);

  useEffect(() => {
    if (tenancyId) loadTabDetails(tenancyId);
  }, [tenancyId, loadTabDetails]);

  useEffect(() => {
    if (currentUser?.uid) {
      userPreferencesCache.set(currentUser.uid, { language: lang, legalTab: activeTab, selectedTenancyId: tenancyId });
    }
  }, [currentUser?.uid, lang, activeTab, tenancyId]);

  const applyTemplate = (type) => {
    setNoticeType(type);
    if (type === 'section_22f3_application') {
      setSubject('Application before Rent Authority u/s 22F(3) — Rajasthan Rent Control Act, 2001');
      setBodyText(
        'Before the Rent Authority, Jaipur District:\n' +
        'Subject: Application under Section 22F(3) for formal tenancy record & security deposit compliance.\n' +
        '1. The applicant is a party to the written tenancy recorded on NyaayOS.\n' +
        '2. Relief sought: Directions for compliance with agreed deposit/rent terms and inspection record.'
      );
    } else {
      setSubject('Formal Legal Notice — Security Deposit & Tenancy Terms Compliance');
      setBodyText(
        'NOTICE UNDER RAJASTHAN RENT CONTROL ACT, 2001:\n' +
        'You are hereby requested to acknowledge the mutual tenancy ledger / condition report records within 7 days of receipt of this notice.'
      );
    }
  };

  const toggleHindiVoiceDictation = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Browser SpeechRecognition is not available in this browser; please type Hindi notes directly in the Hindi Voice Note box.');
      return;
    }
    if (isListening) {
      setIsListening(false);
      return;
    }
    setError('');
    const recognition = new SpeechRec();
    recognition.lang = 'hi-IN';
    recognition.interimResults = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => {
      setIsListening(false);
      setError('Microphone permission denied or unavailable; you can type Hindi notes manually.');
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setVoiceTranscriptHi(prev => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.start();
  };

  const handleNoticeSubmit = async (e) => {
    e.preventDefault();
    if (!tenancyId) return;
    setSaving(true); setError(''); setStatusMsg('');
    try {
      await apiRequest('/api/legal-notices', {
        method: 'POST',
        body: JSON.stringify({ tenancyId, noticeType, subject, bodyText, voiceTranscriptHi })
      });
      setSubject(''); setBodyText(''); setVoiceTranscriptHi('');
      setStatusMsg('Submitted to SQLite and queued for verified advocate review.');
      await loadTabDetails(tenancyId);
    } catch (err) {
      setError(err.message || 'Unable to submit notice.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdvocateReview = async (noticeId, status) => {
    setSaving(true); setError(''); setStatusMsg('');
    try {
      await apiRequest(`/api/legal-notices/${encodeURIComponent(noticeId)}/review`, {
        method: 'POST',
        body: JSON.stringify({ status, advocateNotes: `Reviewed by ${currentUser?.displayName || 'Advocate'}` })
      });
      setStatusMsg(`Notice marked as ${status}.`);
      await loadTabDetails(tenancyId);
    } catch (err) {
      setError(err.message || 'Unable to record advocate review.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendMediation = async (e) => {
    e.preventDefault();
    if (!tenancyId || !chatInput.trim()) return;
    setSaving(true); setError('');
    try {
      await apiRequest('/api/mediation', {
        method: 'POST',
        body: JSON.stringify({ tenancyId, message: chatInput.trim(), language: lang })
      });
      setChatInput('');
      await loadTabDetails(tenancyId);
    } catch (err) {
      setError(err.message || 'Unable to post mediation message.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar
        currentScreen="screen-20-legal-mediation"
        onNavigate={onNavigate}
        currentRole={currentRole}
        onSwitchRole={onSwitchRole}
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl w-full">
        <header className="bg-surface rounded-2xl p-5 sm:p-6 border border-surface-border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              onClick={() => onNavigate(currentRole === 'landlord' ? 'screen-5-landlord-dashboard' : currentRole === 'advocate' ? 'screen-11-advocate-workspace' : 'screen-4-tenant-dashboard')}
              className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary mt-0.5"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-serif text-2xl font-bold text-text-primary flex items-center gap-2">
                <Scale className="w-5 h-5 text-brand-primary" />
                <span>{t.title}</span>
              </h1>
              <p className="text-xs text-text-secondary mt-0.5">{t.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(prev => (prev === 'en' ? 'hi' : 'en'))}
              className="px-3 py-2 rounded-xl border border-surface-border bg-surface-subtle hover:bg-surface text-xs font-semibold flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-brand-primary" />
              <span>{lang === 'en' ? 'हिंदी में देखें' : 'Switch to English'}</span>
            </button>
            <button
              onClick={() => loadTabDetails(tenancyId)}
              className="p-2 rounded-xl border border-surface-border hover:bg-surface-subtle"
              aria-label="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </header>

        {error && <p role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{error}</p>}
        {statusMsg && <p role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{statusMsg}</p>}

        {/* Tenancy Selector & Tabs */}
        <div className="bg-surface rounded-2xl p-4 border border-surface-border shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <label className="font-bold text-text-primary">Active Case / Tenancy:</label>
            <select
              value={tenancyId}
              onChange={(e) => setTenancyId(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-surface-border bg-surface-subtle"
            >
              {tenancies.map(item => (
                <option key={item.id || item.tenancyId} value={item.id || item.tenancyId}>
                  {item.propertyName || item.city} ({item.tenancyId || item.id})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveTab('notices')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${activeTab === 'notices' ? 'bg-brand-primary text-white' : 'bg-surface-subtle text-text-primary'}`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t.tabNotice}</span>
            </button>
            <button
              onClick={() => setActiveTab('mediation')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${activeTab === 'mediation' ? 'bg-brand-primary text-white' : 'bg-surface-subtle text-text-primary'}`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{t.tabMediation}</span>
            </button>
            <button
              onClick={() => setActiveTab('certificate')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${activeTab === 'certificate' ? 'bg-brand-primary text-white' : 'bg-surface-subtle text-text-primary'}`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>{t.tabCertificate}</span>
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-text-secondary">Loading legal workspace...</p>
        ) : activeTab === 'notices' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleNoticeSubmit} className="lg:col-span-7 bg-surface rounded-2xl p-5 border border-surface-border shadow-xs space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-surface-border">
                <h2 className="font-serif text-lg font-bold text-text-primary">{t.draftHeading}</h2>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => applyTemplate('legal_notice')} className="px-2.5 py-1 rounded-lg bg-surface-subtle border border-surface-border font-semibold">
                    Notice Template
                  </button>
                  <button type="button" onClick={() => applyTemplate('section_22f3_application')} className="px-2.5 py-1 rounded-lg bg-brand-light text-brand-primary font-semibold">
                    Sec 22F(3) Template
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Filing Type</label>
                <select value={noticeType} onChange={(e) => setNoticeType(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle">
                  <option value="legal_notice">Legal Notice (Advocate Review)</option>
                  <option value="section_22f3_application">Rent Authority Application — Section 22F(3)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  placeholder="e.g. Deposit refund notice or Section 22F(3) Rent Authority application"
                  className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Draft Content</label>
                <textarea
                  rows={6}
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  required
                  placeholder="Enter factual details, dates, and relief sought..."
                  className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle"
                />
              </div>

              <div className="p-3 bg-surface-subtle rounded-xl border border-surface-border space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-text-primary">Hindi Voice Note / हिंदी नोट (Speech-to-Text)</label>
                  <button
                    type="button"
                    onClick={toggleHindiVoiceDictation}
                    className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 ${isListening ? 'bg-red-600 text-white' : 'bg-brand-light text-brand-primary'}`}
                  >
                    {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{isListening ? t.listeningBtn : t.voiceBtn}</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={voiceTranscriptHi}
                  onChange={(e) => setVoiceTranscriptHi(e.target.value)}
                  placeholder="बोलकर या टाइप करके हिंदी में विवरण जोड़ें..."
                  className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface"
                />
              </div>

              <button
                type="submit"
                disabled={saving || currentRole === 'advocate'}
                className="w-full py-2.5 bg-brand-primary hover:bg-brand-dark text-white rounded-xl font-semibold disabled:opacity-50"
              >
                {t.submitNotice}
              </button>
            </form>

            <div className="lg:col-span-5 bg-surface rounded-2xl p-5 border border-surface-border shadow-xs space-y-3 text-xs">
              <h3 className="font-serif text-lg font-bold text-text-primary">Submitted Notices &amp; Applications</h3>
              {notices.length === 0 ? (
                <p className="text-text-secondary">No notices or Section 22F(3) applications recorded for this tenancy yet.</p>
              ) : notices.map(item => (
                <div key={item.id} className="p-3.5 rounded-xl border border-surface-border bg-surface-subtle space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-text-primary">{item.subject}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-light text-brand-primary uppercase">
                      {item.status}
                    </span>
                  </div>
                  <p className="text-text-secondary whitespace-pre-line">{item.bodyText}</p>
                  {item.voiceTranscriptHi && (
                    <p className="text-[11px] bg-surface p-2 rounded border border-surface-border">
                      <strong>Hindi Note:</strong> {item.voiceTranscriptHi}
                    </p>
                  )}
                  {currentRole === 'advocate' && item.status === 'submitted_for_review' && (
                    <div className="flex gap-2 pt-1">
                      <button onClick={() => handleAdvocateReview(item.id, 'advocate_reviewed')} className="px-3 py-1 bg-brand-primary text-white rounded-lg font-semibold">
                        Approve Draft
                      </button>
                      <button onClick={() => handleAdvocateReview(item.id, 'changes_requested')} className="px-3 py-1 border border-surface-border rounded-lg font-semibold">
                        Request Changes
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === 'mediation' ? (
          <section className="bg-surface rounded-2xl p-5 sm:p-6 border border-surface-border shadow-xs space-y-4 text-xs">
            <h2 className="font-serif text-lg font-bold text-text-primary">{t.mediationHeading}</h2>
            <div className="space-y-2.5 max-h-80 overflow-y-auto p-3 bg-surface-subtle rounded-xl border border-surface-border">
              {messages.length === 0 ? (
                <p className="text-text-secondary">No mediation messages yet. Start a structured settlement discussion below.</p>
              ) : messages.map(m => (
                <div key={m.id} className="p-3 rounded-xl bg-surface border border-surface-border space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-text-primary">
                      {m.senderName} <span className="text-[10px] uppercase bg-brand-light text-brand-primary px-2 py-0.5 rounded-full ml-1">{m.senderRole}</span>
                    </span>
                    <span className="text-[10px] text-text-secondary">{new Date(m.createdAt).toLocaleString('en-IN')}</span>
                  </div>
                  <p className="text-text-primary">{m.message}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendMediation} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Write a settlement proposal or mediation response..."
                className="flex-1 px-3 py-2.5 rounded-xl border border-surface-border bg-surface-subtle"
              />
              <button type="submit" disabled={saving || !chatInput.trim()} className="px-4 py-2.5 bg-brand-primary text-white rounded-xl font-semibold flex items-center gap-1.5 disabled:opacity-50">
                <Send className="w-3.5 h-3.5" />
                <span>{t.sendMsg}</span>
              </button>
            </form>
          </section>
        ) : (
          <section className="bg-surface rounded-2xl p-6 sm:p-8 border-2 border-brand-primary/30 shadow-sm space-y-5 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-light text-brand-primary px-2.5 py-0.5 rounded-full">
                  Year 2 Feature • Consent-Based Verification
                </span>
                <h2 className="font-serif text-2xl font-bold text-text-primary mt-1">{t.certHeading}</h2>
              </div>
              <ShieldCheck className="w-8 h-8 text-emerald-600 shrink-0" />
            </div>

            {certificate ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-surface-subtle border border-surface-border">
                    <span className="text-[10px] uppercase font-bold text-text-secondary block">Tenant / Resident</span>
                    <span className="font-bold text-sm text-text-primary">{certificate.tenantName}</span>
                    <span className="block text-[11px] text-text-secondary mt-0.5">{certificate.propertyName}, {certificate.city}</span>
                  </div>
                  <div className="p-4 rounded-xl bg-surface-subtle border border-surface-border">
                    <span className="text-[10px] uppercase font-bold text-text-secondary block">Verified Payments</span>
                    <span className="font-serif text-xl font-bold text-brand-primary numeral-tabular">
                      {certificate.acknowledgedPaymentsCount} / {certificate.recordedPaymentsCount} Acknowledged
                    </span>
                    <span className="block text-[11px] text-text-secondary mt-0.5">
                      Total Recorded: {formatPaise(certificate.totalRecordedPaise)}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-surface-subtle border border-surface-border">
                    <span className="text-[10px] uppercase font-bold text-text-secondary block">Dispute Status</span>
                    <span className="font-bold text-sm text-text-primary">{certificate.disputeStatus}</span>
                    <span className="block text-[11px] text-text-secondary mt-0.5">Cert ID: {certificate.certificateId}</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      Cryptographic Verification Hash (QR / Audit Seal)
                    </span>
                    <code className="text-[11px] text-emerald-800 break-all block mt-1">{certificate.verificationHash}</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-brand-primary text-white rounded-xl font-semibold shrink-0"
                  >
                    Print / Save Certificate
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-text-secondary">Select a tenancy above to view its consent-based Rental History Certificate.</p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
