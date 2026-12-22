import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Compass, Heart, MessageCircle, User } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { colors, signalColors } from '@/theme/tokens';

function TabIcon({
  Icon,
  color,
  focused,
}: {
  Icon: typeof Compass;
  color: string;
  focused: boolean;
}) {
  return (
    <View style={styles.iconWrap}>
      <Icon color={color} size={22} strokeWidth={focused ? 2.2 : 1.7} />
      {focused ? <View style={styles.dot} /> : <View style={styles.dotSpacer} />}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.textPrimary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.canvas,
          borderTopColor: colors.borderSubtle,
          borderTopWidth: 1,
          height: 58,
          paddingTop: 8,
          paddingBottom: 6,
        },
      }}
      screenListeners={{
        tabPress: () => {
          void Haptics.selectionAsync();
        },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Discover',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon Icon={Compass} color={String(color)} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="likes"
        options={{
          title: 'Likes',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon Icon={Heart} color={String(color)} focused={focused} />
          ),
        }}
      />
      {/* Merged into Chats horizontal New Matches rail — kept hidden so deep links never 404 */}
      <Tabs.Screen
        name="matches"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: 'Chats',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon Icon={MessageCircle} color={String(color)} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon Icon={User} color={String(color)} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: { alignItems: 'center', justifyContent: 'center', gap: 4 },
  dot: { width: 5, height: 5, borderRadius: 1, backgroundColor: signalColors.signalBlue },
  dotSpacer: { width: 5, height: 5 },
});
