import React, { useState } from 'react';
import { ArrowLeft, Bell, Check, Gavel, Receipt, Calendar } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';

export default function NotificationsScreen({ data = {}, onNavigate, currentRole, onSwitchRole }) {
  const rawNotifs = Array.isArray(data?.notifications) && data.notifications.length > 0
    ? data.notifications
    : [
        {
          id: 'notif-1',
          type: 'advocate',
          title: 'Advocate Review In Progress',
          message: 'Demo example only. No advocate review has occurred.',
          time: '2 hours ago',
          read: false
        },
        {
          id: 'notif-2',
          type: 'payment',
          title: 'Demo rent receipt preview',
          message: 'Sample ledger entry only; no payment verification or signed receipt exists.',
          time: '3 days ago',
          read: true
        }
      ];
  const [notifications, setNotifications] = useState(rawNotifs);

  const markAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-14-notifications" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-4xl w-full">
        <div className="bg-surface rounded-2xl shadow-sm border border-surface-border p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('screen-4-tenant-dashboard')} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-serif text-2xl font-bold text-text-primary">In-App Notifications</h1>
                <p className="text-xs text-text-secondary mt-0.5">Important tenancy alerts, review updates, and document reminders.</p>
              </div>
            </div>
            <button
              onClick={markAllRead}
              className="text-xs text-brand-secondary font-bold hover:underline"
            >
              Mark all as read
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {notifications.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-xl border flex items-start gap-3 transition-colors ${
                  item.read 
                    ? 'bg-surface-subtle border-surface-border' 
                    : 'bg-brand-light/30 border-brand-primary/30'
                }`}
              >
                {item.type === 'advocate' ? (
                  <Gavel className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                ) : item.type === 'payment' ? (
                  <Receipt className="w-5 h-5 text-brand-secondary shrink-0 mt-0.5" />
                ) : (
                  <Calendar className="w-5 h-5 text-accent-warm shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-text-primary block">{item.title}</span>
                    <span className="text-[10px] text-text-secondary">{item.time}</span>
                  </div>
                  <p className="text-[11px] text-text-secondary leading-relaxed">{item.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}



