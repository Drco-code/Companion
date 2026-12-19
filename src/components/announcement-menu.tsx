import type { Announcement } from '@/data/sakai';

export type AnnouncementMenuProps = {
  item: Announcement | null;
  onClose: () => void;
};

/**
 * iOS and web: nothing to render — iOS uses the native context menu on the row
 * itself. Android has its own file with a Material bottom sheet.
 */
export function AnnouncementMenu(_props: AnnouncementMenuProps) {
  return null;
}
