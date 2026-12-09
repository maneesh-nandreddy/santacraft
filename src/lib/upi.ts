export interface UpiParams {
  upiId: string;
  payeeName: string;
  amountPaise: number;
  orderNo: string;
}

/** Builds a upi://pay deep link. Amount is given in paise and sent as rupees. */
export function buildUpiLink({ upiId, payeeName, amountPaise, orderNo }: UpiParams): string {
  const amount = (amountPaise / 100).toFixed(2);
  const q = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    am: amount,
    cu: "INR",
    tn: orderNo,
  });
  // URLSearchParams encodes spaces as '+', but UPI apps expect %20.
  return `upi://pay?${q.toString().replace(/\+/g, "%20")}`;
}
