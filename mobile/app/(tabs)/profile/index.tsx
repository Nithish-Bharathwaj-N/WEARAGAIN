import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import {
  BarChart2,
  Settings,
  HelpCircle,
  ChevronRight,
  ShoppingBag,
  Luggage,
  Layers,
  MapPin,
  LogOut,
  LogIn,
  Edit2,
  Camera,
} from 'lucide-react-native';
import { useAuthStore } from '../../../src/store/authStore';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { computeWardrobeAnalytics } from '../../../src/lib/analytics';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile, preferences, signOut, updateProfile } = useAuthStore();
  const { items, outfits, wearLogs, wishlist, plans, syncError, loadWardrobe } = useWardrobeStore();

  const analytics = useMemo(
    () => computeWardrobeAnalytics(items, wearLogs, outfits.length),
    [items, wearLogs, outfits.length]
  );

  // Edit Profile modal state
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftAvatar, setDraftAvatar] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);


  const displayName = profile?.full_name || 'Guest Student';
  const locationLabel = preferences?.location_name || 'Salem, Tamil Nadu';
  const activeCount = analytics.totalItems;
  const avgCpw = Math.round(analytics.averageCostPerWear || 0);

  const coreTools = [
    {
      title: 'Capsule Builder',
      sub: 'Build a modular 10-piece wardrobe',
      badge: '10-Piece',
      icon: <Layers size={20} color="#173B2A" />,
      bg: '#E3EFE5',
      onPress: () => router.push('/(tabs)/profile/capsule'),
    },
    {
      title: 'Smart Shopping & Cool-Off',
      sub: `${wishlist.length} item${wishlist.length === 1 ? '' : 's'} in 30-day reflection`,
      badge: '30-Day',
      icon: <ShoppingBag size={20} color="#173B2A" />,
      bg: '#EAF2EE',
      onPress: () => router.push('/(tabs)/profile/shopping'),
    },
    {
      title: 'Travel Capsule Hub',
      sub: `${plans.length} planned outfits • packing list`,
      badge: 'Packing',
      icon: <Luggage size={20} color="#173B2A" />,
      bg: '#E8F0F6',
      onPress: () => router.push('/(tabs)/profile/travel'),
    },
  ];

  const utilityRows = [
    {
      title: 'Wardrobe Insights & Style DNA',
      sub: `${analytics.rotationPercentage}% rotation • ₹${avgCpw} avg CPW`,
      icon: <BarChart2 size={18} color="#173B2A" />,
      onPress: () => router.push('/(tabs)/profile/insights'),
    },
    {
      title: 'Settings & Preferences',
      sub: `Account, units, ${locationLabel.split(',')[0]} weather`,
      icon: <Settings size={18} color="#173B2A" />,
      onPress: () => router.push('/(tabs)/profile/settings'),
    },
    {
      title: 'Style Assistant & Support',
      sub: 'Interactive chat & outfit advice',
      icon: <HelpCircle size={18} color="#173B2A" />,
      onPress: () => router.push('/(tabs)/profile/stylist'),
    },
  ];

  const handleAccountAction = () => {
    if (user) {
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
    } else {
      router.push('/(auth)/login');
    }
  };

  const handleEditProfile = () => {
    setDraftName(profile?.full_name || '');
    setDraftAvatar(profile?.avatar_url || null);
    setEditModalVisible(true);
  };

  const handlePickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (result.canceled || !result.assets[0]?.uri) return;
      const manipulated = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 240, height: 240 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );
      if (manipulated.base64) {
        setDraftAvatar(`data:image/jpeg;base64,${manipulated.base64}`);
      }
    } catch (e) {
      Alert.alert('Photo Error', 'Could not select profile photo.');
    }
  };

  const handleSaveProfile = async () => {
    if (!draftName.trim()) {
      Alert.alert('Name Required', 'Please enter your display name.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: draftName.trim(),
        ...(draftAvatar !== null ? { avatar_url: draftAvatar } : {}),
      });
      setEditModalVisible(false);
    } catch (e: any) {
      Alert.alert('Update Failed', e?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 24) + 12 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* User Header */}
        <View style={styles.userSection}>
          <TouchableOpacity onPress={user ? handleEditProfile : undefined} activeOpacity={user ? 0.8 : 1}>
            <View style={styles.avatarWrapper}>
              {profile?.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitial}>
                    {displayName.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              {user && (
                <View style={styles.editAvatarBadge}>
                  <Edit2 size={10} color="#FFFFFF" />
                </View>
              )}
            </View>
          </TouchableOpacity>

          <View style={styles.userInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.userName} numberOfLines={1}>
                {displayName}
              </Text>
              {user && (
                <TouchableOpacity onPress={handleEditProfile} activeOpacity={0.75}>
                  <Edit2 size={14} color="#5B6B60" />
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.badgeRow}>
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>
                  {user ? 'Member' : 'Guest Student'}
                </Text>
              </View>
              <View style={styles.locationRow}>
                <MapPin size={11} color="#5B6B60" />
                <Text style={styles.locationText} numberOfLines={1}>
                  {locationLabel}
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={styles.gearBtn}
            onPress={() => router.push('/(tabs)/profile/settings')}
            activeOpacity={0.75}
          >
            <Settings size={18} color="#173B2A" />
          </TouchableOpacity>
        </View>

        {/* SyncError retry banner */}
        {syncError ? (
          <TouchableOpacity
            onPress={() => loadWardrobe()}
            style={styles.syncErrorBanner}
            activeOpacity={0.85}
          >
            <Text style={styles.syncErrorText}>⚠️ Sync failed — tap to retry</Text>
          </TouchableOpacity>
        ) : null}

        {/* Compact 3-Stat Summary Bar */}
        <View style={styles.statsBar}>
          <View style={styles.statCol}>
            <Text style={styles.statVal}>{activeCount}</Text>
            <Text style={styles.statLbl}>Pieces</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Text style={styles.statVal}>{outfits.length}</Text>
            <Text style={styles.statLbl}>Saved Looks</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Text style={styles.statVal}>{analytics.rotationPercentage}%</Text>
            <Text style={styles.statLbl}>Rotated</Text>
          </View>
        </View>

        {/* Featured Wardrobe Tools */}
        <Text style={styles.sectionHeading}>Featured Tools</Text>
        <View style={styles.coreToolsStack}>
          {coreTools.map((tool) => (
            <TouchableOpacity
              key={tool.title}
              style={styles.coreToolCard}
              onPress={tool.onPress}
              activeOpacity={0.82}
            >
              <View style={[styles.coreToolIcon, { backgroundColor: tool.bg }]}>
                {tool.icon}
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.coreToolTitleRow}>
                  <Text style={styles.coreToolTitle} numberOfLines={1}>
                    {tool.title}
                  </Text>
                  <View style={styles.coreToolBadge}>
                    <Text style={styles.coreToolBadgeText}>{tool.badge}</Text>
                  </View>
                </View>
                <Text style={styles.coreToolSub} numberOfLines={1}>
                  {tool.sub}
                </Text>
              </View>
              <ChevronRight size={18} color="#64748B" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Account & Analytics Menu */}
        <Text style={styles.sectionHeading}>Insights & Settings</Text>
        <View style={styles.menuCard}>
          {utilityRows.map((row, idx) => (
            <TouchableOpacity
              key={row.title}
              onPress={row.onPress}
              style={[
                styles.menuRow,
                idx === utilityRows.length - 1 && { borderBottomWidth: 0 },
              ]}
              activeOpacity={0.7}
            >
              <View style={styles.iconCircle}>{row.icon}</View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.menuTitle} numberOfLines={1}>
                  {row.title}
                </Text>
                <Text style={styles.menuSub} numberOfLines={1}>
                  {row.sub}
                </Text>
              </View>
              <ChevronRight size={18} color="#94A3B8" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Sign In / Sign Out Action */}
        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={handleAccountAction}
          activeOpacity={0.8}
        >
          {user ? (
            <LogOut size={16} color="#64748B" />
          ) : (
            <LogIn size={16} color="#173B2A" />
          )}
          <Text style={[styles.signOutBtnText, !user && { color: '#173B2A' }]}>
            {user ? `Sign out (${displayName})` : 'Sign In or Create Account'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TouchableOpacity
              onPress={handlePickAvatar}
              activeOpacity={0.8}
              style={{ alignSelf: 'center', alignItems: 'center', marginBottom: 16 }}
            >
              <View style={styles.avatarWrapper}>
                {draftAvatar ? (
                  <Image source={{ uri: draftAvatar }} style={styles.avatarImg} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarInitial}>
                      {(draftName || displayName).charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.editAvatarBadge}>
                  <Camera size={11} color="#FFFFFF" />
                </View>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#173B2A', marginTop: 6 }}>
                Change Profile Photo
              </Text>
            </TouchableOpacity>

            <Text style={styles.modalLabel}>Display Name</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              style={styles.modalInput}
              placeholder="Your full name"
              placeholderTextColor="#94A3B8"
              returnKeyType="done"
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, savingProfile && { opacity: 0.6 }]}
                onPress={handleSaveProfile}
                disabled={savingProfile}
              >
                <Text style={styles.modalSaveText}>{savingProfile ? 'Saving…' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F5F0',
  },

  content: {
    paddingHorizontal: 18,
    paddingBottom: 100,
  },
  gearBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E8E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#173B2A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#173B2A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  userInfo: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
  },
  userName: {
    fontSize: 21,
    fontWeight: '700',
    color: '#12261B',
    letterSpacing: -0.4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
    flexWrap: 'wrap',
  },
  roleBadge: {
    backgroundColor: '#E3EFE5',
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 10,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#173B2A',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 1,
  },
  locationText: {
    fontSize: 12,
    color: '#5B6B60',
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    paddingVertical: 12,
    marginBottom: 18,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 17,
    fontWeight: '700',
    color: '#173B2A',
  },
  statLbl: {
    fontSize: 11,
    color: '#5B6B60',
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E3E8E1',
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5B6B60',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 2,
  },
  coreToolsStack: {
    gap: 10,
    marginBottom: 18,
  },
  coreToolCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 14,
    gap: 12,
  },
  coreToolIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coreToolTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  coreToolTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#12261B',
    flexShrink: 1,
  },
  coreToolBadge: {
    backgroundColor: '#E3EFE5',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  coreToolBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#173B2A',
  },
  coreToolSub: {
    fontSize: 12,
    color: '#5B6B60',
    marginTop: 2,
  },
  menuCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    overflow: 'hidden',
    marginBottom: 16,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F5F0',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F5F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#12261B',
  },
  menuSub: {
    fontSize: 11,
    color: '#5B6B60',
    marginTop: 1,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E8E1',
    borderRadius: 16,
    paddingVertical: 13,
  },
  signOutBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  syncErrorBanner: {
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
    alignItems: 'center',
  },
  syncErrorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#B91C1C',
  },
  editAvatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#173B2A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#12261B',
    marginBottom: 16,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#5B6B60',
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#F3F5F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#12261B',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#D6E0D7',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#F3F5F0',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#5B6B60',
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#173B2A',
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
