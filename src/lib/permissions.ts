export type GroupRole = "ADMIN" | "MEMBER" | "VIEWER";
export type EventVisibility = "PRIVATE" | "BUSY_ONLY" | "GROUP_SHARED";

export function canCreateGroupEvent(role: GroupRole | null | undefined): boolean {
  return role === "ADMIN" || role === "MEMBER";
}

export function canModifyEvent(params: {
  userId: string;
  eventCreatorId: string;
  groupId: string | null;
  groupRole: GroupRole | null | undefined;
}): boolean {
  if (!params.groupId) {
    return params.userId === params.eventCreatorId;
  }
  if (params.groupRole === "ADMIN") return true;
  if (params.groupRole === "MEMBER" && params.userId === params.eventCreatorId) {
    return true;
  }
  return false;
}

export function canManageGroup(role: GroupRole | null | undefined): boolean {
  return role === "ADMIN";
}

export function canParticipateInGroup(role: GroupRole | null | undefined): boolean {
  return role === "ADMIN" || role === "MEMBER";
}

export function maskEventForViewer<
  T extends {
    id: string;
    title: string;
    description: string;
    location: string;
    visibility: string;
    creatorId: string;
    groupId: string | null;
  }
>(event: T, viewerUserId: string): T | null {
  if (event.creatorId === viewerUserId) {
    return event;
  }
  if (event.visibility === "PRIVATE") {
    return null;
  }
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
