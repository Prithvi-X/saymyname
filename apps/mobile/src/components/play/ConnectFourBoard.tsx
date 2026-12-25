import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, signalColors, spacing } from '@/theme/tokens';

export interface ConnectFourBoardProps {
  board: (1 | 2 | null)[][]; // row 0 = bottom, row 5 = top
  myDisc: 1 | 2;
  disabled: boolean;
  onDropColumn: (column: number) => void;
}

const COLS = 7;

export function ConnectFourBoard({
  board,
  myDisc,
  disabled,
  onDropColumn,
}: ConnectFourBoardProps) {
  const rows = board.length > 0 ? board.length : 6;
  const cols = board[0]?.length > 0 ? board[0].length : COLS;

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>
        You are{' '}
        <Text style={myDisc === 1 ? styles.p1Text : styles.p2Text}>
          {myDisc === 1 ? 'Blue' : 'Rose'}
        </Text>
      </Text>

      <View style={styles.board}>
        {Array.from({ length: cols }, (_, c) => {
          const isFull = board[rows - 1]?.[c] !== null && board[rows - 1]?.[c] !== undefined;
          return (
            <Pressable
              key={c}
              disabled={disabled || isFull}
              onPress={() => onDropColumn(c)}
              accessibilityRole="button"
              accessibilityLabel={`Drop disc in column ${c + 1}`}
              style={({ pressed }) => [
                styles.column,
                pressed && !disabled && !isFull ? styles.columnPressed : null,
              ]}
            >
              {/* Render top row (rows - 1) down to bottom row (0) */}
              {Array.from({ length: rows }, (__, idx) => {
                const r = rows - 1 - idx;
                const cell = board[r]?.[c] ?? null;
                return (
                  <View
                    key={r}
                    style={[
                      styles.slot,
                      cell === 1 ? styles.disc1 : cell === 2 ? styles.disc2 : styles.emptySlot,
                    ]}
                  />
                );
              })}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.md },
  hint: { fontFamily: fonts.medium, fontSize: 13, color: colors.textSecondary },
  p1Text: { color: signalColors.accentBlueText, fontFamily: fonts.bold },
  p2Text: { color: signalColors.signalRose, fontFamily: fonts.bold },
  board: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.xs + 2,
    gap: 4,
  },
  column: {
    gap: 6,
    paddingHorizontal: 3,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  columnPressed: {
    backgroundColor: 'rgba(99, 179, 237, 0.12)',
  },
  slot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
  },
  emptySlot: {
    backgroundColor: colors.canvas,
    borderColor: colors.borderSubtle,
  },
  disc1: {
    backgroundColor: signalColors.signalBlue,
    borderColor: signalColors.accentBlueText,
  },
  disc2: {
    backgroundColor: signalColors.signalRose,
    borderColor: signalColors.signalRose,
  },
});
