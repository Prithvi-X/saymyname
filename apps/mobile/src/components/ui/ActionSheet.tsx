import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius, spacing, typography } from '@/theme/tokens';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface ActionSheetItem {
  label: string;
  onPress: () => void;
  destructive?: boolean;
  icon?: React.ReactNode;
}

export interface ActionSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  actions: ActionSheetItem[];
}

/**
 * Calm dark drag-down-to-dismiss sheet replacing ugly native Alert.alert menus.
 */
export function ActionSheet({ visible, onClose, title, subtitle, actions }: ActionSheetProps) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) translateY.setValue(0);
  }, [visible, translateY]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => {
          if (g.dy > 0) translateY.setValue(g.dy);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dy > 90 || g.vy > 0.8) {
            void Haptics.selectionAsync();
            Animated.timing(translateY, {
              toValue: SCREEN_HEIGHT,
              duration: 160,
              useNativeDriver: true,
            }).start(() => onCloseRef.current());
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              friction: 7,
              tension: 70,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [translateY],
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Dismiss" />
        <Animated.View
          {...pan.panHandlers}
          style={[
            styles.sheet,
            {
              paddingBottom: Math.max(insets.bottom + spacing.sm, spacing.lg),
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.grabber} />
          {title || subtitle ? (
            <View style={styles.header}>
              {title ? <Text style={styles.title}>{title}</Text> : null}
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
          ) : null}

          <View style={styles.list}>
            {actions.map((action, idx) => (
              <Pressable
                key={action.label}
                style={({ pressed }) => [
                  styles.item,
                  idx > 0 && styles.itemDivider,
                  pressed && styles.itemPressed,
                ]}
                onPress={() => {
                  void Haptics.selectionAsync();
                  onClose();
                  setTimeout(() => action.onPress(), 60);
                }}
              >
                {action.icon ? <View style={styles.iconWrap}>{action.icon}</View> : null}
                <Text style={[styles.itemLabel, action.destructive && styles.itemDestructive]}>
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={({ pressed }) => [styles.cancel, pressed && styles.itemPressed]}
            onPress={onClose}
          >
            <Text style={styles.cancelLabel}>Cancel</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.backdrop,
    paddingHorizontal: spacing.md,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: spacing.sm,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  header: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: 2,
    alignItems: 'center',
  },
  title: {
    fontSize: typography.sizeBase,
    fontFamily: fonts.semiBold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.sizeXs,
    fontFamily: fonts.regular,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 17,
  },
  list: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  item: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  itemDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  itemPressed: {
    opacity: 0.72,
  },
  iconWrap: {
    opacity: 0.9,
  },
  itemLabel: {
    fontSize: typography.sizeBase,
    fontFamily: fonts.medium,
    color: colors.textPrimary,
  },
  itemDestructive: {
    color: colors.danger,
  },
  cancel: {
    minHeight: 50,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelLabel: {
    fontSize: typography.sizeBase,
    fontFamily: fonts.semiBold,
    color: colors.textSecondary,
  },
});
