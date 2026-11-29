"use client";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
  Timestamp,
  onSnapshot,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  tenureStartInstant,
  tenureEndInstant,
  nextTenureDateStr,
  tenureStatus,
} from "@/lib/utils/tenure";

// ===================================================================
// Profiles (public: approved members only)
// ===================================================================

export async function listApprovedProfiles() {
  const snap = await getDocs(collection(db, "profiles"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function watchApprovedProfiles(cb) {
  return onSnapshot(collection(db, "profiles"), (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

// ===================================================================
// Tenures (voting windows)
// ===================================================================

export function watchAllTenures(cb) {
  const q = query(collection(db, "tenures"), orderBy("startAt", "desc"));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function getTenure(tenureId) {
  const snap = await getDoc(doc(db, "tenures", tenureId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/** The window that's open right now, if any (scanned client-side — the
 *  collection is tiny, a handful of docs per month, so this is cheap). */
export function pickOpenTenure(tenures, now = new Date()) {
  return tenures.find((t) => tenureStatus(t, now) === "open") || null;
}

export function pickLatestAnnounced(tenures) {
  return tenures.find((t) => t.winners) || null;
}

/** Create `count` consecutive weekly windows starting on `firstThursday`
 *  (a "YYYY-MM-DD" string). Refuses to overlap an existing window. */
export async function scheduleWindows({ firstThursday, count, carryPoolsFrom, adminUid }) {
  const existing = await getDocs(collection(db, "tenures"));
  const existingIds = new Set(existing.docs.map((d) => d.id));

  let carryHOH = [];
  let carryAsstHOH = [];
  if (carryPoolsFrom) {
    const src = await getTenure(carryPoolsFrom);
    if (src) {
      carryHOH = src.poolsHOH || [];
      carryAsstHOH = src.poolsAsstHOH || [];
    }
  }

  let cursor = firstThursday;
  const created = [];
  for (let i = 0; i < count; i++) {
    if (existingIds.has(cursor)) {
      throw new Error(`A window already exists for ${cursor} — nothing was created.`);
    }
    created.push(cursor);
    cursor = nextTenureDateStr(cursor);
  }

  cursor = firstThursday;
  for (let i = 0; i < count; i++) {
    const startAt = Timestamp.fromDate(tenureStartInstant(cursor));
    const endAt = Timestamp.fromDate(tenureEndInstant(cursor));
    await setDoc(doc(db, "tenures", cursor), {
      startAt,
      endAt,
      poolsHOH: carryHOH,
      poolsAsstHOH: carryAsstHOH,
      winners: null,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
    });
    cursor = nextTenureDateStr(cursor);
  }
  await logAudit(adminUid, "schedule_windows", { windows: created });
  return created;
}

export async function deleteWindow(tenureId, adminUid) {
  // Delete any votes cast in this window first (rules forbid deleting
  // votes directly, so this uses the admin SDK's... no wait, client SDK:
  // admins can't delete votes per the rules either — by design, votes
  // are permanent. So a deleted window simply orphans its votes; they
  // stop mattering because nothing reads a vote outside its own tenure.
  await deleteDoc(doc(db, "tenures", tenureId));
  await logAudit(adminUid, "delete_window", { tenureId });
}

export async function savePools(tenureId, poolsHOH, poolsAsstHOH, adminUid) {
  await updateDoc(doc(db, "tenures", tenureId), { poolsHOH, poolsAsstHOH });
  await logAudit(adminUid, "save_pools", { tenureId, hoh: poolsHOH.length, asstHoh: poolsAsstHOH.length });
}

// ===================================================================
// Votes
// ===================================================================

export async function myVoteFor(uid, tenureId, category) {
  const voteId = `${uid}_${tenureId}_${category}`;
  const snap = await getDoc(doc(db, "votes", voteId));
  return snap.exists() ? snap.data() : null;
}

export async function castVote({ uid, tenureId, category, candidateUid }) {
  const voteId = `${uid}_${tenureId}_${category}`;
  await setDoc(doc(db, "votes", voteId), {
    voterUid: uid,
    tenureId,
    category,
    candidateUid,
    createdAt: serverTimestamp(),
  });
}

/** Admin-only: tally every vote in a tenure. Returns counts per candidate
 *  per category, sorted descending. */
export async function tallyVotes(tenureId) {
  const q = query(collection(db, "votes"), where("tenureId", "==", tenureId));
  const snap = await getDocs(q);
  const counts = { hoh: {}, asstHoh: {} };
  snap.docs.forEach((d) => {
    const v = d.data();
    const bucket = v.category === "hoh" ? counts.hoh : counts.asstHoh;
    bucket[v.candidateUid] = (bucket[v.candidateUid] || 0) + 1;
  });
  const rank = (bucket) =>
    Object.entries(bucket)
      .map(([uid, votes]) => ({ uid, votes }))
      .sort((a, b) => b.votes - a.votes);
  return { hoh: rank(counts.hoh), asstHoh: rank(counts.asstHoh), total: snap.size };
}

// ===================================================================
// Announcing winners
// ===================================================================

export async function announceWinners({ tenureId, hohUid, asstHohUid, adminUid }) {
  const [hohProfile, asstProfile] = await Promise.all([
    getDoc(doc(db, "profiles", hohUid)),
    getDoc(doc(db, "profiles", asstHohUid)),
  ]);

  const winners = {
    hoh: { uid: hohUid, ...hohProfile.data() },
    asstHoh: { uid: asstHohUid, ...asstProfile.data() },
  };

  const serviceStartStr = nextTenureDateStr(tenureId);
  const serviceStart = Timestamp.fromDate(tenureStartInstant(serviceStartStr));
  const serviceEnd = Timestamp.fromDate(tenureEndInstant(serviceStartStr));

  // Winner photo/name are written straight onto the tenure doc (not
  // just a uid reference the frontend has to go re-fetch) — that way
  // the home page's live listener has everything it needs the instant
  // this write lands, with no second read in between.
  await updateDoc(doc(db, "tenures", tenureId), {
    winners,
    serviceStart,
    serviceEnd,
    announcedAt: serverTimestamp(),
    announcedBy: adminUid,
  });

  await logAudit(adminUid, "announce_winners", { tenureId, hohUid, asstHohUid });
}

export async function undoAnnouncement(tenureId, adminUid) {
  await updateDoc(doc(db, "tenures", tenureId), {
    winners: null,
    serviceStart: null,
    serviceEnd: null,
    announcedAt: null,
    announcedBy: null,
  });
  await logAudit(adminUid, "undo_announcement", { tenureId });
}

// ===================================================================
// Win-history badges ("Won HOH - Oct 2026", "2x Asst. HOH") — purely
// derived, client-side, from the public tenures collection.
// ===================================================================

export function computeWinHistory(tenures) {
  const history = {}; // uid -> { hoh: [dateStr...], asstHoh: [dateStr...] }
  tenures
    .filter((t) => t.winners)
    .forEach((t) => {
      const hUid = t.winners.hoh?.uid;
      const aUid = t.winners.asstHoh?.uid;
      if (hUid) {
        history[hUid] = history[hUid] || { hoh: [], asstHoh: [] };
        history[hUid].hoh.push(t.id);
      }
      if (aUid) {
        history[aUid] = history[aUid] || { hoh: [], asstHoh: [] };
        history[aUid].asstHoh.push(t.id);
      }
    });
  return history;
}

// ===================================================================
// Admin: accounts
// ===================================================================

export async function listAllUsers() {
  const snap = await getDocs(collection(db, "users"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function watchAllUsers(cb) {
  return onSnapshot(collection(db, "users"), (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function approveUser(targetUid, adminUid) {
  const userSnap = await getDoc(doc(db, "users", targetUid));
  if (!userSnap.exists()) throw new Error("No such user.");
  const u = userSnap.data();

  await updateDoc(doc(db, "users", targetUid), { approved: true });
  await setDoc(doc(db, "profiles", targetUid), {
    displayName: u.displayName,
    photoDataUrl: u.photoDataUrl,
  });
  await logAudit(adminUid, "approve_user", { targetUid });
}

export async function unapproveUser(targetUid, adminUid) {
  await updateDoc(doc(db, "users", targetUid), { approved: false });
  await deleteDoc(doc(db, "profiles", targetUid));
  await logAudit(adminUid, "unapprove_user", { targetUid });
}

export async function setAdmin(targetUid, makeAdmin, adminUid) {
  if (makeAdmin) {
    await setDoc(doc(db, "admins", targetUid), { note: "promoted", since: serverTimestamp() });
  } else {
    await deleteDoc(doc(db, "admins", targetUid));
  }
  await logAudit(adminUid, makeAdmin ? "make_admin" : "remove_admin", { targetUid });
}

export function watchAllAdmins(cb) {
  return onSnapshot(collection(db, "admins"), (snap) => cb(new Set(snap.docs.map((d) => d.id))));
}

// ===================================================================
// Audit log
// ===================================================================

async function logAudit(adminUid, action, details) {
  try {
    await addDoc(collection(db, "auditLog"), {
      adminUid,
      action,
      details,
      at: serverTimestamp(),
    });
  } catch {
    // Non-fatal — the primary write already succeeded.
  }
}

export function watchAuditLog(cb) {
  const q = query(collection(db, "auditLog"), orderBy("at", "desc"));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
}
