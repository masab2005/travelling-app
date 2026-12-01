import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

// The bottom tab bar's tabs, as one list, so adding a tab later is
// one entry here plus one route file in app/(tabs). Four tabs for
// now, agreed with the user; more come later. The route name must
// match the file name in app/(tabs): home.tsx, my-trips.tsx,
// alerts.tsx, settings.tsx. Icons are Ionicons: the filled name is
// shown in the raised disc for the active tab, the outline name in
// the bar for the rest.
export type TabIconName = ComponentProps<typeof Ionicons>['name'];

export type TabConfig = {
  name: string;
  title: string;
  icon: TabIconName;
  iconOutline: TabIconName;
};

export const TABS: TabConfig[] = [
  { name: 'home', title: 'Home', icon: 'home', iconOutline: 'home-outline' },
  {
    name: 'my-trips',
    title: 'My trips',
    icon: 'map',
    iconOutline: 'map-outline',
  },
  {
    name: 'alerts',
    title: 'Alerts',
    icon: 'notifications',
    iconOutline: 'notifications-outline',
  },
  {
    name: 'settings',
    title: 'Settings',
    icon: 'settings',
    iconOutline: 'settings-outline',
  },
];
