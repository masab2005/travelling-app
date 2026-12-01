import { Tabs } from 'expo-router';
import TabBar from '../../src/components/TabBar';
import { TABS } from '../../src/navigation/tabs';

// The tab group: Home, My trips, Alerts, Settings. The custom
// tabBar is one shared component, so it stays mounted and the disc
// can travel smoothly across tab switches. Auth screens stay in the
// root Stack; trip setup is a flow screen outside this group, so it
// has no tab bar.
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{ title: tab.title }}
        />
      ))}
    </Tabs>
  );
}
