# 10 --- Payments, Invoices and Finance

## Workflow

Quotation → accepted booking → payment schedule → payment attempt/record
→ verified receipt → invoice/tax document as applicable → settlement
reconciliation → final balance → closure.

Quotation, receipt, invoice and payment are different entities.

## Payment modes

Initially support admin-recorded cash, UPI, bank transfer, cheque
(clearance status) and later gateway. Gateway is optional for first
Photo Selection release; verified offline records may be enough
initially.

## Payment schedule

Possible milestones: advance at booking, pre-event, post-event/before
editing, final before delivery/print. Amounts and due dates are business
policy, not hard-coded assumptions.

## Payment data

Project/schedule, amount/currency, mode/provider, customer
reference/provider IDs, initiated/received/verified timestamps,
status/failure reason, gateway fee/tax/net settlement, refund link and
admin actor for offline verification. Never store card PAN, CVV or bank
passwords.

## Gateway controls

Razorpay is a candidate, not approved decision. Confirm current merchant
fees, offer, KYC, settlement and refund terms. Backend creates order;
backend verifies payment and webhook signatures; deduplicate event IDs;
reconcile pending states; do not trust frontend redirect alone; separate
test/live credentials; never commit secrets.

## Document distinctions

-   Quotation: proposed price/scope.
-   Receipt: acknowledgement money received.
-   Invoice: commercial/tax document under applicable rules.
-   Credit note/refund record: correction/reversal where applicable.
-   Payment ledger: internal money-movement source of truth.

CBIC invoice rules include supplier details/GSTIN where applicable,
unique consecutive serial number, date, recipient details as prescribed,
service description/accounting code, taxable value and tax particulars.
A CA must confirm actual registration and document obligations.

## Invoice system should support

Financial-year series, supplier and recipient snapshots, service
description and SAC/HSN as applicable, taxable value/discount/tax,
total, issue/due date, linked quote/booking/payment, PDF snapshot and
correction/cancellation/credit-note workflow. Never silently edit an
issued invoice.

## Finance dashboard

Quoted value, confirmed booking value, collected, outstanding,
upcoming/overdue, refunds, gateway fees/settlement differences and
revenue by service/month. Clearly distinguish booking totals from
collected cash.

## Open questions

GST registration? Legal supplier name/address? Existing invoice
numbering? CA-approved SAC/tax treatment? Advance/refund policy? Gateway
at launch or offline payment records? Who can issue/cancel invoices?
