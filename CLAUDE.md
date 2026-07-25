# Sundry

Personal finance ledger for individuals — expense tracking, contact-based
loan/reimbursement tracking, and stock/crypto PnL. Explicitly not a
business accounting tool (no invoices/customers/GST model).

## Structure

- apps/api — backend
- apps/web — frontend

_Check for a `CLAUDE.md` file at each sub-directory mentioned above for_
_more information._

Docker packaging (a single image at the root) is planned but not yet
implemented — for now, run each app locally per its own CLAUDE.md.

## Skills

Before doing framework/tooling-specific work, check whether an installed skill
already covers it and use it.

If no installed skill covers the task and one would clearly help, you may search
for one — but ask before installing anything. Prefer vendor-published skills over
community ones.

## Working with docs/

Before making any structural or domain decision — database, hosting,
auth, licensing, or ledger/investment domain rules — check
docs/architecture/ and docs/domain/ for a doc that already covers it.

If no doc covers the decision a task requires: stop and ask which
direction to take. Once an answer is given, create the corresponding
doc (an ADR in docs/architecture/, or a domain doc in docs/domain/)
before proceeding with the task.

## Task scope

Work only within the scope described in the current task. If something
adjacent looks broken or missing, note it rather than fixing it inline,
unless the task explicitly includes it.

## Don't

- Don't add a new DB, hosting target, auth library, or license term
  without asking first and recording the decision in docs/.
- Don't commit .env or any credentials.
- Never leave a process running in the background after a task, always stop
  them before finishing.
