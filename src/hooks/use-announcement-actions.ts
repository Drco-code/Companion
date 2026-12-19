import { useSakai } from '@/providers/sakai-provider';

export type AnnouncementAction = {
  key: 'read' | 'pin' | 'hide';
  label: string;
  icon: { ios: string; android: string };
  run: () => void;
};

/**
 * Read/unread, pin and hide for one announcement. All three only change this
 * phone — Sakai itself is never modified.
 */
export function useAnnouncementActions(id: string) {
  const {
    readAnnouncementIds,
    pinnedAnnouncementIds,
    hiddenAnnouncementIds,
    setAnnouncementRead,
    setAnnouncementPinned,
    setAnnouncementHidden,
  } = useSakai();
  const unread = !readAnnouncementIds.includes(id);
  const pinned = pinnedAnnouncementIds.includes(id);
  const hidden = hiddenAnnouncementIds.includes(id);

  const read: AnnouncementAction = {
    key: 'read',
    label: unread ? 'Mark as read' : 'Mark as unread',
    icon: unread
      ? { ios: 'envelope.open', android: 'mark_email_read' }
      : { ios: 'envelope.badge', android: 'mark_email_unread' },
    run: () => void setAnnouncementRead(id, unread),
  };
  const pin: AnnouncementAction = {
    key: 'pin',
    label: pinned ? 'Unpin' : 'Pin',
    icon: pinned ? { ios: 'pin.slash', android: 'keep_off' } : { ios: 'pin', android: 'keep' },
    run: () => void setAnnouncementPinned(id, !pinned),
  };
  const hide: AnnouncementAction = {
    key: 'hide',
    label: hidden ? 'Show in Inbox' : 'Hide',
    icon: hidden ? { ios: 'eye', android: 'visibility' } : { ios: 'eye.slash', android: 'visibility_off' },
    run: () => void setAnnouncementHidden(id, !hidden),
  };

  return { unread, pinned, hidden, read, pin, hide, all: hidden ? [read, hide] : [read, pin, hide] };
}
