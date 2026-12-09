import type { Conversation, DateGroupLabel } from '@/types/chat';

const GROUP_ORDER: DateGroupLabel[] = [
  'Today',
  'Yesterday',
  'Previous 7 Days',
  'Previous 30 Days',
  'Older',
];

export function getDateGroupLabel(timestamp: number, now = Date.now()): DateGroupLabel {
  const target = new Date(timestamp);
  const current = new Date(now);

  const startOfToday = new Date(
    current.getFullYear(),
    current.getMonth(),
    current.getDate(),
  ).getTime();

  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate(),
  ).getTime();

  const diffDays = Math.floor((startOfToday - startOfTarget) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays <= 7) return 'Previous 7 Days';
  if (diffDays <= 30) return 'Previous 30 Days';
  return 'Older';
}

export interface GroupedConversations {
  label: DateGroupLabel;
  items: Conversation[];
}

export function groupConversationsByDate(
  conversations: Conversation[],
): GroupedConversations[] {
  const buckets = new Map<DateGroupLabel, Conversation[]>();
  for (const label of GROUP_ORDER) {
    buckets.set(label, []);
  }

  for (const conv of conversations) {
    const label = getDateGroupLabel(conv.updatedAt);
    buckets.get(label)?.push(conv);
  }

  return GROUP_ORDER.map((label) => ({
    label,
    items: buckets.get(label) ?? [],
  })).filter((group) => group.items.length > 0);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  return `${value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`;
}

export function formatRelativeTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
