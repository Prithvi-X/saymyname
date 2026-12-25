import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Compass, Gamepad2, Heart, MessageCircle, User } from 'lucide-react-native';
import { useBadges } from '@/lib/badges-context';
import { GlobalCallOverlay } from '@/components/GlobalCallOverlay';
import { colors, fonts, signalColors } from '@/theme/tokens';

function TabIcon({
  Icon,
  color,
  focused,
  badgeCount = 0,
}: {
  Icon: typeof Compass;
  color: string;
  focused: boolean;
  badgeCount?: number;
}) {
  const showBadge = badgeCount > 0;
  const label = badgeCount > 99 ? '99+' : String(badgeCount);

  return (
    <View style={styles.iconWrap}>
      <View style={styles.glyphWrap}>
        <Icon color={color} size={22} strokeWidth={focused ? 2.2 : 1.7} />
        {showBadge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{label}</Text>
          </View>
        ) : null}
      </View>
      {focused ? <View style={styles.dot} /> : <View style={styles.dotSpacer} />}
    </View>
  );
}

export default function TabsLayout() {
  const { likesCount, unreadChatsCount } = useBadges();

  return (
    <>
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
            <TabIcon
              Icon={Heart}
              color={String(color)}
              focused={focused}
              badgeCount={likesCount}
            />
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
            <TabIcon
              Icon={MessageCircle}
              color={String(color)}
              focused={focused}
              badgeCount={unreadChatsCount}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="play"
        options={{
          title: 'Play',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon Icon={Gamepad2} color={String(color)} focused={focused} />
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
    <GlobalCallOverlay />
    </>
  );
}

const styles = StyleSheet.create({
  iconWrap: { alignItems: 'center', justifyContent: 'center', gap: 4 },
  glyphWrap: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -6,
    right: -12,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 4,
    backgroundColor: signalColors.signalRose,
    borderWidth: 1.5,
    borderColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 12,
    color: colors.white,
    fontVariant: ['tabular-nums'],
  },
  dot: { width: 5, height: 5, borderRadius: 1, backgroundColor: signalColors.signalBlue },
  dotSpacer: { width: 5, height: 5 },
});
