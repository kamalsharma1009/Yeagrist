# Smart Street Light Management System
### Ichalkaranji Municipal Corporation (इचलकरंजी महानगरपालिका)

A production-quality Expo React Native (JavaScript) Android mobile application for digitizing street-light complaint registration, wireman assignment, field repair tracking, administrative verification, and municipal reporting.

---

## Architecture & Roles

One unified Android application with three role-based portals resolved automatically from Cloud Firestore (`users/{uid}`):

1. **Citizen (`citizen`)**:
   - Dashboard with live complaint statistics and recent complaints.
   - Register complaints with Pole ID, Zone/Ward, Issue Type, GPS location, and compressed Base64 photographs.
   - Filterable complaint list, vertical status timeline, Google Maps view, and post-verification star feedback.
2. **Wireman (`wireman`)**:
   - Dashboard with live Assigned, In Progress, and Completed task counts.
   - Task detail with citizen photo, GPS map, `"Start Repair"`, and `"Complete Repair"` with mandatory compressed Base64 completion photo.
3. **Administrator (`admin`)**:
   - Operations dashboard with live statistics and configurable Zone/Ward breakdown.
   - Searchable/filterable complaint management, smart Wireman assignment modal (zone/ward + workload recommendation), rejection, verification/reopen, Wireman & Citizen management, and PDF/Excel report exports.

---

## Setup & Configuration

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Firebase
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in your Firebase Web SDK credentials (`EXPO_PUBLIC_FIREBASE_*`) and optional Google Maps API key (`EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`).
3. In Firebase Console:
   - Enable **Authentication → Email/Password**.
   - Enable **Cloud Firestore**.
   - Deploy `firestore.rules` and `firestore.indexes.json`:
     ```bash
     firebase deploy --only firestore:rules,firestore:indexes
     ```
4. Provision the initial **Admin** account in Firebase Authentication and create `users/{uid}` in Firestore with `"role": "admin"` and `"isActive": true`.

### 3. Run Locally
```bash
npx expo start --android
```

### 4. Build Android APK (EAS)
```bash
npx eas-cli@latest build --platform android --profile preview
```
