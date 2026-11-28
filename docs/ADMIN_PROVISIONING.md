# Offline role provisioning (Express + SQLite)

Firebase custom claims and Firestore rules do not apply to this checkout. The active API is Express with SQLite persistence and server-signed sessions.

New public registrations always receive the tenant role. The application has no HTTP endpoint for granting admin or advocate privileges. Only run the local operator CLI after independently confirming the account identity and role evidence.

```sh
DATA_DIR=/var/lib/nyaayos/data node scripts/grant-role.cjs advocate@example.org advocate
DATA_DIR=/var/lib/nyaayos/data node scripts/grant-role.cjs admin@example.org admin
```

The command requires a SQLite database and accepts only `advocate` or `admin`. It uses the current OS account as the audit actor, writes a role-change audit event, and increments the account token version to revoke all existing sessions. The CLI does not verify Bar Council credentials; an operator must perform that check out of band and retain its evidence in the approved record system.

Never grant privileged roles by editing browser state, sending a client-supplied role, or adding a public provisioning endpoint. Review the audit chain with `DATA_DIR=/var/lib/nyaayos/data node scripts/verify-audit-chain.cjs` after a change.
