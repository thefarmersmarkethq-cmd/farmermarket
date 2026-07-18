import React from 'react';
import Button from '../../ui/Button';
import Skeleton from '../../ui/Skeleton';
import EmptyState from '../../ui/EmptyState';
import ErrorState from '../../ui/ErrorState';

const renderBadge = (status) => {
  let classes = '';
  if (['Active'].includes(status)) classes = 'bg-primary/10 text-primary';
  else if (['Suspended'].includes(status)) classes = 'bg-error/10 text-error';
  else classes = 'bg-surface-container text-on-surface-variant';
  return (
    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${classes}`}>
      {status}
    </span>
  );
};

const AdminUsersTab = ({ users, editingUser, setEditingUser, onSaveUser, onShowToast, onInviteUser, inviteEmail = '', setInviteEmail = () => {}, showInviteModal = false, setShowInviteModal = () => {}, loading = false, error = null, onRetry }) => {
  if (loading) {
    return (
      <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Active User Registry</h3>
        <div className="flex flex-col gap-4">
          <Skeleton variant="order-row" count={5} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="animate-in fade-in duration-200">
        <ErrorState variant="server" title="Failed to load users" message={error} onRetry={onRetry} />
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Active User Registry</h3>
        <EmptyState icon="👥" title="No users found" />
      </div>
    );
  }

  return (
  <>
    <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="font-display font-bold text-xl text-on-surface tracking-tight">Active User Registry</h3>
          <p className="font-body text-xs text-on-surface-variant font-medium mt-1">Configure global user levels, roles, and administrative operator keys.</p>
        </div>
        <Button variant="ghost" size="sm" className="!px-4 font-bold border border-outline-variant/30" onClick={() => setShowInviteModal(true)}>
          + Add Operator
        </Button>
      </div>

      {/* Mobile Card View */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden mb-6">
        {users.map((u) => (
          <div key={u.id} className="bg-surface-container-low border border-outline-variant/10 rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-body font-bold text-sm text-on-surface">{u.name}</p>
                <span className="text-xs text-on-surface-variant">{u.email}</span>
              </div>
              {renderBadge(u.status)}
            </div>
            <div className="flex justify-between items-center text-xs font-semibold text-on-surface-variant border-t border-outline-variant/10 pt-3">
              <span>Role: <strong className={`font-bold uppercase tracking-wider ${u.role === 'admin' ? 'text-primary' : 'text-on-surface-variant'}`}>{u.role}</strong></span>
              <span>Scope: <strong className="text-on-surface font-semibold">{u.permissions}</strong></span>
            </div>
            <div className="flex justify-end border-t border-outline-variant/10 pt-3 mt-1">
                <button onClick={() => { setEditingUser(u); onShowToast('Opening scope editor.', 'info'); }} className="font-body text-xs text-primary font-bold hover:underline cursor-pointer">Edit Scope</button>
              </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto no-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant/30 font-body text-xs text-on-surface-variant font-bold">
              <th className="pb-3">User</th>
              <th className="pb-3">System Access Role</th>
              <th className="pb-3">Permissions Scope</th>
              <th className="pb-3">Account Status</th>
              <th className="pb-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-outline-variant/10 font-body text-sm hover:bg-background/40 transition-colors">
                <td className="py-4">
                  <p className="font-bold text-on-surface">{u.name}</p>
                  <span className="text-xs text-on-surface-variant">{u.email}</span>
                </td>
                <td className="py-4">
                  <span className={`text-xs font-bold uppercase tracking-wider ${u.role === 'admin' ? 'text-primary' : 'text-on-surface-variant'}`}>{u.role}</span>
                </td>
                <td className="py-4 font-semibold text-on-surface-variant text-xs">{u.permissions}</td>
                <td className="py-4">{renderBadge(u.status)}</td>
                <td className="py-4 text-right">
                  <button onClick={() => { setEditingUser(u); onShowToast('Opening scope editor.', 'info'); }} className="font-body text-xs text-primary font-bold hover:underline cursor-pointer">Edit Scope</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    {/* Invite Operator Modal */}
    {showInviteModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 md:p-8 shadow-level-3 border border-outline-variant/30 text-left">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-display font-bold text-xl text-on-surface">Invite New Operator</h3>
            <button onClick={() => setShowInviteModal(false)} className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer" aria-label="Close">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Operator Email Address</label>
              <input
                type="email"
                required
                placeholder="operator@farmconnect.ng"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20"
              />
            </div>
            <Button variant="primary" size="lg" className="w-full font-bold" onClick={onInviteUser}>
              Send Invite
            </Button>
          </div>
        </div>
      </div>
    )}

    {/* Edit User Modal */}
    {editingUser && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 md:p-8 shadow-level-3 border border-outline-variant/30 text-left">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-display font-bold text-xl text-on-surface">Manage User Scope</h3>
            <button onClick={() => setEditingUser(null)} className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer" aria-label="Close">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <form onSubmit={onSaveUser} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">User Name</label>
              <input
                type="text"
                disabled
                value={editingUser.name}
                className="w-full px-4 py-2.5 rounded-xl border border-outline bg-background font-body text-sm font-semibold opacity-70 cursor-not-allowed"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">System Role</label>
              <select
                value={editingUser.role}
                onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20"
              >
                <option value="customer">customer</option>
                <option value="vendor">vendor</option>
                <option value="admin">admin</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Permissions Scope / Title</label>
              <input
                type="text"
                value={editingUser.permissions}
                onChange={(e) => setEditingUser({ ...editingUser, permissions: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Account Status</label>
              <select
                value={editingUser.status}
                onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20"
              >
                <option value="Active">Active</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full mt-4 font-bold">Save User Scope</Button>
          </form>
        </div>
      </div>
    )}
  </>
  );
};
 
export default AdminUsersTab;
