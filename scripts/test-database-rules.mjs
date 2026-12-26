/**
 * Automated Firebase Realtime Database Security Rules test suite (10 scenarios).
 *
 * Requires:
 *   - Java 11+ (for the Firebase Realtime Database Emulator)
 *   - firebase-tools CLI (`npm i -g firebase-tools`)
 *   - @firebase/rules-unit-testing (run with `npm i --no-save @firebase/rules-unit-testing`
 *     or install in a separate temp folder so package.json stays untouched)
 *
 * Safe execution (never touches live Firebase or publishes rules):
 *   firebase emulators:exec --only database --project demo-shadow-legends "node scripts/test-database-rules.mjs"
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import {
  get,
  push,
  ref,
  remove,
  serverTimestamp,
  set,
  update,
} from 'firebase/database';

const ROOM_ID = 'K7M4P9';
const HOST_UID = 'HostUid123456789012345678901';
const GUEST_UID = 'GuestUid12345678901234567890';
const OUTSIDER_UID = 'OutsiderUid12345678901234567';

function buildRoomPayload(hostUid) {
  return {
    roomId: ROOM_ID,
    status: 'lobby',
    matchType: 'online_1v1',
    arenaId: 'dragon_sanctuary',
    matchSeq: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    host: {
      id: hostUid,
      name: 'Player 1',
      fighterId: 'kaelen',
      ready: false,
      connected: true,
      lastSeen: serverTimestamp(),
    },
    rematchHost: false,
    rematchGuest: false,
  };
}

function buildGuestPayload(guestUid) {
  return {
    id: guestUid,
    name: 'Player 2',
    fighterId: 'sora',
    ready: false,
    connected: true,
    lastSeen: serverTimestamp(),
  };
}

async function seedFullRoom(testEnv) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.database();
    await set(ref(db, `rooms/${ROOM_ID}`), {
      roomId: ROOM_ID,
      status: 'lobby',
      matchType: 'online_1v1',
      arenaId: 'dragon_sanctuary',
      matchSeq: 0,
      createdAt: Date.now() - 5000,
      updatedAt: Date.now() - 5000,
      host: {
        id: HOST_UID,
        name: 'Player 1',
        fighterId: 'kaelen',
        ready: false,
        connected: true,
        lastSeen: Date.now() - 5000,
      },
      guest: {
        id: GUEST_UID,
        name: 'Player 2',
        fighterId: 'sora',
        ready: false,
        connected: true,
        lastSeen: Date.now() - 4000,
      },
      rematchHost: false,
      rematchGuest: false,
    });
  });
}

async function main() {
  const rulesPath = path.resolve(process.cwd(), 'database.rules.json');
  const rules = fs.readFileSync(rulesPath, 'utf8');

  // Using a `demo-*` projectId guarantees the emulator never contacts live Firebase.
  const testEnv = await initializeTestEnvironment({
    projectId: 'demo-shadow-legends',
    database: { rules },
  });

  const hostDb = testEnv.authenticatedContext(HOST_UID).database();
  const guestDb = testEnv.authenticatedContext(GUEST_UID).database();
  const outsiderDb = testEnv.authenticatedContext(OUTSIDER_UID).database();
  const unauthDb = testEnv.unauthenticatedContext().database();

  const results = [];

  async function runScenario(name, fn) {
    await testEnv.clearDatabase();
    try {
      await fn();
      results.push({ name, status: 'PASS' });
      console.log(`PASS: ${name}`);
    } catch (err) {
      results.push({ name, status: 'FAIL', error: err?.message ?? String(err) });
      console.error(`FAIL: ${name} -> ${err?.message ?? err}`);
    }
  }

  try {
    await runScenario('1. Host creates a room', async () => {
      await assertSucceeds(set(ref(hostDb, `rooms/${ROOM_ID}`), buildRoomPayload(HOST_UID)));
    });

    await runScenario('2. Guest joins the room', async () => {
      await assertSucceeds(set(ref(hostDb, `rooms/${ROOM_ID}`), buildRoomPayload(HOST_UID)));
      await assertSucceeds(set(ref(guestDb, `rooms/${ROOM_ID}/guest`), buildGuestPayload(GUEST_UID)));
      const snap = await assertSucceeds(get(ref(guestDb, `rooms/${ROOM_ID}`)));
      assert.equal(snap.exists(), true);
    });

    await runScenario('3. Unauthorized user cannot read the private room', async () => {
      await seedFullRoom(testEnv);
      await assertFails(get(ref(outsiderDb, `rooms/${ROOM_ID}`)));
      await assertFails(get(ref(unauthDb, `rooms/${ROOM_ID}`)));
      await assertFails(get(ref(outsiderDb, `rooms/${ROOM_ID}/webrtc`)));
    });

    await runScenario('4. Host cannot modify guest-owned data', async () => {
      await seedFullRoom(testEnv);
      await assertFails(update(ref(hostDb, `rooms/${ROOM_ID}`), {
        'guest/ready': true,
        updatedAt: serverTimestamp(),
      }));
      await assertFails(update(ref(hostDb, `rooms/${ROOM_ID}`), {
        rematchGuest: true,
        updatedAt: serverTimestamp(),
      }));
      await assertFails(remove(ref(hostDb, `rooms/${ROOM_ID}/guest`)));
    });

    await runScenario('5. Guest cannot modify host-owned data', async () => {
      await seedFullRoom(testEnv);
      await assertFails(update(ref(guestDb, `rooms/${ROOM_ID}`), {
        'host/ready': true,
        updatedAt: serverTimestamp(),
      }));
      await assertFails(update(ref(guestDb, `rooms/${ROOM_ID}`), {
        rematchHost: true,
        updatedAt: serverTimestamp(),
      }));
      await assertFails(update(ref(guestDb, `rooms/${ROOM_ID}`), {
        arenaId: 'ancient_temple',
        updatedAt: serverTimestamp(),
      }));
      await assertFails(update(ref(guestDb, `rooms/${ROOM_ID}`), {
        status: 'closed',
        updatedAt: serverTimestamp(),
      }));
    });

    await runScenario('6. Host can write an offer but guest cannot', async () => {
      await seedFullRoom(testEnv);
      const offer = { type: 'offer', sdp: 'v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\n' };
      await assertSucceeds(set(ref(hostDb, `rooms/${ROOM_ID}/webrtc/offer`), offer));
      await assertFails(set(ref(guestDb, `rooms/${ROOM_ID}/webrtc/offer`), offer));
      await assertFails(set(ref(outsiderDb, `rooms/${ROOM_ID}/webrtc/offer`), offer));
    });

    await runScenario('7. Guest can write an answer but host cannot', async () => {
      await seedFullRoom(testEnv);
      const answer = { type: 'answer', sdp: 'v=0\r\no=- 2 2 IN IP4 127.0.0.1\r\n' };
      await assertSucceeds(set(ref(guestDb, `rooms/${ROOM_ID}/webrtc/answer`), answer));
      await assertFails(set(ref(hostDb, `rooms/${ROOM_ID}/webrtc/answer`), answer));
      await assertFails(set(ref(outsiderDb, `rooms/${ROOM_ID}/webrtc/answer`), answer));
    });

    await runScenario('8. Each player can write only their own ICE candidates', async () => {
      await seedFullRoom(testEnv);
      const cand = {
        candidate: 'candidate:1 1 UDP 2122260223 192.0.2.1 5000 typ host',
        sdpMid: '0',
        sdpMLineIndex: 0,
      };
      await assertSucceeds(push(ref(hostDb, `rooms/${ROOM_ID}/webrtc/candidates/host`), cand));
      await assertFails(push(ref(hostDb, `rooms/${ROOM_ID}/webrtc/candidates/guest`), cand));
      await assertSucceeds(push(ref(guestDb, `rooms/${ROOM_ID}/webrtc/candidates/guest`), cand));
      await assertFails(push(ref(guestDb, `rooms/${ROOM_ID}/webrtc/candidates/host`), cand));
      await assertFails(push(ref(outsiderDb, `rooms/${ROOM_ID}/webrtc/candidates/host`), cand));
      await assertFails(push(ref(outsiderDb, `rooms/${ROOM_ID}/webrtc/candidates/guest`), cand));
    });

    await runScenario('9. Unauthorized users cannot delete rooms', async () => {
      await seedFullRoom(testEnv);
      await assertFails(remove(ref(guestDb, `rooms/${ROOM_ID}`)));
      await assertFails(remove(ref(outsiderDb, `rooms/${ROOM_ID}`)));
      await assertFails(remove(ref(unauthDb, `rooms/${ROOM_ID}`)));
    });

    await runScenario('10. Valid host room cleanup succeeds', async () => {
      await seedFullRoom(testEnv);
      await assertSucceeds(update(ref(hostDb, `rooms/${ROOM_ID}`), {
        status: 'closed',
        updatedAt: serverTimestamp(),
      }));
      await assertSucceeds(remove(ref(hostDb, `rooms/${ROOM_ID}`)));
      // Confirm non-member read stays blocked after deletion
      await assertFails(get(ref(outsiderDb, `rooms/${ROOM_ID}`)));
    });
  } finally {
    await testEnv.cleanup();
  }

  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`\nSummary: ${results.length - failed}/${results.length} scenarios passed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
