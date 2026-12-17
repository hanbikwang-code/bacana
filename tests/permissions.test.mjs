import assert from "node:assert/strict";

function canCreateGroupEvent(role) {
  return role === "ADMIN" || role === "MEMBER";
}

function canModifyEvent({ userId, eventCreatorId, groupId, groupRole }) {
  if (!groupId) return userId === eventCreatorId;
  if (groupRole === "ADMIN") return true;
  if (groupRole === "MEMBER" && userId === eventCreatorId) return true;
  return false;
}

function maskEventForViewer(event, viewerUserId) {
  if (event.creatorId === viewerUserId) return event;
  if (event.visibility === "PRIVATE") return null;
  if (event.visibility === "BUSY_ONLY") {
    return {
      ...event,
      title: "Sibuk (Agenda Pribadi)",
      description: "",
      location: "",
    };
  }
  return event;
}

// 1. Role creation checks
assert.equal(canCreateGroupEvent("ADMIN"), true);
assert.equal(canCreateGroupEvent("MEMBER"), true);
assert.equal(canCreateGroupEvent("VIEWER"), false);

// 2. Event modification checks
assert.equal(
  canModifyEvent({
    userId: "u1",
    eventCreatorId: "u2",
    groupId: "g1",
    groupRole: "ADMIN",
  }),
  true
);
assert.equal(
  canModifyEvent({
    userId: "u1",
    eventCreatorId: "u2",
    groupId: "g1",
    groupRole: "MEMBER",
  }),
  false
);
assert.equal(
  canModifyEvent({
    userId: "u1",
    eventCreatorId: "u1",
    groupId: "g1",
    groupRole: "MEMBER",
  }),
  true
);
assert.equal(
  canModifyEvent({
    userId: "u1",
    eventCreatorId: "u1",
    groupId: "g1",
    groupRole: "VIEWER",
  }),
  false
);

// 3. Visibility masking checks
const privateEv = {
  id: "e1",
  title: "Dokter Gigi",
  description: "Pribadi",
  location: "Klinik",
  visibility: "PRIVATE",
  creatorId: "u1",
  groupId: null,
};
assert.equal(maskEventForViewer(privateEv, "u2"), null);
assert.equal(maskEventForViewer(privateEv, "u1")?.title, "Dokter Gigi");

const busyEv = {
  id: "e2",
  title: "Meeting Rahasia",
  description: "Detail rahasia",
  location: "Ruang 1",
  visibility: "BUSY_ONLY",
  creatorId: "u1",
  groupId: "g1",
};
const masked = maskEventForViewer(busyEv, "u2");
assert.equal(masked?.title, "Sibuk (Agenda Pribadi)");
assert.equal(masked?.description, "");
assert.equal(masked?.location, "");

console.log("All permission and visibility tests passed!");
