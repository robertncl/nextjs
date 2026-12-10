// Recording a return and refunding it, on the server. The caller has already
// checked eligibility and quantities against the order.
import type { Order, OrderReturn } from "@/lib/orders";
import { refund } from "@/lib/payment-gateway";
import type { ReturnLine, ReturnReasonId } from "@/lib/returns";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I to misread

function returnCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(7));
  return `R${Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("")}`;
}

export async function createReturn(
  order: Order,
  { items, total, reason, notes }: { items: ReturnLine[]; total: number; reason: ReturnReasonId; notes: string },
): Promise<{ ok: true; orderReturn: OrderReturn } | { ok: false; message: string }> {
  // Recorded before the refund is awaited, so a second request arriving
  // meanwhile already sees these items as returned and can't return them twice.
  const orderReturn: OrderReturn = {
    id: crypto.randomUUID(),
    code: returnCode(),
    createdAt: new Date().toISOString(),
    items,
    reason,
    notes,
    refund: null,
  };
  order.returns.push(orderReturn);

  const result = await refund(order.payment.id, total);
  if (!result.ok) {
    order.returns = order.returns.filter((r) => r !== orderReturn);
    return { ok: false, message: result.message };
  }
  orderReturn.refund = { id: result.refund.id, amount: result.refund.amount };
  return { ok: true, orderReturn };
}
