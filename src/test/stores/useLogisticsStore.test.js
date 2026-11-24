import { beforeEach, expect, it, vi } from 'vitest';
import api from '../../services/api';
import useLogisticsStore from '../../stores/useLogisticsStore';
vi.mock('../../services/api', () => ({ default: { orders: { assignDriver: vi.fn(), updateStatus: vi.fn() }, logistics: { getActiveDeliveries: vi.fn(), getHubs: vi.fn(), getRiders: vi.fn(), addHub: vi.fn(), verifyRiderKYC: vi.fn() } } }));
beforeEach(() => { vi.resetAllMocks(); useLogisticsStore.setState({ orders: [], hubs: [], riders: [], error: null }); });
it('reports unavailable backend lists instead of inventing orders, hubs and riders', async () => {
  for (const method of ['getActiveDeliveries', 'getHubs', 'getRiders']) api.logistics[method].mockRejectedValue({ detail: 'Service offline' });
  await useLogisticsStore.getState().fetchLogisticsData();
  expect(useLogisticsStore.getState()).toMatchObject({ orders: [], hubs: [], riders: [] });
  expect(useLogisticsStore.getState().error).toContain('Service offline');
});
it('does not show an unsaved hub as successfully created', async () => {
  api.logistics.addHub.mockRejectedValue({ detail: 'Access denied' });
  expect(await useLogisticsStore.getState().addHub({ name: 'Test' })).toEqual({ ok: false, error: 'Access denied' });
  expect(useLogisticsStore.getState().hubs).toEqual([]);
});
it('does not verify a rider locally when the backend rejects verification', async () => {
  useLogisticsStore.setState({ riders: [{ id: 'r', verification_status: 'Pending' }] });
  api.logistics.verifyRiderKYC.mockRejectedValue({ detail: 'Verification rejected' });
  expect((await useLogisticsStore.getState().verifyRiderKYC('r', { status: 'Verified' })).ok).toBe(false);
  expect(useLogisticsStore.getState().riders[0].verification_status).toBe('Pending');
});
it('persists the assigned driver before changing the order to in transit', async () => {
  await useLogisticsStore.getState().dispatchOrder('order', 'rider');
  expect(api.orders.assignDriver).toHaveBeenCalledWith('order', 'rider');
  expect(api.orders.updateStatus).toHaveBeenCalledWith('order', 'In Transit', expect.any(String));
});
