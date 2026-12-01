import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Share,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bell,
  Thermometer,
  Download,
  Trash2,
  LogOut,
  Shield,
  MapPin,
  Calendar,
  X,
  Check,
} from 'lucide-react-native';
import { useAuthStore } from '../../../src/store/authStore';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { colors, typography } from '../../../src/theme/colors';
import { Card } from '../../../src/components/ui/Card';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';
import {
  scheduleDailyOutfitReminder,
  cancelDailyOutfitReminder,
} from '../../../src/lib/notifications';

const CAMPUS_REGIONS = [
  { name: 'Salem, Tamil Nadu', latitude: 11.6643, longitude: 78.146 },
  { name: 'Coimbatore, Tamil Nadu', latitude: 11.0102, longitude: 76.9701 },
  { name: 'Chennai, Tamil Nadu', latitude: 13.0827, longitude: 80.2707 },
  { name: 'Bengaluru, Karnataka', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Hyderabad, Telangana', latitude: 17.385, longitude: 78.4867 },
  { name: 'Mumbai, Maharashtra', latitude: 19.076, longitude: 72.8777 },
  { name: 'New Delhi, Delhi', latitude: 28.6139, longitude: 77.209 },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { user, profile, preferences, updatePreferences, signOut, deleteAccount } = useAuthStore();
  const { items, outfits, wearLogs, plans, wishlist, outfitRatings, rateOutfit } = useWardrobeStore();

  const [notifications, setNotifications] = useState(preferences?.notifications_enabled ?? true);
  const [festivalAlerts, setFestivalAlerts] = useState(preferences?.festival_alerts_enabled ?? true);
  const [tempUnit, setTempUnit] = useState<'celsius' | 'fahrenheit'>(
    preferences?.temperature_unit || 'celsius'
  );
  const [regionModalVisible, setRegionModalVisible] = useState(false);

  const toggleNotifications = async (val: boolean) => {
    setNotifications(val);
    await updatePreferences({ notifications_enabled: val });
    if (val) {
      await scheduleDailyOutfitReminder(8, 30);
      Alert.alert('Reminder Set', 'Daily morning styling reminder scheduled for 8:30 AM.');
    } else {
      await cancelDailyOutfitReminder();
    }
  };

  const toggleFestivalAlerts = async (val: boolean) => {
    setFestivalAlerts(val);
    await updatePreferences({ festival_alerts_enabled: val });
    Alert.alert(
      val ? 'Festival Alerts Enabled' : 'Festival Alerts Muted',
      val
        ? 'You will receive traditional styling suggestions 7 days before major Indian festivals.'
        : 'Festival countdown alerts muted.'
    );
  };

  const toggleTempUnit = async () => {
    const next = tempUnit === 'celsius' ? 'fahrenheit' : 'celsius';
    setTempUnit(next);
    await updatePreferences({ temperature_unit: next });
  };

  const handleSelectRegion = async (region: (typeof CAMPUS_REGIONS)[number]) => {
    await updatePreferences({
      location_name: region.name,
      latitude: region.latitude,
      longitude: region.longitude,
    });
    setRegionModalVisible(false);
    Alert.alert('Region Updated', `Weather & climate picks now tuned for ${region.name}.`);
  };

  // Structured JSON Backup Export
  const handleExportData = async () => {
    const backup = {
      version: '1.0',
      exported_at: new Date().toISOString(),
      user: {
        email: user?.email,
        full_name: profile?.full_name,
      },
      preferences,
      wardrobe_items: items,
      outfits,
      wear_logs: wearLogs,
      plans,
      wishlist,
    };

    try {
      await Share.share({
        message: JSON.stringify(backup, null, 2),
        title: 'WearAgain_Wardrobe_Backup.json',
      });
    } catch (e) {
      Alert.alert('Export Failed', 'Could not share backup file.');
    }
  };

  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/welcome');
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    if (!user) {
      Alert.alert('Guest Mode', 'You are browsing in Guest Mode. Sign in to manage an account.');
      return;
    }
    Alert.alert(
      'Delete Account Permanently?',
      'This will permanently erase your account, wardrobe items, outfits, and private photos. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount();
              router.replace('/(auth)/welcome');
            } catch (e: any) {
              Alert.alert('Deletion Failed', e?.message || 'Unable to delete account right now.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Style feedback</Text>
      <Card style={styles.card}>
        {!outfitRatings.some(r=>r.feedback?.length) && <Text style={styles.settingDesc}>Feedback you give on suggested outfits appears here.</Text>}
        {outfitRatings.filter(r=>r.feedback?.length).map(r=><View key={r.id} style={styles.settingRow}>
          <View style={{flex:1}}><Text style={styles.settingLabel}>{r.feedback?.join(', ')} · {r.occasion}</Text>
          <Text style={styles.settingDesc}>{r.item_ids?.map(id=>items.find(i=>i.id===id)?.name??'Removed piece').join(' + ')}</Text></View>
          <TouchableOpacity onPress={()=>rateOutfit(r.outfit_id,3,r.occasion??undefined,[],r.item_ids??undefined).catch(e=>Alert.alert('Could not reset feedback',String(e)))}>
            <Text>Reset</Text></TouchableOpacity></View>)}
      </Card>
      {/* Preferences Section */}
      <Text style={styles.sectionTitle}>Application Preferences</Text>
      <Card style={styles.card}>
        <View style={styles.settingRow}>
          <View style={styles.rowLeft}>
            <Bell size={18} color={colors.forestGreen} />
            <View>
              <Text style={styles.settingLabel}>Outfit Reminders</Text>
              <Text style={styles.settingDesc}>Notify about planned outfits and rotation</Text>
            </View>
          </View>
          <Switch
            value={notifications}
            onValueChange={toggleNotifications}
            trackColor={{ false: colors.lightGrey, true: colors.forestGreen }}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.rowLeft}>
            <Calendar size={18} color={colors.forestGreen} />
            <View>
              <Text style={styles.settingLabel}>Festival Countdown Alerts</Text>
              <Text style={styles.settingDesc}>
                Advance styling tips for Diwali, Pongal, Onam & Navratri
              </Text>
            </View>
          </View>
          <Switch
            value={festivalAlerts}
            onValueChange={toggleFestivalAlerts}
            trackColor={{ false: colors.lightGrey, true: colors.forestGreen }}
          />
        </View>

        <TouchableOpacity onPress={toggleTempUnit} style={styles.settingRow}>
          <View style={styles.rowLeft}>
            <Thermometer size={18} color={colors.forestGreen} />
            <View>
              <Text style={styles.settingLabel}>Temperature Units</Text>
              <Text style={styles.settingDesc}>
                Currently set to {tempUnit === 'celsius' ? 'Celsius (°C)' : 'Fahrenheit (°F)'}
              </Text>
            </View>
          </View>
          <Text style={styles.unitPill}>
            {tempUnit === 'celsius' ? '°C' : '°F'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setRegionModalVisible(true)}
          style={styles.settingRow}
        >
          <View style={styles.rowLeft}>
            <MapPin size={18} color={colors.forestGreen} />
            <View>
              <Text style={styles.settingLabel}>Campus / Region</Text>
              <Text style={styles.settingDesc}>
                {preferences?.location_name || 'Salem, Tamil Nadu'}
              </Text>
            </View>
          </View>
          <Text style={styles.unitPill}>Change</Text>
        </TouchableOpacity>
      </Card>

      {/* Data Ownership & Privacy */}
      <Text style={styles.sectionTitle}>Data Ownership & Privacy</Text>
      <Card style={styles.card}>
        <TouchableOpacity onPress={handleExportData} style={styles.settingRow}>
          <View style={styles.rowLeft}>
            <Download size={18} color={colors.forestGreen} />
            <View>
              <Text style={styles.settingLabel}>Export Structured Backup</Text>
              <Text style={styles.settingDesc}>
                Export 100% of your wardrobe, outfits & logs in portable JSON format
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <View style={styles.settingRow}>
          <View style={styles.rowLeft}>
            <Shield size={18} color={colors.forestGreen} />
            <View>
              <Text style={styles.settingLabel}>Zero AI Deception</Text>
              <Text style={styles.settingDesc}>
                Your photos are strictly yours; never sold or used for model training
              </Text>
            </View>
          </View>
        </View>
      </Card>

      {/* Session Management */}
      <Text style={styles.sectionTitle}>Account</Text>
      <Card style={styles.card}>
        <TouchableOpacity onPress={handleSignOut} style={styles.settingRow}>
          <View style={styles.rowLeft}>
            <LogOut size={18} color={colors.forestGreen} />
            <Text style={styles.settingLabel}>Sign Out of WearAgain</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleDeleteAccount}
          style={styles.settingRow}
        >
          <View style={styles.rowLeft}>
            <Trash2 size={18} color={colors.error} />
            <Text style={[styles.settingLabel, { color: colors.error }]}>Delete Account</Text>
          </View>
        </TouchableOpacity>
      </Card>
    </ScrollView>

    <Modal visible={regionModalVisible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Campus / Region</Text>
            <TouchableOpacity onPress={() => setRegionModalVisible(false)}>
              <X size={20} color={colors.charcoal} />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            {CAMPUS_REGIONS.map((region) => {
              const selected = preferences?.location_name === region.name;
              return (
                <TouchableOpacity
                  key={region.name}
                  style={styles.settingRow}
                  onPress={() => handleSelectRegion(region)}
                >
                  <Text style={[styles.settingLabel, selected && { color: colors.forestGreen }]}>
                    {region.name}
                  </Text>
                  {selected && <Check size={18} color={colors.forestGreen} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.warmIvory,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.8,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    marginBottom: 20,
    padding: 8,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 10,
  },
  settingLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.charcoal,
  },
  settingDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  unitPill: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.forestGreen,
    backgroundColor: colors.softBeige,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 38, 27, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.warmIvory,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '65%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.charcoal,
  },
});
