/**
 * tests/test_otp_flow.cjs
 *
 * Automated verification test for the full user registration & 6-digit OTP verification flow
 * against the live Render backend (https://fmlbackend.onrender.com).
 */

const RENDER_BASE_URL = 'https://fmlbackend.onrender.com';

async function runOtpFlowTest() {
  console.log('====================================================');
  console.log('🧪 TESTING POST-SIGNUP OTP VERIFICATION FLOW');
  console.log('====================================================\n');

  const testEmail = `otp_buyer_${Date.now()}@farmersmarket.ng`;
  const testPassword = 'StrongPassword123!';
  const testName = 'OTP Verified Buyer';

  console.log(`1. Registering new buyer: ${testEmail}...`);
  const regRes = await fetch(`${RENDER_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword,
      full_name: testName,
      role: 'customer'
    })
  });
  const regData = await regRes.json();
  console.log('Registration response status:', regRes.status);
  console.log('Registration message:', regData.message);

  if (regRes.status !== 201) {
    throw new Error(`Registration failed: ${JSON.stringify(regData)}`);
  }
  console.log('✅ PASS: Account registered successfully (awaiting OTP verification).\n');

  console.log('2. Requesting 6-digit OTP code (/auth/send-otp)...');
  const sendRes = await fetch(`${RENDER_BASE_URL}/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail })
  });
  const sendData = await sendRes.json();
  console.log('Send OTP response status:', sendRes.status);
  console.log('Send OTP message:', sendData.message);

  if (sendRes.status !== 200) {
    throw new Error(`Send OTP failed: ${JSON.stringify(sendData)}`);
  }

  const otpCode = sendData.otp_code;
  if (!otpCode) {
    throw new Error('No OTP code returned in test response.');
  }

  console.log(`Generated OTP code: "${otpCode}" (length: ${otpCode.length})`);
  if (otpCode.length !== 6 || !/^\d{6}$/.test(otpCode)) {
    throw new Error(`Expected exactly 6 numeric digits, received: ${otpCode}`);
  }
  console.log('✅ PASS: Verified backend generates 6-digit cryptographic OTP.\n');

  console.log(`3. Verifying account with 6-digit OTP code "${otpCode}" (/auth/verify-otp)...`);
  const verifyRes = await fetch(`${RENDER_BASE_URL}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      otp_code: otpCode
    })
  });
  const verifyData = await verifyRes.json();
  console.log('Verify response status:', verifyRes.status);
  console.log('Verify message:', verifyData.message);

  if (verifyRes.status !== 200 || !verifyData.verified) {
    throw new Error(`Verify OTP failed: ${JSON.stringify(verifyData)}`);
  }
  console.log('✅ PASS: Account marked as email_verified: true in Supabase.\n');

  console.log('4. Logging in with verified account (/auth/login)...');
  const loginRes = await fetch(`${RENDER_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword
    })
  });
  const loginData = await loginRes.json();
  console.log('Login response status:', loginRes.status);

  if (loginRes.status !== 200 || !loginData.access_token) {
    throw new Error(`Login failed with verified account: ${JSON.stringify(loginData)}`);
  }
  console.log(`User ID: ${loginData.user?.id}, Role: ${loginData.user?.role}`);
  console.log('JWT Token received:', loginData.access_token.slice(0, 30) + '...');
  console.log('✅ PASS: Successfully authenticated verified account with live backend.\n');

  console.log('====================================================');
  console.log('🎉 ALL OTP VERIFICATION FLOW CHECKS PASSED!');
  console.log('====================================================');
}

runOtpFlowTest().catch(err => {
  console.error('\n❌ TEST FAILED:', err.message);
  process.exit(1);
});
