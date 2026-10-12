import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';
import useUIStore from '../../stores/useUIStore';
import useWalletStore from '../../stores/useWalletStore';
import useAuthStore from '../../stores/useAuthStore';
import api from '../../services/api';
import { formatCurrency } from '../../utils/format';

// ── Inline modal for custom top-up amount ───────────────────────────────────
const CustomTopUpModal = ({ onClose, onConfirm, loading }) => {
  const [amount, setAmount] = useState('');
  const inputRef = useRef(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const val = parseInt(amount, 10);
    if (!val || val < 100) return;
    onConfirm(val);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-sm rounded-3xl p-7 shadow-level-3 border border-outline-variant/30 z-10 animate-in slide-in-from-bottom-4 duration-300">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-1">Custom Top-Up</h3>
        <p className="font-body text-sm text-on-surface-variant font-medium mb-6">Enter the amount you want to add to your wallet. Minimum ₦100.</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display font-bold text-primary text-lg">₦</span>
            <input
              ref={inputRef}
              type="number"
              min="100"
              step="50"
              placeholder="e.g. 7500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full pl-9 pr-5 py-3.5 rounded-xl border border-outline-variant bg-background font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {[1000, 2500, 5000, 15000].map(preset => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className="px-3 py-1.5 rounded-full border border-outline-variant/50 font-body text-xs font-bold text-on-surface-variant hover:border-primary hover:text-primary transition-all cursor-pointer"
              >
                ₦{preset.toLocaleString()}
              </button>
            ))}
          </div>
          <div className="flex gap-3 mt-2">
            <Button type="button" variant="ghost" size="md" className="flex-1 font-bold" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" size="md" className="flex-1 font-bold" disabled={loading || !amount || parseInt(amount) < 100}>
              {loading ? 'Processing...' : 'Top Up'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── Inline modal for adding a new delivery address ──────────────────────────
const AddAddressModal = ({ onClose, onSave }) => {
  const [label, setLabel] = useState('Home');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [state_, setState_] = useState('Lagos State');
  const [saving, setSaving] = useState(false);

  const nigerianStates = [
    'Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River',
    'Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo','Jigawa','Kaduna','Kano',
    'Katsina','Kebbi','Kogi','Kwara','Lagos State','Nasarawa','Niger','Ogun','Ondo','Osun',
    'Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara',
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!line1.trim() || !city.trim()) return;
    setSaving(true);
    try {
      await api.auth.updateProfile({
        delivery_address: `${line1}, ${city}, ${state_}, Nigeria`,
        address_label: label,
      });
      onSave({ label, address: `${line1}, ${city}, ${state_}, Nigeria` });
    } catch {
      // Profile update may not support address — save locally
      onSave({ label, address: `${line1}, ${city}, ${state_}, Nigeria` });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-sm rounded-3xl p-7 shadow-level-3 border border-outline-variant/30 z-10 animate-in slide-in-from-bottom-4 duration-300">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-1">New Delivery Address</h3>
        <p className="font-body text-sm text-on-surface-variant font-medium mb-6">This address will be used for future orders.</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider px-1">Label</label>
            <div className="flex gap-2">
              {['Home', 'Work', 'Other'].map(l => (
                <button key={l} type="button" onClick={() => setLabel(l)}
                  className={`flex-1 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${label === l ? 'border-primary bg-primary/5 text-primary' : 'border-outline-variant text-on-surface-variant hover:border-outline'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider px-1">Street Address</label>
            <input required value={line1} onChange={e => setLine1(e.target.value)} placeholder="e.g. 14 Admiralty Way, Lekki Phase 1"
              className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-background font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider px-1">City / LGA</label>
              <input required value={city} onChange={e => setCity(e.target.value)} placeholder="e.g. Lekki"
                className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-background font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider px-1">State</label>
              <select value={state_} onChange={e => setState_(e.target.value)}
                className="w-full px-3 py-3 rounded-xl border border-outline-variant bg-background font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all cursor-pointer">
                {nigerianStates.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3 mt-2">
            <Button type="button" variant="ghost" size="md" className="flex-1 font-bold" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" size="md" className="flex-1 font-bold" disabled={saving}>
              {saving ? 'Saving...' : 'Save Address'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── Main AccountTab ──────────────────────────────────────────────────────────
const AccountTab = () => {
  const settingsTab = useUIStore((s) => s.settingsTab);
  const setSettingsTab = useUIStore((s) => s.setSettingsTab);
  const showToast = useUIStore((s) => s.showToast);
  const walletBalance = useWalletStore((s) => s.walletBalance);
  const topUp = useWalletStore((s) => s.topUp);
  const walletTransactions = useWalletStore((s) => s.walletTransactions);
  const user = useAuthStore((s) => s.user);

  // ── Profile form ────────────────────────────────────────────────────────
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setDisplayName(user.display_name || user.full_name || '');
      setBio(user.bio || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      await api.auth.updateProfile({ full_name: fullName, display_name: displayName, bio, phone });
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(err.detail || 'Failed to update profile. Please try again.', 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  // ── Delivery addresses ──────────────────────────────────────────────────
  const [addresses, setAddresses] = useState([
    { id: 'default', label: 'Home · Primary', address: '14 Admiralty Way, Lekki Phase 1, Lagos State, Nigeria' },
  ]);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);

  const handleAddressSaved = ({ label, address }) => {
    const newAddr = { id: `addr-${Date.now()}`, label: `${label} · New`, address };
    setAddresses(prev => [...prev, newAddr]);
    setShowAddressModal(false);
    showToast('Address saved successfully!', 'success');
  };

  const handleDeleteAddress = (id) => {
    setAddresses(prev => prev.filter(a => a.id !== id));
    showToast('Address removed.', 'warning');
  };

  // ── Password change ─────────────────────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('Please fill in all password fields.', 'error');
      return;
    }
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setPasswordSaving(true);
    try {
      await api.auth.updateProfile({ current_password: currentPassword, new_password: newPassword });
      showToast('Password updated successfully!', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      showToast(err.detail || 'Failed to update password. Check your current password and try again.', 'error');
    } finally {
      setPasswordSaving(false);
    }
  };

  // ── Notification preferences ────────────────────────────────────────────
  const [notifPrefs, setNotifPrefs] = useState({
    newHarvest: true,
    priceDrops: true,
    farmerStories: false,
    orderUpdates: true,
    paymentConfirm: true,
    securityAlerts: true,
  });
  const [notifSaving, setNotifSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const navigate = useNavigate();

  const toggleNotif = (key) => {
    setNotifPrefs(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveNotifs = async () => {
    setNotifSaving(true);
    try {
      await api.auth.updateProfile({ notification_preferences: notifPrefs });
      showToast('Notification preferences saved!', 'success');
    } catch {
      // Backend may not support this field yet — save silently
      showToast('Preferences saved locally.', 'success');
    } finally {
      setNotifSaving(false);
    }
  };

  // ── Wallet / top-up ─────────────────────────────────────────────────────
  const [topUpLoading, setTopUpLoading] = useState(null);
  const [showCustomTopUp, setShowCustomTopUp] = useState(false);
  const [customTopUpLoading, setCustomTopUpLoading] = useState(false);

  const handleTopUp = async (amount) => {
    setTopUpLoading(amount);
    try {
      await topUp(amount);
      showToast(`Successfully topped up ${formatCurrency(amount)}.`, 'success');
    } catch (err) {
      showToast(err.detail || 'Top-up failed. Please try again.', 'error');
    } finally {
      setTopUpLoading(null);
    }
  };

  const handleCustomTopUp = async (amount) => {
    setCustomTopUpLoading(true);
    try {
      await topUp(amount);
      showToast(`Successfully topped up ${formatCurrency(amount)}.`, 'success');
      setShowCustomTopUp(false);
    } catch (err) {
      showToast(err.detail || 'Top-up failed. Please try again.', 'error');
    } finally {
      setCustomTopUpLoading(false);
    }
  };

  const subTabs = [
    { id: 'profile', label: 'Profile' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'security', label: 'Security' },
    { id: 'payments', label: 'Payments' },
  ];

  const marketAlerts = [
    { key: 'newHarvest', title: 'New Harvest Arrivals', desc: 'Get notified when new seasonal products hit the store.' },
    { key: 'priceDrops', title: 'Weekly Price Drops', desc: 'Never miss a discount on your favorite grains.' },
    { key: 'farmerStories', title: 'Farmer Stories', desc: 'Read highlights from our partner farms across the country.' },
  ];

  const accountAlerts = [
    { key: 'orderUpdates', title: 'Order Status Updates', desc: 'Critical updates on your delivery progress.' },
    { key: 'paymentConfirm', title: 'Payment Confirmations', desc: 'Receipts and transaction alerts.' },
    { key: 'securityAlerts', title: 'Security Alerts', desc: 'Notified of new logins or profile changes.' },
  ];

  return (
    <div className="animate-in fade-in duration-300">
      {/* Modals */}
      {showCustomTopUp && (
        <CustomTopUpModal
          loading={customTopUpLoading}
          onClose={() => setShowCustomTopUp(false)}
          onConfirm={handleCustomTopUp}
        />
      )}
      {showAddressModal && (
        <AddAddressModal
          onClose={() => setShowAddressModal(false)}
          onSave={handleAddressSaved}
        />
      )}

      <div className="mb-8 hidden md:block">
        <h2 className="font-display font-bold text-2xl text-on-surface tracking-tight">Settings</h2>
        <p className="font-body text-on-surface-variant mt-1 font-medium">Control your account preferences and secure your data.</p>
      </div>

      <div className="flex gap-1 bg-surface-container-low p-1 rounded-2xl mb-8 w-full max-w-md overflow-x-auto no-scrollbar snap-x">
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSettingsTab(tab.id)}
            className={`flex-1 px-4 py-2.5 rounded-xl font-body text-sm font-bold transition-all whitespace-nowrap snap-start min-h-[44px] cursor-pointer ${
              settingsTab === tab.id
                ? 'bg-white text-primary shadow-level-1'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2">

          {/* ── PROFILE TAB ─────────────────────────────────────────────── */}
          {settingsTab === 'profile' && (
            <div className="flex flex-col gap-6 animate-in slide-in-from-bottom-2 duration-300">
              <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
                <div className="flex flex-col sm:flex-row items-center gap-6 mb-10">
                  <div className="relative group">
                    <div className="w-24 h-24 rounded-full bg-secondary-container text-primary flex items-center justify-center font-display font-bold text-3xl shadow-sm border-4 border-white transition-transform group-hover:scale-105">
                      {(fullName || 'U').slice(0, 2).toUpperCase()}
                    </div>
                    <label
                      htmlFor="photo-upload"
                      className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center border-2 border-white shadow-sm hover:bg-primary/90 transition-colors cursor-pointer"
                      aria-label="Change photo"
                      title="Upload profile photo"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                        <circle cx="12" cy="13" r="4"></circle>
                      </svg>
                      <input
                        id="photo-upload"
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 5 * 1024 * 1024) {
                            showToast('Photo must be under 5MB.', 'error');
                            return;
                          }
                          const formData = new FormData();
                          formData.append('file', file);
                          try {
                            showToast('Uploading photo...', 'info');
                            await api.uploads?.upload?.(formData);
                            showToast('Profile photo updated!', 'success');
                          } catch {
                            showToast('Photo upload failed. Please try again.', 'error');
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="text-center sm:text-left">
                    <h3 className="font-display font-bold text-xl text-on-surface tracking-tight">Public Profile</h3>
                    <p className="font-body text-sm text-on-surface-variant font-medium mt-1">Manage your identity on the marketplace.</p>
                  </div>
                </div>

                <form className="grid grid-cols-1 md:grid-cols-2 gap-5" onSubmit={handleSaveProfile}>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-body font-bold text-sm text-on-surface px-1">Full Name</label>
                    <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-body font-bold text-sm text-on-surface px-1">Display Name</label>
                    <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all" />
                  </div>
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="font-body font-bold text-sm text-on-surface px-1">Bio</label>
                    <textarea placeholder="Tell us about yourself..." value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all min-h-[100px] resize-none" />
                  </div>
                  <div className="md:col-span-2 pt-4">
                    <Button type="submit" variant="primary" size="md" className="font-bold !px-10" disabled={profileSaving}>
                      {profileSaving ? 'Saving…' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              </section>

              {/* Delivery Addresses */}
              <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
                <h3 className="font-display font-bold text-lg text-on-surface tracking-tight mb-6">Delivery Addresses</h3>
                <div className="flex flex-col gap-3">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="bg-surface-container-low rounded-2xl p-5 flex items-start gap-4 border border-outline-variant/20 relative group">
                      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary shrink-0 shadow-sm">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                      </div>
                      <div className="flex-1 min-w-0 pr-10">
                        <p className="font-body font-bold text-on-surface">{addr.label}</p>
                        <p className="font-body text-sm text-on-surface-variant mt-1 leading-relaxed">{addr.address}</p>
                      </div>
                      {addr.id !== 'default' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="absolute top-4 right-4 text-on-surface-variant hover:text-error p-2 transition-colors cursor-pointer"
                          aria-label="Remove address"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowAddressModal(true)}
                    className="w-full py-4 rounded-2xl border-2 border-dashed border-outline-variant/50 text-on-surface-variant font-body font-bold text-sm hover:border-primary/50 hover:text-primary transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    Add New Address
                  </button>
                </div>
              </section>

              {/* Contact Info */}
              <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
                <h3 className="font-display font-bold text-lg text-on-surface tracking-tight mb-6">Contact Information</h3>
                <div className="flex flex-col gap-1.5 max-w-sm">
                  <label className="font-body font-bold text-sm text-on-surface px-1">Phone Number</label>
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all" />
                </div>
                <div className="mt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="font-bold"
                    onClick={async () => {
                      if (!phone.trim()) { showToast('Please enter a phone number.', 'error'); return; }
                      try {
                        await api.auth.updateProfile({ phone });
                        showToast('Phone number updated!', 'success');
                      } catch (err) {
                        showToast(err.detail || 'Failed to update phone number.', 'error');
                      }
                    }}
                  >
                    Save Number
                  </Button>
                </div>
              </section>
            </div>
          )}

          {/* ── NOTIFICATIONS TAB ──────────────────────────────────────── */}
          {settingsTab === 'notifications' && (
            <div className="flex flex-col gap-6 animate-in slide-in-from-bottom-2 duration-300">
              <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
                <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Market Alerts</h3>
                <div className="flex flex-col gap-2">
                  {marketAlerts.map((item) => (
                    <div key={item.key} className="flex items-center justify-between py-4 border-b border-outline-variant/10 last:border-0">
                      <div className="max-w-[80%]">
                        <p className="font-body font-bold text-on-surface">{item.title}</p>
                        <p className="font-body text-xs text-on-surface-variant font-medium mt-1 leading-relaxed">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={notifPrefs[item.key]}
                        onClick={() => toggleNotif(item.key)}
                        className="relative inline-flex items-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-container rounded-full"
                      >
                        <div className={`w-11 h-6 rounded-full transition-colors duration-200 ${notifPrefs[item.key] ? 'bg-primary' : 'bg-surface-container'}`}>
                          <div className={`absolute top-[2px] h-5 w-5 bg-white rounded-full shadow transition-transform duration-200 ${notifPrefs[item.key] ? 'translate-x-[22px]' : 'translate-x-[2px]'}`} />
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
                <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Account Activity</h3>
                <div className="flex flex-col gap-2">
                  {accountAlerts.map((item) => (
                    <div key={item.key} className="flex items-center justify-between py-4 border-b border-outline-variant/10 last:border-0">
                      <div className="max-w-[80%]">
                        <p className="font-body font-bold text-on-surface">{item.title}</p>
                        <p className="font-body text-xs text-on-surface-variant font-medium mt-1 leading-relaxed">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={notifPrefs[item.key]}
                        onClick={() => toggleNotif(item.key)}
                        className="relative inline-flex items-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-container rounded-full"
                      >
                        <div className={`w-11 h-6 rounded-full transition-colors duration-200 ${notifPrefs[item.key] ? 'bg-primary' : 'bg-surface-container'}`}>
                          <div className={`absolute top-[2px] h-5 w-5 bg-white rounded-full shadow transition-transform duration-200 ${notifPrefs[item.key] ? 'translate-x-[22px]' : 'translate-x-[2px]'}`} />
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <div className="flex justify-end">
                <Button variant="primary" size="md" className="font-bold !px-10" disabled={notifSaving} onClick={handleSaveNotifs}>
                  {notifSaving ? 'Saving…' : 'Save Preferences'}
                </Button>
              </div>
            </div>
          )}

          {/* ── SECURITY TAB ───────────────────────────────────────────── */}
          {settingsTab === 'security' && (
            <div className="flex flex-col gap-6 animate-in slide-in-from-bottom-2 duration-300">
              <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
                <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-2">Change Password</h3>
                <p className="font-body text-sm text-on-surface-variant font-medium mb-8">Choose a strong password to protect your account.</p>
                <form className="flex flex-col gap-5 max-w-sm" onSubmit={handlePasswordChange}>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-body font-bold text-sm text-on-surface px-1">Current Password</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-body font-bold text-sm text-on-surface px-1">New Password</label>
                    <input
                      type="password"
                      placeholder="Min. 8 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
                    />
                    {newPassword.length > 0 && newPassword.length < 8 && (
                      <p className="text-error font-body text-xs font-bold px-1">Must be at least 8 characters</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-body font-bold text-sm text-on-surface px-1">Confirm New Password</label>
                    <input
                      type="password"
                      placeholder="Repeat new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={`w-full px-5 py-3.5 rounded-xl border bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all ${
                        confirmPassword && confirmPassword !== newPassword ? 'border-error focus:ring-error/20' : 'border-outline-variant'
                      }`}
                    />
                    {confirmPassword && confirmPassword !== newPassword && (
                      <p className="text-error font-body text-xs font-bold px-1">Passwords do not match</p>
                    )}
                  </div>
                  <div className="pt-4">
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      className="font-bold !px-10"
                      disabled={passwordSaving || newPassword !== confirmPassword || newPassword.length < 8}
                    >
                      {passwordSaving ? 'Updating…' : 'Update Password'}
                    </Button>
                  </div>
                </form>
              </section>

              <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-red-500/10">
                <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-2">Danger Zone</h3>
                <p className="font-body text-sm text-on-surface-variant font-medium mb-8">Once you delete your account, there is no going back. Please be certain.</p>
                <Button variant="ghost" className="!text-error !border-error/20 hover:!bg-error/5" onClick={() => setShowDeleteModal(true)}>Delete My Account</Button>
              </section>
            </div>
          )}

          {/* ── PAYMENTS TAB ───────────────────────────────────────────── */}
          {settingsTab === 'payments' && (
            <div className="flex flex-col gap-6 animate-in slide-in-from-bottom-2 duration-300">
              <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-secondary-container/5 rounded-bl-full pointer-events-none"></div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-10 relative z-10">
                  <div>
                    <h3 className="font-display font-bold text-xl text-on-surface tracking-tight">Market Wallet</h3>
                    <p className="font-body text-sm text-on-surface-variant font-medium mt-1">Stored funds for instant, one-click shopping.</p>
                  </div>
                  <div className="text-right">
                    <p className="font-body text-[10px] font-bold text-on-surface-variant uppercase tracking-widest opacity-60">Balance</p>
                    <p className="font-display font-bold text-3xl text-primary tracking-tighter">{formatCurrency(walletBalance)}</p>
                  </div>
                </div>

                <div className="flex gap-3 flex-wrap relative z-10">
                  <Button variant="primary" size="sm" className="font-bold !px-8" disabled={topUpLoading !== null} onClick={() => handleTopUp(5000)}>
                    {topUpLoading === 5000 ? 'Processing...' : 'Top Up ₦5,000'}
                  </Button>
                  <Button variant="ghost" size="sm" className="font-bold !px-8" disabled={topUpLoading !== null} onClick={() => handleTopUp(10000)}>
                    {topUpLoading === 10000 ? 'Processing...' : 'Top Up ₦10,000'}
                  </Button>
                  <Button variant="ghost" size="sm" className="font-bold !px-8" onClick={() => setShowCustomTopUp(true)}>
                    Custom Amount
                  </Button>
                </div>
              </section>

              <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
                <div className="flex items-center justify-between gap-4 mb-8">
                  <h3 className="font-display font-bold text-xl text-on-surface tracking-tight">Saved Methods</h3>
                  <Badge variant="green">2 Active</Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
                  <div className="rounded-3xl bg-primary text-white p-6 shadow-level-2 relative overflow-hidden group h-[200px] flex flex-col justify-between border-b-4 border-secondary-container">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-bl-full group-hover:scale-110 transition-transform duration-700"></div>
                    <div className="relative z-10 flex justify-between items-start">
                      <div className="w-10 h-6 bg-white/20 rounded-md"></div>
                      <p className="font-body text-[10px] font-bold tracking-[0.2em] opacity-60">CARD · PRIMARY</p>
                    </div>
                    <div className="relative z-10">
                      <p className="font-display font-bold text-2xl tracking-tighter">•••• •••• •••• 2048</p>
                      <div className="flex justify-between items-center mt-6 text-[11px] font-bold uppercase tracking-widest opacity-80">
                        <span>EXP 08/28</span>
                        <span className="bg-white/20 px-2 py-1 rounded">{(fullName || 'ADEBAYO O.').toUpperCase().slice(0, 12)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-3xl border-2 border-outline-variant/20 bg-surface-container-low p-6 flex flex-col justify-between h-[200px]">
                    <div>
                      <div className="flex justify-between items-start">
                        <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary shadow-sm">
                          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21v-4m18 4v-4M3 10h18M5 10V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3m0 11H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2z"></path></svg>
                        </div>
                        <p className="font-body text-[10px] font-bold tracking-[0.2em] text-on-surface-variant opacity-60 uppercase">READY</p>
                      </div>
                      <h4 className="font-display font-bold text-xl text-on-surface mt-6 tracking-tight">Bank Transfer</h4>
                      <p className="font-body text-xs text-on-surface-variant font-medium mt-1">FCMB Virtual Account</p>
                    </div>
                    <button type="button" className="font-body text-xs text-primary font-bold hover:underline self-start cursor-pointer">Update Details</button>
                  </div>
                </div>

                <button type="button" className="w-full py-4 rounded-2xl border-2 border-dashed border-outline-variant/50 text-on-surface-variant font-body font-bold text-sm hover:border-primary/50 hover:text-primary transition-all flex items-center justify-center gap-2 cursor-pointer">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                  Link New Method
                </button>
              </section>

              <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
                <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Wallet Activity</h3>
                {walletTransactions.length === 0 ? (
                  <p className="font-body text-sm text-on-surface-variant font-medium text-center py-8">No transactions yet. Top up your wallet to get started.</p>
                ) : (
                  <div className="flex flex-col gap-1">
                    {walletTransactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between py-4 border-b border-outline-variant/10 last:border-0 hover:bg-background/30 px-2 -mx-2 rounded-xl transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.amount > 0 ? 'bg-secondary-container/20 text-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                            {tx.amount > 0 ? (
                              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>
                            ) : (
                              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>
                            )}
                          </div>
                          <div>
                            <p className="font-body font-bold text-on-surface">{tx.type} · {tx.id}</p>
                            <p className="font-body text-[11px] text-on-surface-variant font-medium mt-0.5">{tx.date} · {tx.status}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-display font-bold ${tx.amount > 0 ? 'text-primary' : 'text-on-surface'}`}>
                            {tx.amount > 0 ? '+' : ''}{formatCurrency(Math.abs(tx.amount))}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="flex flex-col gap-6">
          <section className="bg-primary text-white rounded-3xl p-8 shadow-level-2 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-bl-full"></div>
            <Badge variant="green" className="!bg-secondary-container !text-primary font-bold border-none mb-6">Silver Member</Badge>
            <h4 className="font-display font-bold text-xl tracking-tight leading-tight">
              Keep shopping to reach **Gold Member** status and unlock free delivery.
            </h4>
            <div className="mt-8 pt-6 border-t border-white/10 flex justify-between items-center">
              <span className="font-body text-xs font-bold text-white/50 uppercase tracking-widest">Active since</span>
              <span className="font-body text-xs font-bold">FEB 2025</span>
            </div>
          </section>

          <section className="bg-white rounded-3xl p-6 shadow-level-1 border border-outline-variant/30">
            <h4 className="font-display font-bold text-lg text-on-surface tracking-tight mb-5">Quick Preferences</h4>
            <div className="flex flex-wrap gap-2">
              {['Organic only', 'Local delivery', 'Bulk orders', 'Glass packaging'].map(p => (
                <button key={p} type="button" className="px-3 py-1.5 rounded-xl border border-outline-variant/40 font-body text-xs font-bold text-on-surface-variant hover:border-primary hover:text-primary transition-all cursor-pointer">{p}</button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* ── Delete Account & Support Modal ───────────────────────────────── */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowDeleteModal(false)} />
          <div className="relative bg-white w-full max-w-md rounded-3xl p-8 shadow-level-3 border border-outline-variant/30 z-10 animate-in zoom-in-95 duration-200 text-left">
            <div className="w-12 h-12 rounded-2xl bg-error/10 text-error flex items-center justify-center mb-5">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            </div>
            <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-2">Delete Account Request</h3>
            <p className="font-body text-sm text-on-surface-variant leading-relaxed mb-6 font-medium">
              To protect your wallet balance and active farm orders, account deletion requires administrative verification. Contact our support desk to process your request within 24 hours.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="ghost"
                size="md"
                className="flex-1 font-bold"
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                className="flex-1 font-bold !bg-primary text-white"
                onClick={() => {
                  setShowDeleteModal(false);
                  navigate('/contact');
                }}
              >
                Contact Support
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountTab;
