import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, signalColors, spacing, typography } from '@/theme/tokens';

export type ToastTone = 'default' | 'success' | 'match' | 'error' | 'info';

export interface ToastOptions {
  title?: string;
  message: string;
  tone?: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

interface ToastContextValue {
  showToast: (options: ToastOptions | string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState<ToastOptions | null>(null);
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 160, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: -60, duration: 180, useNativeDriver: true }),
    ]).start(() => setActive(null));
  }, [opacity, translateY]);

  const showToast = useCallback(
    (input: ToastOptions | string) => {
      const opts: ToastOptions = typeof input === 'string' ? { message: input } : input;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      setActive(opts);
      translateY.setValue(-40);
      opacity.setValue(0);

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          friction: 7,
          tension: 75,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }),
      ]).start();

      timerRef.current = setTimeout(hide, opts.durationMs ?? 2000);
    },
    [hide, opacity, translateY],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const accentColor =
    active?.tone === 'error'
      ? colors.danger
      : active?.tone === 'match'
        ? colors.accentRose
        : active?.tone === 'success'
          ? colors.success
          : active?.tone === 'info'
            ? signalColors.signalBlue
            : colors.textSecondary;

  const actionColor =
    active?.tone === 'info' ? signalColors.accentBlueText : colors.accentRose;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {active ? (
        <View
          pointerEvents="box-none"
          style={[styles.host, { top: Math.max(insets.top + 8, 16) }]}
        >
          <Animated.View
            style={[
              styles.pill,
              {
                opacity,
                transform: [{ translateY }],
              },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: accentColor }]} />
            <View style={styles.textCol}>
              {active.title ? (
                <Text style={styles.title} numberOfLines={1}>
                  {active.title}
                </Text>
              ) : null}
              <Text style={styles.message} numberOfLines={2}>
                {active.message}
              </Text>
            </View>
            {active.actionLabel && active.onAction ? (
              <Pressable
                onPress={() => {
                  const fn = active.onAction;
                  hide();
                  fn?.();
                }}
                style={styles.actionBtn}
              >
                <Text style={[styles.actionText, { color: actionColor }]}>{active.actionLabel}</Text>
              </Pressable>
            ) : null}
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside <ToastProvider>.');
  }
  return ctx;
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
    zIndex: 9999,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    maxWidth: '94%',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 1.5,
  },
  textCol: {
    flex: 1,
    gap: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.sizeSm,
    fontFamily: fonts.bold,
  },
  message: {
    color: colors.textSecondary,
    fontSize: typography.sizeXs + 1,
    fontFamily: fonts.regular,
    flexShrink: 1,
  },
  actionBtn: {
    paddingLeft: spacing.xs,
    paddingVertical: 2,
  },
  actionText: {
    color: colors.accentRose,
    fontSize: typography.sizeSm,
    fontFamily: fonts.bold,
  },
});
