import React from 'react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import RiderSignup from '../../pages/RiderSignup';
import RiderLogin from '../../pages/RiderLogin';
import OtpVerification from '../../pages/OtpVerification';
import api from '../../services/api';

vi.mock('../../services/api', () => ({ default: { auth: {
  register: vi.fn(), sendOtp: vi.fn(), verifyOtp: vi.fn(),
} } }));

function Destination() {
  const location = useLocation();
  return <p data-testid="destination">{location.pathname} {JSON.stringify(location.state)}</p>;
}

function renderSignup() {
  return render(<MemoryRouter initialEntries={['/rider-signup']}><Routes>
    <Route path="/rider-signup" element={<RiderSignup />} />
    <Route path="/otp-verification" element={<Destination />} />
    <Route path="/rider-login" element={<Destination />} />
  </Routes></MemoryRouter>);
}

function fillForm(overrides = {}) {
  const values = { 'First name':' Ada ', 'Last name':' Okafor ', 'Email address':'ada@example.com',
    'Phone number':'+234 801 234 5678', 'Password':'Secure123!', 'Confirm password':'Secure123!', ...overrides };
  for (const [label, value] of Object.entries(values)) fireEvent.change(screen.getByLabelText(label, { exact:true }), { target:{ value } });
}

beforeEach(() => {
  cleanup(); vi.resetAllMocks();
  Object.defineProperty(window, 'matchMedia', { configurable:true, writable:true, value:vi.fn(() => ({ matches:false, addListener:vi.fn(), removeListener:vi.fn(), addEventListener:vi.fn(), removeEventListener:vi.fn() })) });
  api.auth.register.mockResolvedValue({ user_id:'rider-test', role:'rider' });
  api.auth.sendOtp.mockResolvedValue({ message:'OTP email accepted for delivery.' });
  api.auth.verifyOtp.mockResolvedValue({ verified:true });
});
afterEach(cleanup);

