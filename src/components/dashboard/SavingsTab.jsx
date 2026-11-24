import React, { useEffect, useRef, useState } from 'react';
import api from '../../services/api';
import Button from '../ui/Button';
import { formatCurrency } from '../../utils/format';
import { savingsDays, toKobo } from '../../utils/savings';

export default function SavingsTab({ embedded = false }) {
  const [status, setStatus] = useState(null);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [date, setDate] = useState('');
  const [interest, setInterest] = useState(false);
  const [amounts, setAmounts] = useState({});
  const [expanded, setExpanded] = useState(false);
  const operations = useRef(new Map());
  const keyFor = (signature) => {
    if (!operations.current.has(signature)) operations.current.set(signature, crypto.randomUUID());
    return operations.current.get(signature);
  };
  const refresh = async () => {
    setLoading(true); setError(''); setStatus(null);
    try {
      const availability = await api.savings.status();
      if (typeof availability?.enabled !== 'boolean') throw new Error('Savings service is unavailable.');
      setStatus(availability);
      if (availability.enabled && availability.account_ready) {
        const list = await api.savings.list();
        if (!Array.isArray(list)) throw new Error('Unable to load savings plans.');
        setGoals(list);
      } else setGoals([]);
    } catch (err) {
      setStatus(null); setGoals([]);
      setError([404, 503].includes(err.status) ? 'Target savings is awaiting activation. Please try again later.' : err.detail || err.message || 'Unable to load savings.');
    } finally { setLoading(false); }
  };
  useEffect(() => { refresh(); }, []);
  const submit = async (event, goal) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const payload = goal ? { amount: toKobo(amounts[goal.id] || '') } : {
        name: name.trim(), target_amount_kobo: toKobo(target), target_date: date, interest_enabled: interest,
      };
      if (!goal) {
        if (!name.trim()) throw new Error('Enter a goal name.');
        savingsDays(date);
      }
      const signature = JSON.stringify([goal?.id || 'create', payload]);
      const key = keyFor(signature);
      if (goal) {
        const result = await api.savings.fund(goal.id, payload.amount, key);
        if (!['pending', 'success'].includes(result?.status)) throw new Error('Transfer status unknown. Refresh before retrying.');
        setMessage(result.status === 'pending' ? 'Transfer submitted. Your balance will update after confirmation.' : 'Transfer confirmed.');
        setAmounts((old) => ({ ...old, [goal.id]: '' }));
      } else {
        const created = await api.savings.create(payload, key);
        if (!created?.id) throw new Error('Goal creation status unknown. Refresh before retrying.');
        setName(''); setTarget(''); setDate(''); setMessage('Savings goal created.');
      }
      operations.current.delete(signature);
      await refresh();
    } catch (err) { setError(err.detail || err.message || 'Unable to process request. Refresh before retrying.'); }
    finally { setBusy(false); }
  };
  const inputClass = 'mt-2 w-full rounded-xl border border-outline-variant px-4 py-3 bg-white';
  const ready = status?.enabled && status?.account_ready;
  const totalSaved = goals.reduce((total, goal) => total + goal.balance_kobo, 0);
  if (embedded && !expanded) return <div className="wallet-savings-preview">
    <div className="wallet-card-topline"><span className="wallet-eyebrow">TARGET SAVINGS</span><span className="wallet-savings-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg></span></div>
    <h3>Make room for your<br className="hidden sm:block" /> next market day.</h3>
    <p className="wallet-savings-caption">Set a food budget. Build it up, one saving at a time.</p>
    {loading ? <p role="status" className="wallet-savings-summary">Loading savings…</p> : ready ? <>
      <div className="wallet-savings-summary"><strong>{formatCurrency(totalSaved / 100)}</strong><span>saved across {goals.length} {goals.length === 1 ? 'goal' : 'goals'}</span></div>
      {goals[0] && <div className="wallet-goal-preview"><div><span>{goals[0].name}</span><span>{Math.min(100, Math.round(goals[0].balance_kobo / goals[0].target_amount_kobo * 100) || 0)}%</span></div><progress max="100" value={Math.min(100, goals[0].balance_kobo / goals[0].target_amount_kobo * 100 || 0)} aria-label={goals[0].name + ' progress'} /></div>}
    </> : <p className="wallet-savings-summary text-sm">{error || (status?.enabled ? 'Complete verification to start saving.' : 'Savings activation pending.')}</p>}
    <button type="button" className="wallet-savings-action" onClick={() => setExpanded(true)}>{ready ? 'Manage savings' : 'View savings details'}<span aria-hidden="true">↗</span></button>
    <p className="wallet-savings-note">Powered by Cowrywise · separate from your shopping balance</p>
  </div>;
  return <div className="flex flex-col gap-6 font-body">
    <div className="flex flex-wrap justify-between gap-4 items-start">
      <div><h2 className="font-display font-bold text-3xl">Target Savings</h2>
        <p className="mt-2 text-on-surface-variant">Save towards your next food purchase with Cowrywise.</p></div>
      <div className="flex flex-wrap gap-2"><Button onClick={refresh} disabled={loading || busy} variant="ghost">Refresh savings</Button>{embedded && <Button variant="ghost" onClick={() => setExpanded(false)}>Close savings</Button>}</div>
    </div>
    {error && <p role="alert" className="rounded-xl p-4 bg-error/10 text-error">{error}</p>}
    {message && <p role="status" className="rounded-xl p-4 bg-primary/10 text-primary">{message}</p>}
    {loading ? <p role="status">Loading savings…</p> : !ready ? <section className="bg-white p-6 rounded-3xl border border-outline-variant">
      <h3 className="font-display text-xl font-bold">{status?.enabled ? 'Complete your savings verification' : 'Savings activation pending'}</h3>
      <p className="mt-3">{status?.message || (status?.enabled ? 'Your verified Cowrywise investment account must be connected before you can save. Contact support to complete setup.' : 'Target savings will be available once our savings service is connected.')}</p>
      <a className="inline-block mt-4 text-primary underline" href="/contact">Contact support</a>
    </section> : <>
      {status.mode === 'sandbox' && <p className="p-4 rounded-xl bg-secondary-container/20">Sandbox savings — no real money is moved.</p>}
      <section className="bg-white p-6 rounded-3xl border border-outline-variant/40">
        <h3 className="font-display text-xl font-bold">Create a savings goal</h3>
        <p className="mt-2">Savings are locked until maturity, for at least 90 days. Funding comes from your Cowrywise wallet. Transfer fees may apply.</p>
        <form onSubmit={(e) => submit(e)} className="mt-5 grid sm:grid-cols-2 gap-4">
          <label>Goal name<input className={inputClass} required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label>Target amount (₦)<input className={inputClass} required type="number" min="0.01" step="0.01" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
          <label>Target date<input className={inputClass} required type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label className="flex items-center gap-3"><input type="checkbox" checked={interest} onChange={(e) => setInterest(e.target.checked)} />Enable interest</label>
          <Button type="submit" disabled={busy} className="sm:col-span-2">{busy ? 'Processing…' : 'Create goal'}</Button>
        </form>
      </section>
      <div className="grid lg:grid-cols-2 gap-5">
        {goals.length === 0 && <p>You have no savings goals yet.</p>}
        {goals.map((goal) => <section key={goal.id} className="bg-white p-6 rounded-3xl border border-outline-variant/40">
          <h3 className="font-display font-bold text-xl">{goal.name}</h3>
          <p className="mt-3 text-primary text-2xl font-bold">{formatCurrency(goal.balance_kobo / 100)}</p>
          <p className="mt-1">of {formatCurrency(goal.target_amount_kobo / 100)} target</p>
          <progress className="w-full mt-4 accent-primary" max="100" value={Math.min(100, Math.max(0, goal.balance_kobo / goal.target_amount_kobo * 100 || 0))} aria-label={goal.name + ' progress'} />
          <p className="mt-3">Matures: {goal.maturity_date} · {goal.status}</p>
          {goal.status === 'active' && <form onSubmit={(e) => submit(e, goal)} className="mt-4 flex flex-wrap gap-3 items-end">
            <label className="flex-1 min-w-0">Add to savings (₦)<input className={inputClass} type="number" min="0.01" step="0.01" required value={amounts[goal.id] || ''} onChange={(e) => setAmounts({ ...amounts, [goal.id]: e.target.value })} /></label>
            <Button type="submit" disabled={busy}>Add money</Button>
          </form>}
        </section>)}
      </div>
    </>}
  </div>;
}
