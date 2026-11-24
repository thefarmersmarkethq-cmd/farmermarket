import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockRequest } from '../../services/mock';
import { setSession, clearSession } from '../../utils/session';
import useProductStore from '../../stores/useProductStore';
import useAdminStore from '../../stores/useAdminStore';
import api from '../../services/api';

describe('Farmer submission publication', () => {
  beforeEach(() => { clearSession(); });
  it('keeps submissions private until admin publication and re-reviews farmer edits', async () => {
    setSession({ email: 'farmer@test.com', role: 'vendor' }, 'token');
    const product = await mockRequest('POST', '/products/', { name: 'Harvest', stock: 10, price: 50000, status: 'Approved' });
    expect(product.status).toBe('Pending Approval');
    let listed = await mockRequest('GET', '/products/');
    expect(listed.some((p) => p.id === product.id)).toBe(false);
    await expect(mockRequest('PATCH', '/products/' + product.id + '/status', { status: 'Approved' })).rejects.toMatchObject({ status: 403 });
    setSession({ email: 'admin@test.com', role: 'admin' }, 'token');
    const submissions = await mockRequest('GET', '/admin/products');
    expect(submissions.some((p) => p.id === product.id)).toBe(true);
    await mockRequest('PATCH', '/products/' + product.id + '/status', { status: 'Approved' });
    listed = await mockRequest('GET', '/products/');
    expect(listed.some((p) => p.id === product.id)).toBe(true);
    setSession({ email: 'farmer@test.com', role: 'vendor' }, 'token');
    await mockRequest('PATCH', '/products/' + product.id, { price: 80000 });
    listed = await mockRequest('GET', '/products/');
    expect(listed.some((p) => p.id === product.id)).toBe(false);
  });
  it('rejects access to the submission queue for buyers', async () => {
    setSession({ email: 'buyer@test.com', role: 'customer' }, 'token');
    await expect(mockRequest('GET', '/admin/products')).rejects.toMatchObject({ status: 403 });
    await expect(mockRequest('GET', '/vendors/me/products')).rejects.toMatchObject({ status: 403 });
  });
  it('filters pending, missing-status, rejected, and unavailable products out of the buyer catalog', async () => {
    const spy = vi.spyOn(api.products, 'list').mockResolvedValue([
      { id: 'live', status: 'Approved', stock: 1, price: 10000 },
      { id: 'pending', status: 'Pending Approval', stock: 10 },
      { id: 'rejected', status: 'Rejected', stock: 10 },
      { id: 'empty', status: 'Approved', stock: 0 },
      { id: 'unknown', stock: 10 },
    ]);
    await useProductStore.getState().fetchProducts();
    expect(useProductStore.getState().products.map((p) => p.id)).toEqual(['live']);
    spy.mockRestore();
  });
  it('sends the admin edited selling price instead of stale kobo data', async () => {
    const spy = vi.spyOn(api.products, 'update').mockResolvedValue({});
    await useAdminStore.getState().updateProduct({ id: 'p', priceValue: 700.25, priceKobo: 10000, stock: 5 });
    expect(spy).toHaveBeenCalledWith('p', expect.objectContaining({ price: 70025 }));
    spy.mockRestore();
  });
  it('isolates demo savings by buyer and rejects insufficient balances', async () => {
    setSession({ email: 'one@test.com', role: 'customer' }, 'token');
    const date = new Date(); date.setDate(date.getDate() + 100);
    const goal = await mockRequest('POST', '/savings/', { name: 'Food', target_amount_kobo: 500000, target_date: date.toISOString().slice(0, 10) });
    await expect(mockRequest('POST', '/savings/' + goal.id + '/fund', { amount_kobo: 3000000 })).rejects.toMatchObject({ status: 422 });
    await mockRequest('POST', '/savings/' + goal.id + '/fund', { amount_kobo: 10525 });
    expect((await mockRequest('GET', '/savings/'))[0].balance_kobo).toBe(10525);
    setSession({ email: 'two@test.com', role: 'customer' }, 'token');
    expect(await mockRequest('GET', '/savings/')).toEqual([]);
    await expect(mockRequest('POST', '/savings/' + goal.id + '/fund', { amount_kobo: 1 })).rejects.toMatchObject({ status: 404 });
  });
});
