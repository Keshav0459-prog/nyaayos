# NyaayOS Authoritative Administrator Provisioning Procedure

## Security Principles
1. **Zero Client Self-Elevation**: The NyaayOS frontend contains no route, modal, button, or API invocation capable of granting administrator privileges.
2. **Immutable Role Invariant**: Firestore security rules strictly prevent regular authenticated users from creating or updating their user profile with `role: 'admin'`.
3. **Cryptographic Custom Claims**: Admin authorization is verified via `request.auth.token.admin == true` in Firestore and Storage security rules, which can only be minted using the private Google Service Account key.

---

## Provisioning Procedure (Server-Side Only)

### Step 1: Obtain Firebase Admin Service Account
1. Open the [Firebase Console](https://console.firebase.google.com).
2. Navigate to **Project Settings** > **Service accounts**.
3. Click **Generate new private key** and securely save the JSON credential file outside public repository directories (e.g. `~/.secure/nyaayos-admin-sa.json`).

### Step 2: Execute Provisioning Script
Run the offline administrative CLI:

```bash
GOOGLE_APPLICATION_CREDENTIALS="/path/to/nyaayos-admin-sa.json" \
node scripts/set-admin-claim.cjs "admin@nyaayos.in"
```

### Step 3: Verification
The script executes two atomic actions:
1. `admin.auth().setCustomUserClaims(uid, { admin: true })`
2. `admin.firestore().collection('users').doc(uid).set({ role: 'admin' }, { merge: true })`

Upon the next token refresh or login, the user's JWT token contains `admin: true`, satisfying `isAdmin()` in `firestore.rules`.