describe('Rider registration', () => {
  it('registers the rider role and hands off only email and role to verification', async () => {
    renderSignup(); fillForm(); fireEvent.click(screen.getByRole('button', { name:'Create rider account' }));
    await waitFor(() => expect(api.auth.register).toHaveBeenCalledWith({
      email:'ada@example.com', password:'Secure123!', full_name:'Ada Okafor', phone:'+2348012345678', role:'rider',
    }));
    const destination = await screen.findByTestId('destination');
    expect(destination).toHaveTextContent('/otp-verification');
    expect(destination).toHaveTextContent('"role":"rider"');
    expect(destination).not.toHaveTextContent('Secure123!');
    expect(destination).not.toHaveTextContent('+234');
  });

  it.each([
    [{ 'Confirm password':'Different123' }, /passwords do not match/i],
    [{ 'Phone number':'invalid-number' }, /valid phone number/i],
    [{ 'First name':'   ' }, /complete all fields/i],
    [{ Password:'short', 'Confirm password':'short' }, /at least 6 characters/i],
  ])('does not submit invalid details: %j', async (values, error) => {
    renderSignup(); fillForm(values);
    fireEvent.submit(screen.getByRole('button', { name:'Create rider account' }).closest('form'));
    expect(await screen.findByRole('alert')).toHaveTextContent(error);
    expect(api.auth.register).not.toHaveBeenCalled();
  });

  it('shows provider failure and allows correcting the form', async () => {
    api.auth.register.mockRejectedValue({ detail:'An account already exists with this email.' });
    renderSignup(); fillForm(); fireEvent.click(screen.getByRole('button', { name:'Create rider account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('An account already exists');
    expect(screen.getByRole('button', { name:'Create rider account' })).toBeEnabled();
    expect(screen.getByLabelText('Email address')).toHaveValue('ada@example.com');
    fireEvent.change(screen.getByLabelText('Email address'), { target:{ value:'new@example.com' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('prevents duplicate submissions while registration is pending', async () => {
    let finish;
    api.auth.register.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    renderSignup(); fillForm();
    const form = screen.getByRole('button', { name:'Create rider account' }).closest('form');
    fireEvent.submit(form); fireEvent.submit(form);
    expect(api.auth.register).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name:'Creating your account...' })).toBeDisabled();
    finish({ role:'rider' });
    await screen.findByTestId('destination');
  });

  it('shows and hides both passwords without submitting', () => {
    renderSignup(); fillForm();
    fireEvent.click(screen.getByRole('button', { name:'Show' }));
    expect(screen.getByLabelText('Password', { exact:true })).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name:'Hide' }));
    expect(screen.getByLabelText('Password', { exact:true })).toHaveAttribute('type', 'password');
    expect(api.auth.register).not.toHaveBeenCalled();
  });

  it('links existing riders to their login and excludes signup from indexing', () => {
    renderSignup();
    expect(screen.getByRole('link', { name:'Sign in', exact:true })).toHaveAttribute('href', '/rider-login');
    expect(document.querySelector('meta[name="robots"]').content).toBe('noindex, nofollow');
  });

  it('offers registration from the existing rider login page', () => {
    render(<MemoryRouter><RiderLogin /></MemoryRouter>);
    expect(screen.getByRole('link', { name:'Create a rider account' })).toHaveAttribute('href', '/rider-signup');
  });
});

it('returns verified riders to rider login and preserves rider signup on wrong-email navigation', async () => {
  render(<MemoryRouter initialEntries={[{ pathname:'/otp-verification', state:{ email:'ada@example.com', role:'rider' } }]}><Routes>
    <Route path="/otp-verification" element={<OtpVerification />} />
    <Route path="/rider-login" element={<Destination />} />
  </Routes></MemoryRouter>);
  expect(screen.getByRole('link', { name:/Wrong email/i })).toHaveAttribute('href', '/rider-signup');
  for (const [index, field] of screen.getAllByRole('textbox').entries()) fireEvent.change(field, { target:{ value:String(index + 1) } });
  fireEvent.click(screen.getByRole('button', { name:'Verify & Continue' }));
  expect(await screen.findByTestId('destination')).toHaveTextContent('/rider-login');
  expect(api.auth.verifyOtp).toHaveBeenCalledWith({ email:'ada@example.com', otp_code:'123456' });
});

it('shows initial OTP delivery errors instead of leaving the rider waiting silently', async () => {
  api.auth.sendOtp.mockRejectedValue({ detail:'Unable to send verification email. Please try again later.' });
  render(<MemoryRouter initialEntries={[{ pathname:'/otp-verification', state:{ email:'ada@example.com', role:'rider' } }]}><OtpVerification /></MemoryRouter>);
  expect(await screen.findByText('Unable to send verification email. Please try again later.')).toBeInTheDocument();
});


it('opens an emailed OTP without sending a replacement and uses the verified database role', async () => {
  api.auth.verifyOtp.mockResolvedValue({ verified:true, role:'vendor' });
  render(<MemoryRouter initialEntries={['/otp-verification?email=farmer%2Btest%40example.com&role=admin']}><Routes>
    <Route path="/otp-verification" element={<OtpVerification />} />
    <Route path="/farmer/login" element={<Destination />} />
  </Routes></MemoryRouter>);
  expect(screen.getByText('farmer+test@example.com')).toBeInTheDocument();
  expect(api.auth.sendOtp).not.toHaveBeenCalled();
  for (const [index, field] of screen.getAllByRole('textbox').entries()) fireEvent.change(field, { target:{ value:String(index + 1) } });
  fireEvent.click(screen.getByRole('button', { name:'Verify & Continue' }));
  expect(await screen.findByTestId('destination')).toHaveTextContent('/farmer/login');
  expect(api.auth.verifyOtp).toHaveBeenCalledWith({ email:'farmer+test@example.com', otp_code:'123456' });
});

it.each([
  ['customer', '/login'], ['vendor', '/farmer/login'], ['admin', '/admin-login'],
  ['logist', '/logist-login'], ['rider', '/rider-login'], ['courier', '/rider-login'],
])('routes verified %s accounts to their own portal', async (role, loginPath) => {
  api.auth.verifyOtp.mockResolvedValue({ verified:true, role });
  render(<MemoryRouter initialEntries={['/otp-verification?email=user%40example.com&role=customer']}><Routes>
    <Route path="/otp-verification" element={<OtpVerification />} />
    <Route path={loginPath} element={<Destination />} />
  </Routes></MemoryRouter>);
  for (const [index, field] of screen.getAllByRole('textbox').entries()) fireEvent.change(field, { target:{ value:String(index + 1) } });
  fireEvent.click(screen.getByRole('button', { name:'Verify & Continue' }));
  expect(await screen.findByTestId('destination')).toHaveTextContent(loginPath);
});

it('keeps resend failures visible and preserves the entered code', async () => {
  api.auth.sendOtp.mockRejectedValue({ detail:'Email service unavailable. Try again later.' });
  render(<MemoryRouter initialEntries={['/otp-verification?email=user%40example.com&role=customer']}><OtpVerification /></MemoryRouter>);
  const fields = screen.getAllByRole('textbox');
  fireEvent.change(fields[0], { target:{ value:'1' } });
  fireEvent.click(screen.getByRole('button', { name:'Resend Code' }));
  expect(await screen.findByText('Email service unavailable. Try again later.')).toBeInTheDocument();
  expect(fields[0]).toHaveValue('1');
});
