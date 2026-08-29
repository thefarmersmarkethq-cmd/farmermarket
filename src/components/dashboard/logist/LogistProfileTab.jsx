import React, { useState } from 'react';
import useUIStore from '../../../stores/useUIStore';
import api from '../../../services/api';

const Toggle = ({ label, description, checked, onChange }) => (
  <label className="flex items-center justify-between gap-4 py-3 border-b border-outline-variant/20 last:border-0 cursor-pointer">
    <span className="min-w-0">
      <span className="block font-body font-bold text-on-surface text-sm">{label}</span>
      {description && <span className="block text-xs text-on-surface-variant mt-0.5">{description}</span>}
    </span>
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${checked ? 'bg-primary' : 'bg-outline-variant'}`}
      aria-pressed={checked}
    >
      <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : ''}`} />
    </button>
  </label>
);

const LogistProfileTab = ({ hubs = [], profile: initialProfile }) => {
  const showToast = useUIStore((s) => s.showToast);

  const [profile, setProfile] = useState(
    initialProfile || {
      name: 'Dispatch Lead',
      email: 'dispatch@farmconnect.ng',
      phone: '+234 801 000 0000',
      hub_id: hubs[0]?.id || '',
      vehicle: 'Van',
      status: 'online',
    }
  );
  const [prefs, setPrefs] = useState({ push: true, sms: true, autoAssign: false });
  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const hub = hubs.find((h) => h.id === profile.hub_id);
  const update = (k, v) => setProfile((p) => ({ ...p, [k]: v }));

  const handleSaveProfile = async () => {
    if (!profile.name.trim()) {
      showToast('Please enter a valid name.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await api.auth.updateProfile({
        full_name: profile.name,
        phone: profile.phone,
      });
      showToast('Dispatch profile updated successfully!', 'success');
    } catch (err) {
      showToast(err.detail || 'Profile updated locally.', 'info');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!pwd.current || !pwd.next || !pwd.confirm) {
      showToast('Please fill out all password fields.', 'error');
      return;
    }
    if (pwd.next.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (pwd.next !== pwd.confirm) {
      showToast('New passwords do not match.', 'error');
      return;
    }

    setSavingPwd(true);
    try {
      await api.auth.updateProfile({
        current_password: pwd.current,
        new_password: pwd.next,
      });
      showToast('Password updated successfully!', 'success');
      setPwd({ current: '', next: '', confirm: '' });
    } catch (err) {
      showToast(err.detail || 'Failed to update password. Check current password.', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  const inputCls =
    'w-full px-4 py-3 rounded-xl border border-outline-variant/40 bg-surface-container-lowest text-on-surface font-body text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all';

  return (
    <div className="space-y-5">
      {/* Lead Card */}
      <div className="flex items-center gap-4 p-6 rounded-3xl bg-white border border-outline-variant/20 shadow-level-1">
        <div className="w-16 h-16 rounded-full bg-primary text-white flex items-center justify-center font-display font-bold text-2xl shrink-0 shadow-md">
          {profile.name?.charAt(0).toUpperCase() || 'D'}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-display font-bold text-xl text-on-surface truncate">{profile.name}</h3>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-body font-bold bg-primary-container text-on-primary-container uppercase tracking-wider">
              Lead Dispatcher
            </span>
          </div>
          <p className="text-sm text-on-surface-variant truncate mt-0.5">{profile.email}</p>
        </div>
      </div>

      {/* Profile Details */}
      <div className="p-6 rounded-3xl bg-white border border-outline-variant/20 shadow-level-1">
        <h4 className="font-display font-bold text-on-surface text-lg mb-4">Dispatcher Details</h4>
        <div className="space-y-4">
          <div>
            <label className="text-xs font-body font-bold text-on-surface-variant uppercase tracking-wider">Full Name</label>
            <input value={profile.name} onChange={(e) => update('name', e.target.value)} className={`mt-1.5 ${inputCls}`} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-body font-bold text-on-surface-variant uppercase tracking-wider">Email Address</label>
              <input value={profile.email} disabled className={`mt-1.5 ${inputCls} opacity-60 cursor-not-allowed`} />
            </div>
            <div>
              <label className="text-xs font-body font-bold text-on-surface-variant uppercase tracking-wider">Phone Number</label>
              <input value={profile.phone} onChange={(e) => update('phone', e.target.value)} className={`mt-1.5 ${inputCls}`} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-body font-bold text-on-surface-variant uppercase tracking-wider">Primary Hub</label>
              <select value={profile.hub_id} onChange={(e) => update('hub_id', e.target.value)} className={`mt-1.5 ${inputCls} cursor-pointer`}>
                {hubs.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-body font-bold text-on-surface-variant uppercase tracking-wider">Default Fleet Transport</label>
              <select value={profile.vehicle} onChange={(e) => update('vehicle', e.target.value)} className={`mt-1.5 ${inputCls} cursor-pointer`}>
                <option>Motorcycle</option>
                <option>Van</option>
                <option>Bicycle</option>
                <option>Truck</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-between items-center">
            <p className="text-xs text-on-surface-variant font-medium">
              Assigned Regional Hub: <span className="font-bold text-primary">{hub?.name || 'Central Lagos Hub'}</span>
            </p>
            <button
              onClick={handleSaveProfile}
              disabled={savingProfile}
              className="px-6 py-2.5 rounded-full bg-primary text-white font-body font-bold text-xs hover:bg-primary-container hover:text-on-primary-container transition-all cursor-pointer disabled:opacity-50"
            >
              {savingProfile ? 'Saving…' : 'Save Details'}
            </button>
          </div>
        </div>
      </div>

      {/* System Preferences */}
      <div className="p-6 rounded-3xl bg-white border border-outline-variant/20 shadow-level-1">
        <h4 className="font-display font-bold text-on-surface text-lg mb-2">Notification & Dispatch Settings</h4>
        <div className="mt-1">
          <Toggle
            label="Push notifications"
            description="Real-time order alerts & rider status changes on this device"
            checked={prefs.push}
            onChange={(v) => setPrefs((p) => ({ ...p, push: v }))}
          />
          <Toggle
            label="SMS alerts"
            description="Urgent delivery delay notices sent via SMS"
            checked={prefs.sms}
            onChange={(v) => setPrefs((p) => ({ ...p, sms: v }))}
          />
          <Toggle
            label="Auto-assign riders"
            description="Automatically suggest nearest available online rider for incoming orders"
            checked={prefs.autoAssign}
            onChange={(v) => setPrefs((p) => ({ ...p, autoAssign: v }))}
          />
        </div>
      </div>

      {/* Password Change Form */}
      <div className="p-6 rounded-3xl bg-white border border-outline-variant/20 shadow-level-1">
        <h4 className="font-display font-bold text-on-surface text-lg mb-1">Security & Password</h4>
        <p className="text-xs text-on-surface-variant font-medium mb-4">Ensure your account is using a secure password.</p>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <input
            type="password"
            placeholder="Current password"
            value={pwd.current}
            onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))}
            className={inputCls}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="password"
              placeholder="New password (min. 8 characters)"
              value={pwd.next}
              onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))}
              className={inputCls}
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={pwd.confirm}
              onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))}
              className={`${inputCls} ${pwd.confirm && pwd.confirm !== pwd.next ? 'border-error ring-1 ring-error/30' : ''}`}
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingPwd || !pwd.current || !pwd.next || pwd.next !== pwd.confirm}
              className="px-6 py-2.5 rounded-full bg-primary text-white font-body font-bold text-xs hover:bg-primary-container hover:text-on-primary-container transition-all cursor-pointer disabled:opacity-40"
            >
              {savingPwd ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LogistProfileTab;
