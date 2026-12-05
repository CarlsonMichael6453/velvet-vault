import { iap, type PurchaseResult } from '@/src/services/iap';
import { useGame } from '@/src/store/gameStore';

/**
 * Every real-money purchase goes through here. The player's monthly spending limit is
 * checked before the store sheet opens, and the price counts toward the month once the
 * store confirms the purchase.
 */
export async function checkout(productId: string): Promise<PurchaseResult> {
  const allowed = useGame.getState().checkSpend(productId);
  if (!allowed.ok) return { ok: false, productId, error: allowed.error };
  const result = await iap.purchase(productId);
  if (result.ok) useGame.getState().recordSpend(productId);
  return result;
}
