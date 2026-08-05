# 0001: Ledger model

## Status

Accepted — 2026-07-26

## Context

Sundry needed a core ledger model before schema/code work could start:
how a transaction relates to categories and contacts, how loans and
reimbursements get repaid and tracked as outstanding, how accounts and
multi-currency work, and how stock/crypto holdings and PnL fit in.
Root `CLAUDE.md` requires ledger/investment domain rules be documented
in `docs/domain/` before implementation.

## Decision

1. **Splits.** Every transaction (money in/out of an account) breaks
   into one or more tagged pieces ("splits"). Each split is either a
   personal category (e.g. Food) or a contact + kind.

   Example: dinner $50, you pay, friend's half is $25:
   - split 1: $25, category=Food
   - split 2: $25, contact=Friend, kind=reimbursement_owed

2. **Settlement links.** A repayment is a normal transaction whose
   split(s) link to the original owed split(s) they pay down. The link
   table is many-to-many with an `amount_applied`, so:
   - repayments can be partial (link covers less than the owed amount)
   - one repayment can settle several old debts at once
   - outstanding balance for any split = `split.amount - sum(linked
     amount_applied)`, always derived, never stored/manually tracked

   Example: friend sends $40 covering a $25 dinner debt + $15 of a $20
   movie debt: two settlement_links rows, one full ($25/$25), one
   partial ($15/$20, $5 still outstanding).

   `amount_applied` is positive-only — no signed/clawback convention.
   A mistaken settlement is corrected by deleting or adjusting its
   `settlement_links` row, not by inserting a negative offsetting row.

   A split cannot settle itself (`settling_split_id` must differ from
   `settled_split_id`), enforced at the application layer.

3. **Contact split kind** (enum): `loan_given`, `loan_taken`,
   `reimbursement_owed` (you fronted a shared cost),
   `reimbursement_due` (they fronted for you), `gift_given`,
   `gift_received`. Lets reports separate "money I expect back" (loans,
   reimbursements) from gifts (no expectation, never shows as
   outstanding).

4. **Accounts.** One `accounts` table, not per-type tables. `type`
   enum: `bank | cash | brokerage | crypto_wallet`. Each account has
   its own `currency`.

5. **Multi-currency**, on from the start (not deferred) — brokerage/
   crypto accounts won't share the currency of bank accounts. Net-worth
   and other rollups convert via a stored/fetched FX rate at report
   time.

6. **Investments — holdings.** The cash side of a buy/sell (money out
   for a buy, money in for a sell) is a normal transaction on the
   brokerage/crypto account, same machinery as everything else. What
   was bought/sold is tracked separately: `holdings_lots` (account,
   symbol, qty, buy_price, buy_date). A sell consumes lots according to
   the account's `cost_basis_method` (`fifo | lifo`, default `fifo`) —
   per-account, not a global user setting, since the need for LIFO is
   account/jurisdiction-specific.

7. **PnL.**
   - Realized PnL: computed at sell time from lot consumption, stored
     as an immutable historical row per sell event.
   - Unrealized PnL: not stored as a transaction. Computed live at
     report time from open lots + a `price_cache` (symbol, price,
     fetched_at).
   - A separate periodic snapshot table stores unrealized value over
     time purely for net-worth trend charts/visualization — it is not
     the source of truth for "current" unrealized PnL, which is always
     the live computation.

## Consequences

- No schema or code exists yet from this decision alone — it's the
  reference every later ledger/investment stage builds against.
- Outstanding balances (loans, reimbursements) and unrealized PnL are
  always derived at query time, never stored as running totals — future
  schema work should not add columns that cache these values as
  source of truth.
- Categories and contacts share the same split mechanism, so a single
  transaction can mix personal spend and contact-owed amounts without
  special-casing.
