import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { reloadAppAsync } from 'expo';
import {
  Appearance,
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
import { THEME_MODE_STORAGE_KEY, theme } from '../../src/theme';
import type { RepairPriority } from '../../src/types/trip-setup';
import SectionHeading from '../../src/components/SectionHeading';
import PrimaryButton from '../../src/components/PrimaryButton';
import LiquidButton from '../../src/components/LiquidButton';
import BrandHeader from '../../src/components/BrandHeader';
import { GLASS_RIM, GLASS_SURFACE } from '../../src/theme/glass';
import GlassLayer from '../../src/components/GlassLayer';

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
  const [lightModeEnabled, setLightModeEnabled] = useState(theme.mode === 'light');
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

  const changeLightMode = async (enabled: boolean) => {
    setLightModeEnabled(enabled);
    const savedMode = enabled ? 'light' : 'system';
    try {
      if (Platform.OS === 'web') {
        window.localStorage.setItem(THEME_MODE_STORAGE_KEY, savedMode);
        window.location.reload();
        return;
      }
      await AsyncStorage.setItem(THEME_MODE_STORAGE_KEY, savedMode);
      Appearance.setColorScheme(enabled ? 'light' : 'auto');
      await reloadAppAsync('Apply SafeSafar appearance preference');
    } catch {
      // Keep the control aligned with the active theme if reload fails.
      setLightModeEnabled(theme.mode === 'light');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BrandHeader />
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
            <GlassLayer />
            <View style={styles.profileRow}>
              <View style={styles.profileDetails}>
                <Text style={styles.name}>
                  {currentUser?.name ?? 'No signed-in account'}
                </Text>
                <Text style={styles.email}>
                  {currentUser?.email ?? 'Sign in to manage your account'}
                </Text>
              </View>
              <LiquidButton
                testID="settings-edit-account"
                label="Edit"
                accessibilityLabel="Edit account"
                size="sm"
                disabled={currentUser === null}
                onPress={openEdit}
                backgroundColor={theme.colors.brandSoft}
                borderColor={theme.colors.brandSoft}
                textColor={theme.colors.brand}
                activeTextColor={theme.colors.brand}
                fillColor={theme.colors.backgroundSelected}
                labelFontSize={13}
                labelLineHeight={18}
                style={styles.editButton}
              />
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
            <GlassLayer />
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
          <SectionHeading title="Appearance" />
          <View style={[styles.card, styles.notificationRow]}>
            <GlassLayer />
            <View style={styles.notificationCopy}>
              <Text style={styles.optionTitle}>Light mode</Text>
              <Text style={styles.optionDescription}>
                Use the bright white and sand theme.
              </Text>
            </View>
            <Switch
              testID="light-mode-switch"
              accessibilityLabel="Light mode"
              accessibilityHint="Switch SafeSafar to the white theme."
              value={lightModeEnabled}
              onValueChange={changeLightMode}
              trackColor={{
                false: theme.colors.borderStrong,
                true: theme.colors.brand,
              }}
              thumbColor={theme.colors.surface}
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading title="Notifications" />
          <View style={[styles.card, styles.notificationRow]}>
            <GlassLayer />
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
            <GlassLayer />
            <Text style={styles.aboutText}>
              Demo alerts use historical sample notices and are not live NDMA
              or PMD warnings. Verify current official advisories and road
              conditions before travelling.
            </Text>
            <View style={styles.divider} />
            <Text style={styles.aboutMeta}>
              Version {Constants.expoConfig?.version ?? '1.0.0'}
            </Text>
          </View>
        </View>

        <View style={styles.deleteSection}>
          <LiquidButton
            testID="settings-delete-account"
            label="Delete my account"
            variant="destructive"
            disabled={currentUser === null}
            onPress={() => setDeleteVisible(true)}
            backgroundColor={theme.colors.danger.background}
            borderColor={theme.colors.danger.background}
            textColor={theme.colors.danger.text}
            activeTextColor={theme.colors.textInverse}
            fillColor={theme.colors.danger.backgroundBold}
            style={styles.deleteButton}
          />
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
            <GlassLayer />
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
              <LiquidButton
                label="Cancel"
                size="default"
                onPress={() => setEditVisible(false)}
                backgroundColor="transparent"
                borderColor="transparent"
                textColor={theme.colors.textSubtle}
                activeTextColor={theme.colors.text}
                fillColor={theme.colors.mutedStrong}
                style={{ paddingHorizontal: theme.spacing.space150 }}
              />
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
            <GlassLayer />
            <Text style={styles.modalTitle}>Delete your account?</Text>
            <Text style={styles.modalBody}>
              This removes your account from this app and cannot be undone.
            </Text>
            <View style={styles.modalActions}>
              <LiquidButton
                testID="cancel-delete-account"
                label="Cancel"
                size="default"
                onPress={() => setDeleteVisible(false)}
                backgroundColor="transparent"
                borderColor="transparent"
                textColor={theme.colors.textSubtle}
                activeTextColor={theme.colors.text}
                fillColor={theme.colors.mutedStrong}
                style={{ paddingHorizontal: theme.spacing.space150 }}
              />
              <LiquidButton
                testID="confirm-delete-account"
                label="Delete account"
                variant="destructive"
                size="sm"
                onPress={confirmDelete}
                backgroundColor={theme.colors.danger.backgroundBold}
                borderColor={theme.colors.danger.backgroundBold}
                textColor={theme.colors.textInverse}
                activeTextColor={theme.colors.textInverse}
                fillColor={theme.colors.danger.border}
                labelFontSize={13}
                labelLineHeight={18}
                style={{ minHeight: 48, paddingHorizontal: theme.spacing.space150 }}
              />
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
    backgroundColor: GLASS_SURFACE,
    borderColor: GLASS_RIM,
    borderWidth: 1,
    borderRadius: theme.radius.surface,
    overflow: 'hidden',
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
    minHeight: 44,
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
    backgroundColor: GLASS_SURFACE,
    borderColor: GLASS_RIM,
    borderWidth: 1,
    borderRadius: theme.radius.surface,
    overflow: 'hidden',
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
