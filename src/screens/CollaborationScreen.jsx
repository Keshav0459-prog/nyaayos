import React, { useState } from 'react';
import { ArrowLeft, UserPlus, Check, Clock, Copy, Send } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';

export default function CollaborationScreen({ data = {}, onNavigate, currentRole, onSwitchRole }) {
  const rawInvites = Array.isArray(data?.invitations) && data.invitations.length > 0
    ? data.invitations
    : [
        {
          id: 'inv-1',
          name: 'Arjun Sharma',
          email: 'arjun.sharma@example.com',
          role: 'Tenant',
          premises: 'Flat 402, Royal Palms, Jaipur',
          dateSent: '01 Aug 2024',
          status: 'Accepted'
        }
      ];
  const [invitations, setInvitations] = useState(rawInvites);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Tenant');
  const [inviteProperty, setInviteProperty] = useState('Flat 402, Royal Palms');

  const handleSendInvite = (e) => {
    e.preventDefault();
    if (!inviteEmail) return;
    const newInv = {
      id: 'inv-' + Date.now(),
      name: inviteEmail.split('@')[0],
      email: inviteEmail,
      role: inviteRole,
      premises: inviteProperty,
      dateSent: 'Today',
      status: 'Pending'
    };
    setInvitations([newInv, ...invitations]);
    setInviteEmail('');
    alert(`Demo only: no invitation was sent to ${inviteEmail}.`);
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-13-collaboration" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-5xl w-full">
        <div className="bg-surface rounded-2xl shadow-sm border border-surface-border p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('screen-5-landlord-dashboard')} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-serif text-2xl font-bold text-text-primary">Tenancy Collaboration &amp; Invites</h1>
                <p className="text-xs text-text-secondary mt-0.5">Invite co-tenants or landlords to view documents and acknowledge records.</p>
              </div>
            </div>
          </div>

          {/* Send invite form */}
          <form onSubmit={handleSendInvite} className="bg-surface-subtle p-4 sm:p-5 rounded-xl border border-surface-border space-y-3 text-xs">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Send New Invitation</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-text-primary mb-1">Email or Phone</label>
                <input
                  type="text"
                  placeholder="name@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-text-primary mb-1">Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                >
                  <option>Tenant</option>
                  <option>Co-Tenant / Roommate</option>
                  <option>Property Owner / Landlord</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-text-primary mb-1">Associated Property</label>
                <select
                  value={inviteProperty}
                  onChange={(e) => setInviteProperty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                >
                  <option>Flat 402, Royal Palms, Jaipur</option>
                  <option>Plot 12, Mansarovar Villa, Jaipur</option>
                  <option>Flat 108, Paota Residency, Jodhpur</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="px-4 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg font-semibold flex items-center gap-1.5 shadow-2xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Preview invite · Demo</span>
              </button>
            </div>
          </form>

          {/* Invitations Table */}
          <div className="space-y-3 text-xs">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Invitation Status</h3>
            <div className="overflow-x-auto border border-surface-border rounded-xl">
              <table className="w-full text-left min-w-[500px]">
                <thead className="bg-surface-subtle text-text-secondary uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Invited Member</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Premises</th>
                    <th className="py-2.5 px-3">Date Sent</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {invitations.map((inv) => (
                    <tr key={inv.id} className="hover:bg-surface-subtle/40 transition-colors">
                      <td className="py-2.5 px-3">
                        <span className="font-bold text-text-primary block">{inv.name}</span>
                        <span className="text-[11px] text-text-secondary">{inv.email}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 bg-brand-light text-brand-primary rounded font-bold text-[10px]">
                          {inv.role}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-text-secondary">{inv.premises}</td>
                      <td className="py-2.5 px-3 text-text-secondary">{inv.dateSent}</td>
                      <td className="py-2.5 px-3">
                        <span className={`font-bold text-xs ${inv.status === 'Accepted' ? 'text-brand-secondary' : 'text-accent-warm'}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {inv.status === 'Pending' ? (
                          <button
                            onClick={() => alert(`Invite resent to ${inv.email}`)}
                            className="text-brand-primary font-bold hover:underline"
                          >
                            Resend
                          </button>
                        ) : (
                          <span className="text-text-secondary text-[11px]">Active</span>
                        )}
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



