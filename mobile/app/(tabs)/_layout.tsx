import React from 'react';
import { Tabs } from 'expo-router';
import { Home, Shirt, Sparkles, Calendar, User } from 'lucide-react-native';
import { colors, typography } from '../../src/theme/colors';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.forestGreen,
        tabBarInactiveTintColor: colors.mutedGrey,
        tabBarStyle: {
          backgroundColor: '#FAF9F5',
          borderTopColor: '#DDE5DC',
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginBottom: 2,
        },
        headerStyle: {
          backgroundColor: colors.warmIvory,
        },
        headerShadowVisible: false,
        headerTintColor: colors.charcoal,
        headerTitleStyle: {
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ({ color }) => <Home color={color} size={22} />,
        }}
      />
      <Tabs.Screen
        name="wardrobe"
        options={{
          title: 'Wardrobe',
          headerShown: false,
          tabBarIcon: ({ color }) => <Shirt color={color} size={22} />,
        }}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate('wardrobe', { screen: 'index' });
          },
        })}
      />
      <Tabs.Screen
        name="outfits"
        options={{
          title: 'Outfits',
          headerShown: false,
          tabBarIcon: ({ color }) => <Sparkles color={color} size={22} />,
        }}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate('outfits', { screen: 'index' });
          },
        })}
      />
      <Tabs.Screen
        name="planner"
        options={{
          title: 'Planner',
          headerShown: false,
          tabBarIcon: ({ color }) => <Calendar color={color} size={22} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerShown: false,
          tabBarIcon: ({ color }) => <User color={color} size={22} />,
        }}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate('profile', { screen: 'index' });
          },
        })}
      />
    </Tabs>
  );
}
