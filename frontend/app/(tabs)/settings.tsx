import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useAuth } from '../../src/store/AuthContext';
import { theme } from '../../src/theme';
import type { RepairPriority } from '../../src/types/trip-setup';
import SectionHeading from '../../src/components/SectionHeading';
import PrimaryButton from '../../src/components/PrimaryButton';
import TravelWallpaper from '../../src/components/TravelWallpaper';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PRIORITY_OPTIONS: {
  value: RepairPriority;
  label: string;
  description: string;
}[] = [
  {
    value: 'cheap',
    label: 'Keep it cheap',
    description: 'Prefer lower-cost choices.',
  },
  {
    value: 'interests',
    label: 'Keep my interests',
    description: 'Prioritize the activities you enjoy.',
  },
  {
    value: 'close',
    label: 'Keep my plan close to the original',
    description: 'Make as few changes to your plan as possible.',
  },
];

export default function Settings() {
  const { currentUser, updateAccount, signOut, deleteAccount } = useAuth();
  const [priority, setPriority] = useState<RepairPriority>('cheap');
  const [safetyAlerts, setSafetyAlerts] = useState(true);
  const [editVisible, setEditVisible] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [emailDraft, setEmailDraft] = useState('');
  const [editError, setEditError] = useState('');

  const openEdit = () => {
    if (currentUser === null) {
      return;
    }
    setNameDraft(currentUser.name);
    setEmailDraft(currentUser.email);
    setEditError('');
    setEditVisible(true);
  };

  const saveProfile = () => {
    if (currentUser === null) {
      return;
    }

    const name = nameDraft.trim();
    const email = emailDraft.trim().toLowerCase();
    if (name.length === 0) {
      setEditError('Enter your name.');
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      setEditError('Enter a valid email address.');
      return;
    }

    const result = updateAccount(currentUser.id, name, email);
    if (result === 'email-taken') {
      setEditError('That email is already used by another account.');
      return;
    }
    if (result !== 'updated') {
      setEditError('Your account could not be updated. Please try again.');
      return;
    }
    setEditVisible(false);
  };

  const logOut = () => {
    signOut();
    router.replace('/login');
  };

  const confirmDelete = () => {
    if (currentUser === null) {
      return;
    }
    deleteAccount(currentUser.id);
    setDeleteVisible(false);
    router.replace('/login');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <TravelWallpaper />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title} accessibilityRole="header">
          Settings
        </Text>
        <Text style={styles.intro}>
          Manage your account and travel preferences.
        </Text>

        <View style={styles.section}>
          <SectionHeading title="Account" />
          <View style={styles.card}>
            <View style={styles.profileRow}>
              <View style={styles.profileDetails}>
                <Text style={styles.name}>
                  {currentUser?.name ?? 'No signed-in account'}
                </Text>
                <Text style={styles.email}>
                  {currentUser?.email ?? 'Sign in to manage your account'}
                </Text>
              </View>
              <Pressable
                testID="settings-edit-account"
                accessibilityRole="button"
                accessibilityLabel="Edit account"
                accessibilityState={{ disabled: currentUser === null }}
                disabled={currentUser === null}
                onPress={openEdit}
                style={styles.editButton}
              >
                <Text style={styles.editLabel}>Edit</Text>
              </Pressable>
            </View>
            <View style={styles.divider} />
            <Pressable
              testID="settings-logout"
              accessibilityRole="button"
              disabled={currentUser === null}
              onPress={logOut}
              style={({ pressed }) => [
                styles.accountAction,
                pressed ? styles.actionPressed : null,
              ]}
            >
              <Text style={styles.actionLabel}>Log out</Text>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading title="Trip defaults" />
          <View style={styles.card}>
            <Text style={styles.cardIntro}>
              Choose what matters most when your plan needs to change.
            </Text>
            {PRIORITY_OPTIONS.map((option, index) => {
              const selected = priority === option.value;
              return (
                <Pressable
                  key={option.value}
                  testID={`priority-${option.value}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => setPriority(option.value)}
                  style={[
                    styles.priorityOption,
                    index < PRIORITY_OPTIONS.length - 1
                      ? styles.optionDivider
                      : null,
                  ]}
                >
                  <View style={styles.priorityCopy}>
                    <Text style={styles.optionTitle}>{option.label}</Text>
                    <Text style={styles.optionDescription}>
                      {option.description}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.radioOuter,
                      selected ? styles.radioSelected : null,
                    ]}
                  >
                    {selected ? <View style={styles.radioInner} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading title="Notifications" />
          <View style={[styles.card, styles.notificationRow]}>
            <View style={styles.notificationCopy}>
              <Text style={styles.optionTitle}>Safety alerts</Text>
              <Text style={styles.optionDescription}>
                Recommended to stay informed about your trips.
              </Text>
            </View>
            <Switch
              testID="safety-alerts-switch"
              accessibilityLabel="Safety alerts"
              value={safetyAlerts}
              onValueChange={setSafetyAlerts}
              trackColor={{
                false: theme.colors.borderStrong,
                true: theme.colors.brand,
              }}
              thumbColor={theme.colors.surface}
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading title="About" />
          <View style={styles.card}>
            <Text style={styles.aboutText}>
              Alerts come from official NDMA and PMD advisories. They are
              guidance, not a guarantee. Always check road conditions before
              you travel.
            </Text>
            <View style={styles.divider} />
            <Text style={styles.aboutMeta}>
              Advisories last checked: today, 8:00 am
            </Text>
            <Text style={styles.aboutMeta}>
              Version {Constants.expoConfig?.version ?? '1.0.0'}
            </Text>
            <Text style={styles.demoNotice}>
              Preview only: advisory data is mock data, not a live feed.
            </Text>
          </View>
        </View>

        <View style={styles.deleteSection}>
          <Pressable
            testID="settings-delete-account"
            accessibilityRole="button"
            accessibilityState={{ disabled: currentUser === null }}
            disabled={currentUser === null}
            onPress={() => setDeleteVisible(true)}
            style={({ pressed }) => [
              styles.deleteButton,
              pressed ? styles.actionPressed : null,
            ]}
          >
            <Text style={styles.deleteLabel}>Delete my account</Text>
          </Pressable>
          <Text style={styles.deleteHint}>
            This permanently removes your account from this app.
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={editVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            accessibilityViewIsModal
            style={styles.modalCard}
            testID="edit-account-modal"
          >
            <Text style={styles.modalTitle}>Edit account</Text>
            <Text style={styles.inputLabel}>Name</Text>
            <TextInput
              testID="edit-name-input"
              accessibilityLabel="Name"
              value={nameDraft}
              onChangeText={setNameDraft}
              autoCapitalize="words"
              autoCorrect={false}
              style={styles.textInput}
              placeholder="Your name"
              placeholderTextColor={theme.colors.textMuted}
            />
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              testID="edit-email-input"
              accessibilityLabel="Email"
              value={emailDraft}
              onChangeText={setEmailDraft}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              style={styles.textInput}
              placeholder="you@example.com"
              placeholderTextColor={theme.colors.textMuted}
            />
            {editError.length > 0 ? (
              <Text
                testID="edit-account-error"
                accessibilityLiveRegion="polite"
                style={styles.error}
              >
                {editError}
              </Text>
            ) : null}
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setEditVisible(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelLabel}>Cancel</Text>
              </Pressable>
              <View style={styles.saveButton}>
                <PrimaryButton
                  testID="save-account"
                  label="Save"
                  onPress={saveProfile}
                />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={deleteVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            accessibilityViewIsModal
            style={styles.modalCard}
            testID="delete-account-modal"
          >
            <Text style={styles.modalTitle}>Delete your account?</Text>
            <Text style={styles.modalBody}>
              This removes your account from this app and cannot be undone.
              This demo keeps accounts in memory only; sample trips are not
              saved to your account.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                testID="cancel-delete-account"
                accessibilityRole="button"
                onPress={() => setDeleteVisible(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelLabel}>Cancel</Text>
              </Pressable>
              <Pressable
                testID="confirm-delete-account"
                accessibilityRole="button"
                onPress={confirmDelete}
                style={({ pressed }) => [
                  styles.confirmDeleteButton,
                  pressed ? styles.actionPressed : null,
                ]}
              >
                <Text style={styles.confirmDeleteLabel}>Delete account</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  content: {
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space200,
    paddingBottom: theme.tabs.contentBottomPadding,
  },
  title: {
    ...theme.typography.display,
    color: theme.colors.text,
  },
  intro: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space050,
    marginBottom: theme.spacing.space300,
  },
  section: {
    marginBottom: theme.spacing.space300,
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
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space100,
  },
  profileDetails: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  email: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space050,
  },
  editButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.space150,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.brandSoft,
  },
  editLabel: {
    ...theme.typography.label,
    color: theme.colors.brand,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.space150,
  },
  accountAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionLabel: {
    ...theme.typography.bodySmall,
    fontWeight: '600',
    color: theme.colors.text,
  },
  chevron: {
    fontSize: 24,
    color: theme.colors.textMuted,
  },
  actionPressed: {
    opacity: 0.72,
  },
  cardIntro: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
    marginBottom: theme.spacing.space100,
  },
  priorityOption: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space150,
  },
  optionDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  priorityCopy: {
    flex: 1,
    paddingVertical: theme.spacing.space100,
  },
  optionTitle: {
    ...theme.typography.bodySmall,
    fontWeight: '600',
    color: theme.colors.text,
  },
  optionDescription: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space050,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: theme.radius.full,
    borderWidth: 2,
    borderColor: theme.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: theme.colors.brand,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.brand,
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space150,
  },
  notificationCopy: {
    flex: 1,
  },
  aboutText: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
  },
  aboutMeta: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space100,
  },
  demoNotice: {
    ...theme.typography.caption,
    color: theme.colors.warning.text,
    marginTop: theme.spacing.space150,
  },
  deleteSection: {
    marginTop: theme.spacing.space100,
    marginBottom: theme.spacing.space300,
  },
  deleteButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.danger.background,
    borderRadius: theme.radius.full,
  },
  deleteLabel: {
    ...theme.typography.buttonLabel,
    color: theme.colors.danger.text,
  },
  deleteHint: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    textAlign: 'center',
    marginTop: theme.spacing.space100,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(17, 17, 20, 0.45)',
    padding: theme.spacing.space300,
  },
  modalCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.surface,
    padding: theme.spacing.space300,
    shadowColor: theme.elevation.overlay.color,
    shadowOpacity: theme.elevation.overlay.opacity,
    shadowRadius: theme.elevation.overlay.radius,
    shadowOffset: { width: 0, height: theme.elevation.overlay.offsetY },
    elevation: theme.elevation.overlay.elevation,
  },
  modalTitle: {
    ...theme.typography.sectionTitle,
    color: theme.colors.text,
    marginBottom: theme.spacing.space200,
  },
  inputLabel: {
    ...theme.typography.label,
    color: theme.colors.text,
    marginBottom: theme.spacing.space050,
  },
  textInput: {
    ...theme.typography.bodySmall,
    minHeight: 48,
    color: theme.colors.text,
    backgroundColor: theme.colors.field,
    borderRadius: theme.radius.control,
    paddingHorizontal: theme.spacing.space150,
    marginBottom: theme.spacing.space150,
  },
  error: {
    ...theme.typography.caption,
    color: theme.colors.danger.text,
    marginTop: -theme.spacing.space050,
    marginBottom: theme.spacing.space100,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: theme.spacing.space100,
    marginTop: theme.spacing.space100,
  },
  cancelButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.space150,
  },
  cancelLabel: {
    ...theme.typography.buttonLabel,
    color: theme.colors.textSubtle,
  },
  saveButton: {
    width: 116,
  },
  modalBody: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
  confirmDeleteButton: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.space150,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.danger.backgroundBold,
  },
  confirmDeleteLabel: {
    ...theme.typography.label,
    color: theme.colors.textInverse,
  },
});
