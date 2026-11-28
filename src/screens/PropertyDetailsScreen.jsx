import React, { useState } from 'react';
import { ArrowLeft, Building, Upload, Check, AlertCircle } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { propertyService } from '../services/propertyService';
import { useAuth } from '../context/AuthContext';

export default function PropertyDetailsScreen({ onNavigate, currentRole, onSwitchRole, onPropertyAdded }) {
  const { currentUser } = useAuth();
  const [name, setName] = useState('Royal Palms Apartments');
  const [unit, setUnit] = useState('Flat 402, 4th Floor');
  const [type, setType] = useState('Residential Apartment');
  const [city, setCity] = useState('Jaipur');
  const [pin, setPin] = useState('302001');
  const [address, setAddress] = useState('Plot No. 18-A, Bhagwan Das Road, C-Scheme, Ashok Nagar, Jaipur');
  const [capacity, setCapacity] = useState('Sole Owner / Title Holder');
  const [kNumber, setKNumber] = useState('JVVNL-902182019');
  const [rent, setRent] = useState(28500);
  const [deposit, setDeposit] = useState(57000);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedback('');
    try {
      const created = await propertyService.createProperty(currentUser?.uid || 'landlord-default', {
        name,
        unit,
        type,
        city,
        pin,
        address,
        capacity,
        kNumber,
        rent,
        deposit
      });
      if (onPropertyAdded) {
        onPropertyAdded(created);
      }
      setFeedback('Property successfully registered in Rajasthan registry.');
      setTimeout(() => {
        onNavigate('screen-5-landlord-dashboard');
      }, 700);
    } catch (err) {
      setFeedback(err.message || 'Failed to register property.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-6-property-details" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-4xl w-full">
        <div className="bg-surface rounded-2xl shadow-sm border border-surface-border p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('screen-5-landlord-dashboard')} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-serif text-2xl font-bold text-text-primary">Property Information Registry</h1>
                <p className="text-xs text-text-secondary mt-0.5">Register residential premises for tenancy documentation in Rajasthan.</p>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase px-2.5 py-1 bg-brand-light text-brand-primary rounded-full self-start sm:self-auto">
              Rajasthan Premises
            </span>
          </div>

          {feedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>{feedback}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-text-primary mb-1">Property Name / Complex</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-text-primary mb-1">Unit / Flat / House Number</label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-text-primary mb-1">Property Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                >
                  <option>Residential Apartment</option>
                  <option>Independent House / Villa</option>
                  <option>Builder Floor</option>
                  <option>Studio Apartment</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-text-primary mb-1">Rajasthan City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                >
                  <option>Jaipur</option>
                  <option>Jodhpur</option>
                  <option>Udaipur</option>
                  <option>Kota</option>
                  <option>Ajmer</option>
                  <option>Bikaner</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-text-primary mb-1">PIN Code</label>
                <input
                  type="text"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-text-primary mb-1">Complete Street Address</label>
              <textarea
                rows="2"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-text-primary mb-1">Ownership / Management Capacity</label>
                <select
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                >
                  <option>Sole Owner / Title Holder</option>
                  <option>Joint Owner</option>
                  <option>Power of Attorney (POA) Holder</option>
                  <option>Authorized Property Manager</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-text-primary mb-1">Electricity Consumer / K Number (Optional)</label>
                <input
                  type="text"
                  value={kNumber}
                  onChange={(e) => setKNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 bg-surface-subtle rounded-xl border border-surface-border space-y-2">
              <span className="font-bold text-text-primary block">Property Title Deed / Municipal Receipt</span>
              <p className="text-[11px] text-text-secondary leading-relaxed">
                Attach proof of ownership (registered sale deed, property tax receipt, or allotment letter) for private document verification.
              </p>
              <button
                type="button"
                onClick={() => alert('Proof document attached successfully.')}
                className="px-3.5 py-1.5 bg-surface border border-surface-border rounded text-text-primary font-medium hover:bg-surface-subtle flex items-center gap-1.5 shadow-2xs"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Attach Proof Document</span>
              </button>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
              <button
                type="button"
                onClick={() => onNavigate('screen-5-landlord-dashboard')}
                className="px-4 py-2 border border-surface-border rounded-lg text-text-secondary hover:text-text-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg font-semibold shadow-xs disabled:opacity-60"
              >
                {isSubmitting ? 'Saving...' : 'Save Property Details'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}


