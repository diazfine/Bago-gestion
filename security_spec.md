# Spécification Sécurité Firestore — BAGO Gestion Unifiée (`bago-sn`)

## 1. Invariants de Données
1. **Default-Deny Global**: Toute collection non explicitement autorisée est bloquée par `match /{document=**} { allow read, write: if false; }`.
2. **Contrôle d'Identité & RBAC**: Aucune confiance aux claims JWT côté client (`request.auth.token.role`). Le rôle administrateur est vérifié via l'email vérifié `diazfine@gmail.com` ou `exists(/databases/$(database)/documents/admins/$(request.auth.uid))`.
3. **Isolation PII**: Les comptes `backoffice_users`, `drivers` et `clients` contiennent des numéros de téléphone, emails et numéros de CNI. La lecture (`get` / `list`) est strictement limitée au propriétaire (`firebaseUid == request.auth.uid`) ou à un administrateur vérifié.
4. **Intégrité des Journaux & Transactions**: `audit_logs`, `wallets_transactions` et `invoices` n'autorisent ni modification ni suppression par les utilisateurs standard.
5. **Verrouillage des États Terminaux**: Les courses (`orders`) passées à `delivered` ou `cancelled` et les demandes de retrait (`cashout_requests`) passées à `completed` ou `rejected` ne peuvent plus être modifiées par des non-administrateurs.
6. **Validation stricte des IDs et tailles**: Tout ID de document vérifie `isValidId(id)` (`<= 128` caractères alphanumériques/`_`/`-`), et chaque champ chaîne vérifie `.size() <= MAX`.
7. **Contrôle des configurations distantes `/appConfig/{appId}`**: Seuls les deux documents publics sans PII (`client`, `bagoPro`) sont lisibles par `get`. Toute création, mise à jour, suppression ou requête `list` sur `/appConfig` est réservée aux administrateurs vérifiés avec validation stricte des sections et bornes numériques.

## 2. Les 12 Payloads "Dirty Dozen" (Doivent tous retourner `PERMISSION_DENIED`)
1. Lecture anonyme de `/drivers/drv-moto-01` sans authentification (`request.auth == null`).
2. Lecture de `/clients/cli-001` par un autre utilisateur authentifié non propriétaire et non admin.
3. Création d'un document dans `/backoffice_users/bo-evil` avec `roleCode: "super_admin"` par un utilisateur non admin (auto-élévation de privilège).
4. Modification de `status: "approved"` sur `/drivers/drv-tri-08` par le chauffeur lui-même (`verificationStatus` réservé aux administrateurs).
5. Injection d'un champ fantôme `isVerifiedAdmin: true` (Shadow Update) lors de la mise à jour de `/clients/cli-001`.
6. Usurpation d'identité lors de la création d'une demande `/cashout_requests/CASH-999` avec `driverId` d'un autre chauffeur.
7. Modification d'une transaction financière existante dans `/wallets_transactions/tx-101`.
8. Suppression d'un journal d'audit dans `/audit_logs/AUD-101`.
9. Lecture en liste non filtrée (`list`) de `/orders` par un utilisateur non propriétaire ni admin.
10. Injection d'un ID surdimensionné (`> 128` caractères) dans `/orders/{orderId}`.
11. Usurpation d'email administrateur (`diazfine@gmail.com`) avec `email_verified == false`.
12. Modification d'une course déjà livrée (`status == 'delivered'`) par un utilisateur non admin.
