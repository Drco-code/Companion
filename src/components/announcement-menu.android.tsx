import { BottomSheet, Column, Host, ListItem, RNHostView, Text } from '@expo/ui';

import type { AnnouncementMenuProps } from '@/components/announcement-menu';
import { Icon } from '@/components/icon';
import { useAnnouncementActions } from '@/hooks/use-announcement-actions';
import { useColors } from '@/theme/colors';

function Actions({ id, title, onClose }: { id: string; title: string; onClose: () => void }) {
  const c = useColors();
  const { all } = useAnnouncementActions(id);
  return (
    <Column spacing={0}>
      {/* Lines up with the list item text (16dp item inset), with room before the first action. */}
      <Text
        style={{ paddingHorizontal: 16, paddingBottom: 8 }}
        textStyle={{ fontSize: 14, fontWeight: '500', color: c.textSecondary as string }}
        numberOfLines={1}
      >
        {title}
      </Text>
      {all.map((action) => (
        <ListItem
          key={action.key}
          onPress={() => {
            action.run();
            onClose();
          }}
          leading={
            <RNHostView matchContents>
              <Icon ios={action.icon.ios} android={action.icon.android} size={24} color={c.textSecondary as string} />
            </RNHostView>
          }
        >
          {action.label}
        </ListItem>
      ))}
    </Column>
  );
}

/** Android long-press menu: a native Material 3 modal bottom sheet of actions. */
export function AnnouncementMenu({ item, onClose }: AnnouncementMenuProps) {
  return (
    <Host matchContents>
      <BottomSheet isPresented={item !== null} onDismiss={onClose} contentPadding={{ top: 0, bottom: 24 }}>
        {item ? <Actions id={item.id} title={`${item.courseCode} · ${item.title}`} onClose={onClose} /> : null}
      </BottomSheet>
    </Host>
  );
}
