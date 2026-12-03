-- A quick consult covered by a subscription package is recorded as a payment of 0
-- (no gateway). "Payment_package_covered_check" keeps 0 to exactly that case.
ALTER TABLE "payments"."Payment" DROP CONSTRAINT "Payment_amount_check";
ALTER TABLE "payments"."Payment" ADD CONSTRAINT "Payment_amount_check"
  CHECK ("amount" >= 0 AND "refundedAmount" >= 0 AND "refundedAmount" <= "amount");

ALTER TABLE "payments"."Payment" DROP CONSTRAINT "Payment_discount_valid";
ALTER TABLE "payments"."Payment" ADD CONSTRAINT "Payment_discount_valid"
  CHECK ("discountAmount" >= 0 AND "amount" = "listAmount" - "discountAmount" AND "amount" >= 0);
