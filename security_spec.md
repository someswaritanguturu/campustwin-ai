# Security Specification — CampusTwin AI Multi-College Persistence

## Data Model & Paths
- `/users/{userId}`: Per-user profile (`uid`, `email`, `name`, `avatar`, `role`, `defaultCampusId`, `createdAt`, `updatedAt`).
- `/campuses/{campusId}`: College campus profile (`ownerId`, `collegeName`, `collegeCode`, `city`, `electricityTariffInr`, `co2FactorKgPerKwh`, `solarCapacityKw`, `studentPopulation`, `createdAt`, `updatedAt`).
- `/buildings/{buildingId}`: Campus building telemetry & 3D footprint (`campusId`, `ownerId`, ...).
- `/rooms/{roomId}`: Room-level space & sensor telemetry (`campusId`, `ownerId`, `buildingId`, ...).
- `/equipment/{equipmentId}`: Mechanical equipment health & predictive risk (`campusId`, `ownerId`, `buildingId`, ...).
- `/alerts/{alertId}`: Campus operational alerts (`campusId`, `ownerId`, `buildingId`, ...).

## Roles & Permissions
1. **Unauthenticated Visitors**: Zero read or write access to any Firestore document. They can still preview the local Demo Simulator until signing in with Google.
2. **Verified College Operator (`request.auth != null && request.auth.token.email_verified == true`)**:
   - Can read/create/update their own `/users/{uid}` document without escalating `role` to `'ADMIN'` (unless bootstrapped admin email).
   - Can create, list, get, update, and delete `/campuses/{campusId}` where `ownerId == request.auth.uid`.
   - Can create `/buildings`, `/rooms`, `/equipment`, and `/alerts` ONLY if `ownerId == request.auth.uid` AND parent `/campuses/{campusId}` exists and is owned by `request.auth.uid` (`get()` Master Gate).
   - Can read/update/delete `/buildings`, `/rooms`, `/equipment`, and `/alerts` where `resource.data.ownerId == request.auth.uid`.
3. **Bootstrapped Admin (`someswaritanguturu@gmail.com` with `email_verified == true` or server-assigned `ADMIN` role)**:
   - Can read any user/campus record for audit/support.

## Invariants
- All document IDs must match `^[a-zA-Z0-9_-]+$` and `1..128` chars.
- `ownerId`, `campusId` (on child resources), and `createdAt` are strictly immutable on update.
- `createdAt` and `updatedAt` must equal `request.time`.
- All strings and numeric telemetry values have strict type, range, enum, and length validation.
- Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) rejects any unlisted path.
