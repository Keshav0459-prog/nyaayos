import React from 'react';

export default function App() {
  return (
    <main className="min-h-screen bg-canvas text-text-primary flex items-center justify-center px-6 py-16">
      <section className="max-w-xl text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-primary">NyaayOS Rent Shield</p>
        <h1 className="mt-4 font-serif text-4xl font-bold">The pilot is not open yet</h1>
        <p className="mt-5 text-base leading-7 text-text-secondary">
          Registration and tenancy data collection are disabled while launch, security, and legal review gates remain incomplete.
        </p>
        <p className="mt-3 text-sm leading-6 text-text-secondary">
          No account, payment, identity, or tenancy information is accepted on this page.
        </p>
        <a className="mt-8 inline-flex text-brand-primary underline" href="/legal/index.html?page=privacy">
          Read the privacy notice
        </a>
      </section>
    </main>
  );
}
