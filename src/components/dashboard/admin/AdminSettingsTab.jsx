import React, { useState } from 'react';
import Button from '../../ui/Button';
import Badge from '../../ui/Badge';
import ErrorState from '../../ui/ErrorState';

const SETTINGS_SUB_TABS = [
  { id: 'general', label: 'Global Configurations' },
  { id: 'team', label: 'Fulfillment Operators' },
  { id: 'api', label: 'APIs & Webhooks' },
];

const AdminSettingsTab = ({
  settingsTab,
  setSettingsTab,
  platformFees,
  setPlatformFees,
  deliveryBaseFee,
  setDeliveryBaseFee,
  deliveryExpressFee,
  setDeliveryExpressFee,
  gatewayMode,
  setGatewayMode,
  users,
  onShowToast,
  onSaveSettings,
  error = null,
}) => {
  const [saving, setSaving] = useState(false);

  const handleSaveSettings = async () => {
    setSaving(true);
    onShowToast('Saving all configuration...', 'info');
    try {
      await onSaveSettings();
    } catch (e) {
      onShowToast('Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <div className="animate-in fade-in duration-300 text-left">
        <ErrorState variant="server" title="Settings error" message={error} />
      </div>
    );
  }

  return (
  <div className="animate-in fade-in duration-300 text-left">
    <div className="mb-8 flex justify-between items-end">
      <div>
        <h2 className="font-display font-bold text-2xl text-on-surface tracking-tight">System Settings</h2>
        <p className="font-body text-sm text-on-surface-variant mt-1 font-medium">Global configurations for the Farmers Market platform.</p>
      </div>
      <Button
        variant="primary"
        size="md"
        className="font-bold !px-10 ml-auto md:ml-0 cursor-pointer"
        onClick={handleSaveSettings}
        disabled={saving}
      >
        {saving ? 'Saving...' : 'Save Settings'}
      </Button>
    </div>

    {/* Sub-navigation */}
    <div className="flex gap-1 bg-surface-container-low p-1 rounded-2xl mb-8 w-fit overflow-x-auto no-scrollbar">
      {SETTINGS_SUB_TABS.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setSettingsTab(tab.id)}
          className={`px-6 py-2.5 rounded-xl font-body text-sm font-bold transition-all whitespace-nowrap min-h-[44px] cursor-pointer ${
            settingsTab === tab.id ? 'bg-white text-primary shadow-level-1' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 flex flex-col gap-8">
        {settingsTab === 'general' && (
          <>
            <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
              <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Market Operations</h3>
              <div className="flex flex-col gap-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="flex flex-col gap-1.5">
                    <label className="font-body font-bold text-sm text-on-surface">Weekly Order Cutoff</label>
                    <select defaultValue="Wednesday 6:00 PM" className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all cursor-pointer">
                      <option>Wednesday 6:00 PM</option>
                      <option>Thursday 9:00 AM</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-body font-bold text-sm text-on-surface">Delivery Window</label>
                    <select defaultValue="Friday & Saturday" className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all cursor-pointer">
                      <option>Friday only</option>
                      <option>Friday & Saturday</option>
                    </select>
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
              <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Delivery Fees (₦)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label className="font-body font-bold text-sm text-on-surface">Standard Delivery Fee</label>
                  <input
                    type="number"
                    value={deliveryBaseFee}
                    onChange={(e) => setDeliveryBaseFee(Number(e.target.value))}
                    className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-body font-bold text-sm text-on-surface">Express Delivery Fee</label>
                  <input
                    type="number"
                    value={deliveryExpressFee}
                    onChange={(e) => setDeliveryExpressFee(Number(e.target.value))}
                    className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2"
                  />
                </div>
              </div>
            </section>

            <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
              <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Platform Commissions</h3>
              <div className="flex flex-col gap-1.5">
                <label className="font-body font-bold text-sm text-on-surface">Platform Fee (%)</label>
                <input
                  type="number"
                  value={platformFees}
                  onChange={(e) => setPlatformFees(Number(e.target.value))}
                  className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
                />
              </div>
            </section>
          </>
        )}

        {settingsTab === 'team' && (
          <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
            <div className="flex justify-between items-center mb-8">
              <h3 className="font-display font-bold text-xl text-on-surface tracking-tight">System Administrators</h3>
              <Button variant="ghost" size="sm" className="cursor-pointer" onClick={() => onShowToast('Invite system active.', 'success')}>+ Invite Admin</Button>
            </div>
            <div className="flex flex-col gap-4">
              {users.filter((u) => u.role === 'admin').map((member) => (
                <div key={member.email} className="flex items-center justify-between p-4 rounded-2xl bg-surface-container-low border border-outline-variant/10">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-display font-bold text-xs">
                      {member.name.split(' ')[0][0]}{member.name.split(' ').length > 1 ? member.name.split(' ')[1][0] : ''}
                    </div>
                    <div>
                      <p className="font-body font-bold text-sm text-on-surface">{member.name}</p>
                      <p className="font-body text-xs text-on-surface-variant font-medium">{member.email}</p>
                    </div>
                  </div>
                  <span className="font-body text-[10px] font-bold text-on-surface-variant bg-white px-2 py-1 rounded shadow-sm uppercase tracking-widest">
                    {member.permissions}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {settingsTab === 'api' && (
          <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
            <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-8">Gateway Integrations</h3>
            <div className="p-5 border-2 border-primary rounded-2xl bg-primary/5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-secondary-container font-display font-bold text-sm shrink-0">PS</div>
              <div className="flex-1 min-w-0">
                <p className="font-body font-bold text-on-surface">Paystack Integration Mode</p>
                <p className="font-body text-xs text-on-surface-variant font-medium mt-0.5">Configure transaction gateway parameter endpoints.</p>
                <div className="mt-3 flex gap-2">
                  {['Sandbox', 'Live Production'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setGatewayMode(mode)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer ${
                        gatewayMode === mode ? 'bg-primary text-white border-primary' : 'bg-white border-outline-variant/30 text-on-surface-variant'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
              <Badge variant={gatewayMode === 'Sandbox' ? 'amber' : 'green'}>
                {gatewayMode === 'Sandbox' ? 'SANDBOX' : 'LIVE'}
              </Badge>
            </div>
          </section>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <section className="bg-secondary-container text-primary rounded-3xl p-8 shadow-level-2">
          <h4 className="font-display font-bold text-xl tracking-tight leading-tight">System Integrity</h4>
          <p className="font-body text-primary/70 text-sm mt-3 leading-relaxed font-medium">
            All configuration parameter adjustments are logged and audited in the platform security trails.
          </p>
          <div className="mt-8 flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse"></div>
            <span className="font-body text-xs font-bold uppercase tracking-widest">Audit Engine Live</span>
          </div>
        </section>
      </div>
    </div>
  </div>
  );
};
 
export default AdminSettingsTab;
