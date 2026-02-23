import React, { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import type { GridCell } from "../core/levels";

type Props = {
  grid: GridCell[][];
  revealedWordIds: Set<string>; // Doğru bulunan kelimeler
  revealedCells: Set<string>; // İpucu ile açılan hücreler
  onCellPress?: (cellKey: string) => void;
  selectionMode?: boolean;
  maxWidth: number; // Eklendi: Kapsayıcı kartın genişliği
  maxHeight: number; // Eklendi: Kapsayıcı kartın yüksekliği
};

export default function CrosswordGrid({
  grid,
  revealedWordIds,
  revealedCells,
  onCellPress,
  selectionMode = false,
  maxWidth,
  maxHeight,
}: Props) {
  const animMapRef = useRef<Map<string, Animated.Value>>(new Map());
  const animatedSet = useRef<Set<string>>(new Set());

  // ✅ 1. AKILLI DİNAMİK BOYUTLANDIRMA
  // Hem genişliği hem yüksekliği baz alarak en uygun TILE_SIZE'ı seçer
  const TILE_SIZE = useMemo(() => {
    if (!grid || grid.length === 0) return 30;

    const rowCount = grid.length;
    const colCount = Math.max(...grid.map((row) => row.length), 1);

    // Boşluk oranını (gap) hesaba kat
    const gapRatio = 0.12;

    // Genişliğe göre maksimum olabilecek hücre boyutu
    const sizeByWidth = Math.floor(
      maxWidth / (colCount + (colCount - 1) * gapRatio),
    );

    // Yüksekliğe göre maksimum olabilecek hücre boyutu
    const sizeByHeight = Math.floor(
      maxHeight / (rowCount + (rowCount - 1) * gapRatio),
    );

    // Her iki kısıta da uyan en büyük, ama 50'den büyük olmayan boyutu seç
    return Math.max(Math.min(sizeByWidth, sizeByHeight, 50), 16);
  }, [grid, maxWidth, maxHeight]);

  // ✅ 2. Hücre Durumu Kontrolü
  const checkIsRevealed = (cell: GridCell, r: number, c: number) => {
    if (cell.type !== "cell") return false;
    const key = `${r}-${c}`;

    if (revealedCells.has(key)) return true;

    const allWordIds = [cell.id, ...(cell.sharedIds || [])];
    return allWordIds.some((id) => {
      if (!id) return false;
      const normalizedId = String(id).toUpperCase().trim();
      return revealedWordIds.has(normalizedId);
    });
  };

  // ✅ 3. Animasyon Yönetimi
  useEffect(() => {
    grid.forEach((row, r) => {
      row.forEach((_, c) => {
        const key = `${r}-${c}`;
        if (!animMapRef.current.has(key)) {
          animMapRef.current.set(key, new Animated.Value(1));
        }
      });
    });
  }, [grid]);

  const pop = (key: string) => {
    if (animatedSet.current.has(key)) return;
    const v = animMapRef.current.get(key);
    if (!v) return;

    animatedSet.current.add(key);
    Animated.sequence([
      Animated.timing(v, {
        toValue: 1.2,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.spring(v, { toValue: 1.0, friction: 5, useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => {
    grid.forEach((row, r) => {
      row.forEach((cell, c) => {
        if (cell.type === "cell" && checkIsRevealed(cell, r, c)) {
          pop(`${r}-${c}`);
        }
      });
    });
  }, [revealedWordIds, revealedCells]);

  return (
    <View style={[styles.wrap, { width: maxWidth, height: maxHeight }]}>
      <View style={{ gap: TILE_SIZE * 0.12 }}>
        {grid.map((row, r) => (
          <View
            key={`row-${r}`}
            style={[styles.row, { gap: TILE_SIZE * 0.12 }]}
          >
            {row.map((cell, c) => {
              const key = `${r}-${c}`;
              if (cell.type === "block") {
                return (
                  <View
                    key={`block-${key}`}
                    style={{ width: TILE_SIZE, height: TILE_SIZE }}
                  />
                );
              }

              const scale =
                animMapRef.current.get(key) || new Animated.Value(1);
              const isRevealed = checkIsRevealed(cell, r, c);

              return (
                <Animated.View
                  key={`cell-${key}`}
                  style={[
                    styles.cell,
                    {
                      width: TILE_SIZE,
                      height: TILE_SIZE,
                      borderRadius: TILE_SIZE * 0.18,
                    },
                    isRevealed ? styles.cellRevealed : styles.cellHidden,
                    selectionMode && !isRevealed && styles.cellSelectionMode,
                    { transform: [{ scale }] },
                  ]}
                >
                  <TouchableOpacity
                    activeOpacity={selectionMode ? 0.4 : 1}
                    disabled={!selectionMode || isRevealed}
                    onPress={() => onCellPress && onCellPress(key)}
                    style={styles.touchable}
                  >
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.cellText,
                        {
                          fontSize: TILE_SIZE * 0.6,
                          opacity: isRevealed ? 1 : 0,
                          lineHeight:
                            Platform.OS === "ios" ? TILE_SIZE : undefined,
                        },
                      ]}
                    >
                      {cell.solution}
                    </Text>

                    {selectionMode && !isRevealed && (
                      <View style={styles.targetIndicator} />
                    )}
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    justifyContent: "center",
    alignItems: "center",
  },
  row: { flexDirection: "row" },
  touchable: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  cell: {
    backgroundColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 2,
        shadowOffset: { width: 0, height: 1 },
      },
      android: { elevation: 2 },
    }),
  },
  cellHidden: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderColor: "rgba(255,255,255,0.25)",
    borderWidth: 1,
  },
  cellRevealed: {
    backgroundColor: "#FFFFFF",
    borderColor: "#6366F1",
    borderWidth: 2,
  },
  cellSelectionMode: {
    borderColor: "#FBBF24",
    borderWidth: 2,
    backgroundColor: "rgba(251, 191, 36, 0.1)",
  },
  targetIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#FBBF24",
  },
  cellText: { fontWeight: "900", color: "#1E293B", textAlign: "center" },
});
