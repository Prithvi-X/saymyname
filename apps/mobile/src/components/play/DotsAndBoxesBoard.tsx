import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, signalColors, spacing } from '@/theme/tokens';

export interface DotsAndBoxesBoardProps {
  boxRows: number;
  boxCols: number;
  edges: Record<string, string>;
  boxes: Record<string, string>;
  scores: Record<string, number>;
  myAccountId?: string;
  disabled: boolean;
  onSelectEdge: (edge: { orientation: 'H' | 'V'; row: number; col: number }) => void;
}

const SEG = 58;
const DOT = 12;
const HIT = 18;

export function DotsAndBoxesBoard({
  boxRows,
  boxCols,
  edges,
  boxes,
  scores,
  myAccountId,
  disabled,
  onSelectEdge,
}: DotsAndBoxesBoardProps) {
  const myScore = (myAccountId && scores[myAccountId]) || 0;
  const oppScore = Object.entries(scores).reduce(
    (sum, [id, val]) => (id !== myAccountId ? sum + val : sum),
    0,
  );

  const edgeColor = (owner?: string) => {
    if (!owner) return colors.borderSubtle;
    return owner === myAccountId ? signalColors.accentBlueText : signalColors.signalRose;
  };

  const boxFill = (owner?: string) => {
    if (!owner) return 'transparent';
    return owner === myAccountId ? 'rgba(59, 130, 246, 0.25)' : 'rgba(244, 63, 94, 0.25)';
  };

  return (
    <View style={styles.container}>
      <View style={styles.scoreBar}>
        <Text style={styles.scoreMine}>You: {myScore}</Text>
        <Text style={styles.scoreOpp}>Opponent: {oppScore}</Text>
      </View>

      <View style={styles.grid}>
        {Array.from({ length: boxRows + 1 }, (_, r) => (
          <View key={`r-${r}`}>
            {/* Dot + horizontal edge row */}
            <View style={styles.row}>
              {Array.from({ length: boxCols + 1 }, (__, c) => {
                const hKey = `H:${r}:${c}`;
                const hOwner = edges[hKey];
                return (
                  <React.Fragment key={`d-${r}-${c}`}>
                    <View style={styles.dot} />
                    {c < boxCols ? (
                      <Pressable
                        disabled={disabled || Boolean(hOwner)}
                        onPress={() => onSelectEdge({ orientation: 'H', row: r, col: c })}
                        style={styles.hHit}
                      >
                        <View
                          style={[
                            styles.hEdge,
                            {
                              backgroundColor: edgeColor(hOwner),
                              opacity: hOwner ? 1 : 0.45,
                            },
                          ]}
                        />
                      </Pressable>
                    ) : null}
                  </React.Fragment>
                );
              })}
            </View>

            {/* Vertical edges + boxes row */}
            {r < boxRows ? (
              <View style={styles.row}>
                {Array.from({ length: boxCols + 1 }, (__, c) => {
                  const vKey = `V:${r}:${c}`;
                  const vOwner = edges[vKey];
                  const bOwner = boxes[`B:${r}:${c}`];
                  return (
                    <React.Fragment key={`v-${r}-${c}`}>
                      <Pressable
                        disabled={disabled || Boolean(vOwner)}
                        onPress={() => onSelectEdge({ orientation: 'V', row: r, col: c })}
                        style={styles.vHit}
                      >
                        <View
                          style={[
                            styles.vEdge,
                            {
                              backgroundColor: edgeColor(vOwner),
                              opacity: vOwner ? 1 : 0.45,
                            },
                          ]}
                        />
                      </Pressable>
                      {c < boxCols ? (
                        <View style={[styles.box, { backgroundColor: boxFill(bOwner) }]}>
                          {bOwner ? (
                            <Text
                              style={[
                                styles.boxMark,
                                {
                                  color:
                                    bOwner === myAccountId
                                      ? signalColors.accentBlueText
                                      : signalColors.signalRose,
                                },
                              ]}
                            >
                              {bOwner === myAccountId ? 'Y' : 'O'}
                            </Text>
                          ) : null}
                        </View>
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.lg },
  scoreBar: { flexDirection: 'row', gap: spacing.xl },
  scoreMine: { fontFamily: fonts.bold, fontSize: 15, color: signalColors.accentBlueText },
  scoreOpp: { fontFamily: fonts.bold, fontSize: 15, color: signalColors.signalRose },
  grid: {
    backgroundColor: colors.surface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: colors.textPrimary,
  },
  hHit: {
    width: SEG,
    height: HIT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hEdge: {
    width: SEG - 4,
    height: 6,
    borderRadius: 3,
  },
  vHit: {
    width: DOT,
    height: SEG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vEdge: {
    width: 6,
    height: SEG - 4,
    borderRadius: 3,
  },
  box: {
    width: SEG,
    height: SEG,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  boxMark: {
    fontFamily: fonts.bold,
    fontSize: 18,
  },
});
