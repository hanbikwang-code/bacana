export type GroupRole = "ADMIN" | "MEMBER" | "VIEWER";
export type EventVisibility = "PRIVATE" | "BUSY_ONLY" | "GROUP_SHARED";
export type EventCategory = "GENERAL" | "HEALTH" | "FOOD" | "TRAVEL" | "SPORTS" | "CELEBRATION";
export type RSVPStatus = "GOING" | "MAYBE" | "NOT_GOING";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

export interface GroupMemberItem {
  id: string;
  groupId: string;
  userId: string;
  role: GroupRole;
  user: UserProfile;
}

export interface GroupItem {
  id: string;
  name: string;
  description: string;
  color: string;
  inviteCode: string;
  myRole: GroupRole;
  members: GroupMemberItem[];
}

export interface EventRSVPItem {
  id: string;
  eventId: string;
  userId: string;
  status: RSVPStatus;
  user: {
    id: string;
    name: string;
    avatarColor: string;
  };
}

export interface CalendarEventItem {
  id: string;
  title: string;
  description: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  location: string;
  visibility: EventVisibility;
  category: EventCategory;
  creatorId: string;
  groupId: string | null;
  creator: {
    id: string;
    name: string;
    avatarColor: string;
  };
  group: {
    id: string;
    name: string;
    color: string;
  } | null;
  rsvps: EventRSVPItem[];
  _count?: {
    messages: number;
  };
}

export interface PollOptionItem {
  id: string;
  pollId: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  votes: Array<{
    id: string;
    userId: string;
    user: {
      id: string;
      name: string;
      avatarColor: string;
    };
  }>;
}

export interface SchedulePollItem {
  id: string;
  groupId: string;
  creatorId: string;
  title: string;
  description: string;
  category: EventCategory;
  status: "OPEN" | "CLOSED" | "CONVERTED";
  convertedEventId: string | null;
  group: {
    id: string;
    name: string;
    color: string;
  };
  creator: {
    id: string;
    name: string;
  };
  options: PollOptionItem[];
}

export interface ChatMessageItem {
  id: string;
  groupId: string;
  eventId: string | null;
  userId: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    avatarColor: string;
  };
}
