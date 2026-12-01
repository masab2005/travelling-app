import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../src/theme';
import { DESTINATIONS } from '../../src/data/destinations';
import { MOCK_ADVISORIES } from '../../src/data/mock-advisories';
import type { MockAdvisory } from '../../src/data/mock-advisories';
import TravelWallpaper from '../../src/components/TravelWallpaper';
import StatusLozenge from '../../src/components/StatusLozenge';
import SectionHeading from '../../src/components/SectionHeading';

export default function Alerts() {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <TravelWallpaper />
      <FlatList
        testID="alerts-list"
        data={MOCK_ADVISORIES}
        keyExtractor={(advisory) => advisory.id}
        renderItem={({ item }: { item: MockAdvisory }) => {
          const location =
            DESTINATIONS.find(
              (destination) => destination.id === item.locationId,
            )?.name ?? item.locationId;

          return (
            <View testID={`alert-card-${item.id}`} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.hazard}>{item.hazard}</Text>
                <StatusLozenge
                  safety={item.advisoryClass === 1 ? 'watch' : 'alert'}
                />
              </View>
              <Text style={styles.location}>{location}</Text>
              <Text style={styles.description}>{item.text}</Text>
              <Text style={styles.tags}>{item.tags.join(' · ')}</Text>
            </View>
          );
        }}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.cardGap} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <SectionHeading title="Alerts" />
            <Text style={styles.disclaimer}>
              Demo advisories only—not live NDMA or PMD warnings.
            </Text>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.empty}>No demo advisories right now.</Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  listContent: {
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space150,
    paddingBottom: theme.tabs.contentBottomPadding,
  },
  header: {
    marginBottom: theme.spacing.space150,
  },
  disclaimer: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.surface,
    padding: theme.spacing.space200,
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.space100,
  },
  hazard: {
    ...theme.typography.heading,
    color: theme.colors.text,
    flexShrink: 1,
  },
  location: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space050,
  },
  description: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    marginTop: theme.spacing.space150,
  },
  tags: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space100,
    textTransform: 'capitalize',
  },
  cardGap: {
    height: theme.spacing.space150,
  },
  empty: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
});
