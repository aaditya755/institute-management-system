import prisma from "@/lib/prisma";

type FeeWithPayments = {
  amount: number;
  status: "PAID" | "UNPAID" | "PARTIAL";
  payments: Array<{ amount: number }>;
};

export function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export function feePaid(fee: FeeWithPayments) {
  // Fees marked paid before payments were recorded have no payment rows.
  if (fee.status === "PAID") return fee.amount;
  return roundMoney(fee.payments.reduce((sum, payment) => sum + payment.amount, 0));
}

export function feeBalance(fee: FeeWithPayments) {
  return roundMoney(fee.amount - feePaid(fee));
}

export function feeTotals(fees: FeeWithPayments[]) {
  const total = roundMoney(fees.reduce((sum, fee) => sum + fee.amount, 0));
  const paid = roundMoney(fees.reduce((sum, fee) => sum + feePaid(fee), 0));
  return { total, paid, pending: roundMoney(total - paid) };
}

/** Money received from start (inclusive) to end (exclusive). */
export async function collectedBetween(start: Date, end: Date) {
  const range = { gte: start, lt: end };
  const [payments, olderFees] = await Promise.all([
    prisma.payment.aggregate({ _sum: { amount: true }, where: { paidAt: range } }),
    prisma.fee.aggregate({
      _sum: { amount: true },
      where: { status: "PAID", paidDate: range, payments: { none: {} } },
    }),
  ]);
  return roundMoney((payments._sum.amount ?? 0) + (olderFees._sum.amount ?? 0));
}
