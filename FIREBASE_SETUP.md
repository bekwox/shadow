# Firebase Setup Guide — Shadow Legends: The Last Warrior

Online Multiplayer uses:

- **Firebase Authentication (Anonymous Sign-In)** so every player gets a verified `auth.uid` without creating an account.
- **Firebase Realtime Database** for private room creation, presence, invite links (`?room=XXXXXX`), and WebRTC signaling.
- **WebRTC DataChannels** for low-latency peer-to-peer combat inputs and state synchronization.

Single Player, Story Mode, Bosses, Endless Arena, Tournament, and **Local 2 Player** mode all work with **zero Firebase setup**. Online Multiplayer requires real credentials from your own Firebase project—no fake rooms, simulated opponents, or hardcoded keys are included.

---

## 1. Create a Firebase Project & Web App

1. Open the [Firebase Console](https://console.firebase.google.com/) and click **Add project** (or choose an existing project).
2. Create the project (Google Analytics is optional).
3. In **Project Overview**, click the **Web (`</>`)** icon to register a Web App.
4. Give it a nickname (for example `Shadow Legends`) and click **Register app**.
5. Copy the values shown in `firebaseConfig`—you will map five of them to environment variables in Step 4.

---

## 2. Enable Anonymous Authentication

The security rules in `database.rules.json` require `auth != null` and verify that only the room host can modify room settings or close the room, and only joined players can send their own signaling messages.

1. In the Firebase Console left menu, open **Build → Authentication**.
2. Click **Get started** (if not enabled yet).
3. Open the **Sign-in method** tab.
4. Click **Anonymous**, toggle **Enable**, and click **Save**.
5. Open **Authentication → Settings → Authorized domains** and make sure your deployment domain is listed (for example `your-app.vercel.app`). `localhost` is already authorized by default.

---

## 3. Create Realtime Database & Publish Security Rules

1. In the Firebase Console left menu, open **Build → Realtime Database**.
2. Click **Create Database**.
3. Pick a region close to your players (for example `us-central1`, `europe-west1`, or `asia-southeast1`).
4. Start in **Locked mode**.
5. Copy the exact **Database URL** shown at the top (looks like `https://<your-project>-default-rtdb.firebaseio.com` or `https://<your-project>-default-rtdb.<region>.firebasedatabase.app`).
6. Open the **Rules** tab.
7. Replace the contents with the entire contents of [`database.rules.json`](./database.rules.json) from this repository.
8. Click **Publish**.

What these rules enforce:
- Root `.read` and `.write` are `false` (nobody can list or wipe rooms).
- Private room reads (`rooms/$roomId`) and WebRTC signaling reads (`rooms/$roomId/webrtc`) are restricted **strictly** to the authenticated **host** (`host.id === auth.uid`) and joined **guest** (`guest.id === auth.uid`). Outsiders cannot read room state or peer signals.
- Broad parent update writes on `rooms/$roomId` and `rooms/$roomId/webrtc` are removed: `rooms/$roomId/.write` allows only host room creation and whole-room deletion. Every field update is governed by its own owner rule.
- Only the **host** can change `status` (with enforced state transitions and both players ready for `lobby → playing`), change `arenaId`/`matchType` (only in `lobby`), increment `matchSeq` (integer, +1 only), update `host/*` and `rematchHost`, delete the room, or write/clear `webrtc/offer` and `webrtc/candidates/host`.
- Guests join directly by writing their own `guest` record (no pre-join room read). Rules verify the room exists, is not closed, the caller is not the host, and the slot is either empty, owned by the caller, or disconnected in the lobby / offline for over 60 seconds mid-match.
- Guests can update or delete only their own `guest/*` fields, `rematchGuest`, `webrtc/answer`, and `webrtc/candidates/guest`, plus `updatedAt`. `createdAt`, `updatedAt`, and `lastSeen` require Firebase `serverTimestamp()` (`now`). `roomId`, `createdAt`, and `host.id` are immutable, and unknown extra fields are rejected everywhere.

---

## 4. Configure the Five Environment Variables

You need these exact five variables (matching `.env.example`):

| Variable | Firebase `firebaseConfig` field | Example format |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | `apiKey` | `AIzaSy...` (no spaces) |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` | `your-project.firebaseapp.com` (domain only, no `https://`) |
| `VITE_FIREBASE_DATABASE_URL` | `databaseURL` | `https://your-project-default-rtdb.firebaseio.com` (or `.firebasedatabase.app`) |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` | `your-project-id` (lowercase, digits, hyphens) |
| `VITE_FIREBASE_APP_ID` | `appId` | `1:123456789012:web:abcdef1234567890` |

### Local Development (`.env`)

1. Copy `.env.example` to `.env` in the project root:
   ```bash
   cp .env.example .env
   ```
2. Fill in all five real values (do not use quotes or `<placeholder>` text).
3. **Never commit `.env` to Git.** (Keep real credentials out of public repositories.)
4. Restart your dev server (`npm run dev`).

### Vercel Deployment

1. Open your project in the [Vercel Dashboard](https://vercel.com/).
2. Go to **Settings → Environment Variables**.
3. Add each of the five `VITE_FIREBASE_*` keys for **Production**, **Preview**, and **Development** as needed.
4. Click **Deployments → Redeploy** (Vite reads `VITE_*` variables at **build time**, so existing builds will not pick up newly added variables until you redeploy).

> Because `VITE_*` variables are compiled into the frontend bundle, make sure `database.rules.json` is published and Anonymous Sign-In is enabled before sharing the live URL.

---

## 5. Verify Setup & Test Across Two Devices

1. Open the game and click **Multiplayer → Online Multiplayer**.
2. Confirm the status indicator says **Firebase Status: Configured · Ready** (all 5 keys validated).
3. Click **Create Room → Create Private Room**.
   - Confirm Firebase signs you in anonymously (`Auth Ready`) and generates a 6-character room code (e.g., `K7M4P9`).
   - Confirm the invitation link ends with `?room=K7M4P9`.
4. Click **Copy Invitation Link**.
5. Open that exact URL on a **second browser tab or second device**.
6. Click **Join Room** and confirm both players appear in the lobby with connection status **Connected (WebRTC P2P)** and a live ping readout (in `ms`).
7. Both players click **Mark Ready**, then the Host clicks **Start Match**.
8. Test movement, jumping, blocking, light/heavy/special attacks, hit reactions, round transitions, rematch, and leaving/closing the room.

> Note: Online multiplayer should only be considered fully verified after **two separate devices** connect and complete a real match.

---

## 6. Troubleshooting

| Error / Status | Cause | Fix |
| --- | --- | --- |
| `Setup Needed (X/5)` | One or more `VITE_FIREBASE_*` variables are empty at build time | Add the missing keys in `.env` (restart dev server) or Vercel Environment Variables (redeploy). |
| `Invalid: Still contains a placeholder value` | Value looks like `<your-value>` or `YOUR_...` | Paste the real value from Firebase Console Web App settings. |
| `Invalid: Host must end with .firebaseio.com or .firebasedatabase.app` | Wrong URL or missing `https://` | Copy the exact **Realtime Database** URL from Firebase Console → Build → Realtime Database. |
| `auth/operation-not-allowed` | Anonymous Sign-In is turned off | Enable **Firebase Console → Authentication → Sign-in method → Anonymous**. |
| `auth/configuration-not-found` | Authentication hasn't been initialized yet | Open **Firebase Console → Authentication → Get started**, then enable Anonymous Sign-In. |
| `auth/unauthorized-domain` | Hosting domain isn't allowed | Add your domain under **Authentication → Settings → Authorized domains**. |
| `PERMISSION_DENIED` | Database rules block the request | Paste `database.rules.json` into **Realtime Database → Rules** and click **Publish**. Ensure Anonymous Sign-In is enabled. |
| Stuck on `Connecting Peer-to-Peer...` | Strict corporate NAT / symmetric firewall blocking STUN P2P | Add your own TURN relay server via `VITE_TURN_URL`, `VITE_TURN_USERNAME`, and `VITE_TURN_CREDENTIAL` in `.env` or Vercel Environment Variables and redeploy. |

### Optional TURN Relay (Strict NAT / Mobile Networks)

Standard STUN servers work on most Wi-Fi and mobile connections. If two friends are behind strict carrier or corporate firewalls, configure optional TURN relay variables in `.env` or Vercel:

```env
VITE_TURN_URL=turn:your-turn-host:3478,turns:your-turn-host:443?transport=tcp
VITE_TURN_USERNAME=your-turn-username
VITE_TURN_CREDENTIAL=your-turn-credential
```

No private TURN credentials are bundled in source code.
