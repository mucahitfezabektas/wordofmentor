// src/components/DictionaryModal.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  PanResponderInstance,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  Vibration,
  View,
  ViewStyle,
} from "react-native";
import { getTranslation } from "../core/dictionary";

const MATCH_COLORS = [
  "#3b82f6",
  "#a855f7",
  "#ec4899",
  "#f97316",
  "#eab308",
  "#06b6d4",
  "#84cc16",
  "#f43f5e",
];

interface DictionaryModalProps {
  visible: boolean;
  onClose: (earnedDiamonds: number) => void;
  foundWords: string[];
}

export default function DictionaryModal({
  visible,
  onClose,
  foundWords,
}: DictionaryModalProps) {
  const { width: windowWidth } = useWindowDimensions();

  const [matches, setMatches] = useState<Record<string, number>>({});
  const [shuffledMeanings, setShuffledMeanings] = useState<string[]>([]);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedMeaning, setSelectedMeaning] = useState<string | null>(null);
  const [evaluationStatus, setEvaluationStatus] = useState<
    "correct" | "incorrect" | null
  >(null);
  const [isAutoMatching, setIsAutoMatching] = useState(false);
  const [gameCompleted, setGameCompleted] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const stateRef = useRef({
    matches,
    selectedWord,
    selectedMeaning,
    isAutoMatching,
    evaluationStatus,
    gameCompleted,
  });

  useEffect(() => {
    stateRef.current = {
      matches,
      selectedWord,
      selectedMeaning,
      isAutoMatching,
      evaluationStatus,
      gameCompleted,
    };
  }, [
    matches,
    selectedWord,
    selectedMeaning,
    isAutoMatching,
    evaluationStatus,
    gameCompleted,
  ]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const successScaleAnim = useRef(new Animated.Value(0.5)).current;
  const hintOpacity = useRef(new Animated.Value(0)).current;
  const wordAnims = useRef<Record<string, Animated.Value>>({}).current;
  const meaningAnims = useRef<Record<string, Animated.Value>>({}).current;
  const dragScaleAnims = useRef<Record<string, Animated.Value>>({}).current;

  // ✅ Hata Çözümü: NodeJS.Timeout yerine any veya ReturnType kullanımı
  const idleTimer = useRef<any>(null);

  const hideHint = () => {
    Animated.timing(hintOpacity, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setShowHint(false);
    });
  };

  const triggerHint = () => {
    setShowHint(true);
    Animated.timing(hintOpacity, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();

    const firstUnmatched = foundWords.find((w) => !stateRef.current.matches[w]);
    if (firstUnmatched && wordAnims[firstUnmatched]) {
      Animated.sequence([
        Animated.timing(wordAnims[firstUnmatched], {
          toValue: -15,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(wordAnims[firstUnmatched], {
          toValue: 0,
          friction: 3,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  const resetIdleTimer = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (showHint) hideHint();

    idleTimer.current = setTimeout(() => {
      if (!stateRef.current.gameCompleted && !stateRef.current.isAutoMatching) {
        triggerHint();
      }
    }, 5000);
  };

  useEffect(() => {
    if (visible) {
      const meanings = foundWords.map((w) => getTranslation(w).tr);
      setShuffledMeanings([...meanings].sort(() => Math.random() - 0.5));
      setMatches({});
      setSelectedWord(null);
      setSelectedMeaning(null);
      setEvaluationStatus(null);
      setIsAutoMatching(false);
      setGameCompleted(false);

      foundWords.forEach((w) => {
        if (!wordAnims[w]) wordAnims[w] = new Animated.Value(0);
        else wordAnims[w].setValue(0);
        if (!dragScaleAnims[w]) dragScaleAnims[w] = new Animated.Value(1);
        else dragScaleAnims[w].setValue(1);
      });

      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }).start();
      resetIdleTimer();
    }
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [visible, foundWords]);

  const triggerShakeAnimation = (word: string, meaning: string) => {
    const createShake = (animValue: Animated.Value) =>
      Animated.sequence([
        Animated.timing(animValue, {
          toValue: 12,
          duration: 40,
          useNativeDriver: true,
        }),
        Animated.timing(animValue, {
          toValue: -12,
          duration: 40,
          useNativeDriver: true,
        }),
        Animated.timing(animValue, {
          toValue: 12,
          duration: 40,
          useNativeDriver: true,
        }),
        Animated.timing(animValue, {
          toValue: 0,
          duration: 40,
          useNativeDriver: true,
        }),
      ]);
    Animated.parallel([
      createShake(wordAnims[word]),
      createShake(meaningAnims[meaning]),
    ]).start();
  };

  useEffect(() => {
    if (selectedWord && selectedMeaning) {
      const correctMeaning = getTranslation(selectedWord).tr;
      if (selectedMeaning === correctMeaning) {
        setEvaluationStatus("correct");
        Vibration.vibrate(50);
        setMatches((prev) => ({
          ...prev,
          [selectedWord]: Object.keys(prev).length + 1,
        }));
      } else {
        setEvaluationStatus("incorrect");
        Vibration.vibrate([0, 40, 80, 40]);
        triggerShakeAnimation(selectedWord, selectedMeaning);
      }
      setTimeout(() => {
        setSelectedWord(null);
        setSelectedMeaning(null);
        setEvaluationStatus(null);
        resetIdleTimer();
      }, 500);
    }
  }, [selectedWord, selectedMeaning]);

  const showAllMatches = () => {
    if (isAutoMatching) return;
    setIsAutoMatching(true);
    const allMatches: Record<string, number> = {};
    foundWords.forEach((word, index) => {
      allMatches[word] = index + 1;
    });
    setMatches(allMatches);
  };

  const handleNextPress = () => {
    setGameCompleted(true);
    Animated.spring(successScaleAnim, {
      toValue: 1,
      friction: 4,
      tension: 40,
      useNativeDriver: true,
    }).start();
    setTimeout(() => onClose(isAutoMatching ? 0 : foundWords.length * 5), 1800);
  };

  const panResponders = useMemo(() => {
    const wResponders: Record<string, PanResponderInstance> = {};
    const mResponders: Record<string, PanResponderInstance> = {};

    foundWords.forEach((word) => {
      wResponders[word] = PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          resetIdleTimer();
          const { evaluationStatus, isAutoMatching, matches, gameCompleted } =
            stateRef.current;
          if (
            !evaluationStatus &&
            !isAutoMatching &&
            !matches[word] &&
            !gameCompleted
          ) {
            Animated.spring(dragScaleAnims[word], {
              toValue: 1.04,
              useNativeDriver: true,
            }).start();
          }
        },
        onMoveShouldSetPanResponder: (_, gestureState) => {
          const {
            matches,
            isAutoMatching,
            selectedWord,
            evaluationStatus,
            gameCompleted,
          } = stateRef.current;
          return (
            !(
              evaluationStatus ||
              selectedWord ||
              isAutoMatching ||
              matches[word] ||
              gameCompleted
            ) && gestureState.dx < -5
          );
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dx < 0) wordAnims[word].setValue(gestureState.dx);
        },
        onPanResponderRelease: (_, gestureState) => {
          Animated.spring(dragScaleAnims[word], {
            toValue: 1,
            useNativeDriver: true,
          }).start();
          if (gestureState.dx < -30) {
            setSelectedWord(word);
            Vibration.vibrate(20);
          }
          Animated.spring(wordAnims[word], {
            toValue: 0,
            tension: 80,
            friction: 8,
            useNativeDriver: true,
          }).start();
        },
      });
    });

    shuffledMeanings.forEach((meaning) => {
      if (!meaningAnims[meaning]) meaningAnims[meaning] = new Animated.Value(0);
      if (!dragScaleAnims[meaning])
        dragScaleAnims[meaning] = new Animated.Value(1);

      mResponders[meaning] = PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          resetIdleTimer();
          const { evaluationStatus, isAutoMatching, gameCompleted, matches } =
            stateRef.current;
          const isMatched = Object.keys(matches).some(
            (w) => getTranslation(w).tr === meaning,
          );
          if (
            !evaluationStatus &&
            !isAutoMatching &&
            !isMatched &&
            !gameCompleted
          ) {
            Animated.spring(dragScaleAnims[meaning], {
              toValue: 1.04,
              useNativeDriver: true,
            }).start();
          }
        },
        onMoveShouldSetPanResponder: (_, gestureState) => {
          const {
            matches,
            isAutoMatching,
            selectedMeaning,
            evaluationStatus,
            gameCompleted,
          } = stateRef.current;
          const isMatched = Object.keys(matches).some(
            (w) => getTranslation(w).tr === meaning,
          );
          return (
            !(
              evaluationStatus ||
              selectedMeaning ||
              isAutoMatching ||
              gameCompleted ||
              isMatched
            ) && gestureState.dx > 5
          );
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dx > 0)
            meaningAnims[meaning].setValue(gestureState.dx);
        },
        onPanResponderRelease: (_, gestureState) => {
          Animated.spring(dragScaleAnims[meaning], {
            toValue: 1,
            useNativeDriver: true,
          }).start();
          if (gestureState.dx > 30) {
            setSelectedMeaning(meaning);
            Vibration.vibrate(20);
          }
          Animated.spring(meaningAnims[meaning], {
            toValue: 0,
            tension: 80,
            friction: 8,
            useNativeDriver: true,
          }).start();
        },
      });
    });

    return { wResponders, mResponders };
  }, [foundWords, shuffledMeanings]);

  const isAllMatched =
    foundWords.length > 0 && Object.keys(matches).length === foundWords.length;
  const progressPercentage =
    foundWords.length > 0
      ? (Object.keys(matches).length / foundWords.length) * 100
      : 0;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        {showHint && (
          <Animated.View style={[styles.infoPopup, { opacity: hintOpacity }]}>
            <Text style={styles.infoPopupEmoji}>💡</Text>
            <Text style={styles.infoPopupText}>
              Swipe words to find matches!
            </Text>
          </Animated.View>
        )}

        <View
          style={[styles.container, { width: Math.min(windowWidth - 24, 480) }]}
        >
          <View style={styles.header}>
            <Text style={styles.title}>MATCH & LEARN</Text>
            <View style={styles.progressContainer}>
              <Animated.View
                style={[
                  styles.progressFill,
                  { width: `${progressPercentage}%` },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              <Text style={styles.progressHighlight}>
                {Object.keys(matches).length}
              </Text>{" "}
              / {foundWords.length} Matched
            </Text>
          </View>

          {gameCompleted ? (
            <Animated.View
              style={[
                styles.successContainer,
                { transform: [{ scale: successScaleAnim }] },
              ]}
            >
              <Text style={styles.successEmoji}>🎯</Text>
              <Text style={styles.successTitle}>
                {isAutoMatching ? "COMPLETED!" : "PERFECT!"}
              </Text>
            </Animated.View>
          ) : (
            <>
              <View style={styles.tableContainer}>
                <View style={styles.tableHeaderRow}>
                  <View style={styles.tableHeaderCell}>
                    <Text style={styles.tableHeaderText}>ENGLISH</Text>
                  </View>
                  <View style={styles.tableHeaderDivider} />
                  <View style={styles.tableHeaderCell}>
                    <Text style={styles.tableHeaderText}>TÜRKÇE</Text>
                  </View>
                </View>

                <View style={styles.tableBody}>
                  <View style={styles.column}>
                    {foundWords.map((word, index) => {
                      const matchNum = matches[word];
                      const isMatched = !!matchNum;
                      const pairColor = isMatched
                        ? MATCH_COLORS[(matchNum - 1) % MATCH_COLORS.length]
                        : undefined;
                      const isSelected = selectedWord === word;

                      let dynamicStyle: ViewStyle = {};
                      if (isSelected) {
                        if (evaluationStatus === "incorrect")
                          dynamicStyle = styles.wrongCell;
                        else if (evaluationStatus === "correct")
                          dynamicStyle = styles.correctCell;
                        else dynamicStyle = styles.selectedCell;
                      } else if (isMatched && pairColor) {
                        dynamicStyle = {
                          backgroundColor: pairColor + "33",
                          borderColor: pairColor,
                          borderWidth: 2,
                        };
                      }

                      return (
                        <View
                          key={`word-${word}`}
                          style={[
                            styles.cellTrack,
                            index === foundWords.length - 1 && {
                              borderBottomWidth: 0,
                            },
                          ]}
                        >
                          <Text style={[styles.revealIcon, { right: 16 }]}>
                            👈
                          </Text>
                          <Animated.View
                            {...panResponders.wResponders[word]?.panHandlers}
                            style={[
                              styles.cellContent,
                              dynamicStyle,
                              {
                                transform: [
                                  { translateX: wordAnims[word] || 0 },
                                  { scale: dragScaleAnims[word] || 1 },
                                ],
                              },
                            ]}
                          >
                            {isMatched && pairColor && (
                              <View
                                style={[
                                  styles.matchBadge,
                                  { left: 8, backgroundColor: pairColor },
                                ]}
                              >
                                <Text style={styles.matchBadgeText}>
                                  {matchNum}
                                </Text>
                              </View>
                            )}
                            <Text
                              style={[
                                styles.cellText,
                                isMatched && styles.matchedText,
                              ]}
                              numberOfLines={1}
                              adjustsFontSizeToFit
                            >
                              {word}
                            </Text>
                          </Animated.View>
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.tableVerticalDivider} />

                  <View style={styles.column}>
                    {shuffledMeanings.map((meaning, index) => {
                      let matchedWord = foundWords.find(
                        (w) => matches[w] && getTranslation(w).tr === meaning,
                      );
                      const matchNum = matchedWord
                        ? matches[matchedWord]
                        : null;
                      const isMatched = !!matchNum;
                      const pairColor =
                        isMatched && matchNum
                          ? MATCH_COLORS[(matchNum - 1) % MATCH_COLORS.length]
                          : undefined;
                      const isSelected = selectedMeaning === meaning;

                      let dynamicStyle: ViewStyle = {};
                      if (isSelected) {
                        if (evaluationStatus === "incorrect")
                          dynamicStyle = styles.wrongCell;
                        else if (evaluationStatus === "correct")
                          dynamicStyle = styles.correctCell;
                        else dynamicStyle = styles.selectedCell;
                      } else if (isMatched && pairColor) {
                        dynamicStyle = {
                          backgroundColor: pairColor + "33",
                          borderColor: pairColor,
                          borderWidth: 2,
                        };
                      }

                      return (
                        <View
                          key={`meaning-${index}`}
                          style={[
                            styles.cellTrack,
                            index === shuffledMeanings.length - 1 && {
                              borderBottomWidth: 0,
                            },
                          ]}
                        >
                          <Text style={[styles.revealIcon, { left: 16 }]}>
                            👉
                          </Text>
                          <Animated.View
                            {...panResponders.mResponders[meaning]?.panHandlers}
                            style={[
                              styles.cellContent,
                              dynamicStyle,
                              {
                                transform: [
                                  { translateX: meaningAnims[meaning] || 0 },
                                  { scale: dragScaleAnims[meaning] || 1 },
                                ],
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.cellText,
                                isMatched && styles.matchedText,
                              ]}
                              numberOfLines={2}
                              adjustsFontSizeToFit
                            >
                              {meaning}
                            </Text>
                            {isMatched && pairColor && (
                              <View
                                style={[
                                  styles.matchBadge,
                                  { right: 8, backgroundColor: pairColor },
                                ]}
                              >
                                <Text style={styles.matchBadgeText}>
                                  {matchNum}
                                </Text>
                              </View>
                            )}
                          </Animated.View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>

              <View style={styles.buttonArea}>
                {isAllMatched ? (
                  <TouchableOpacity
                    style={styles.nextBtn}
                    onPress={handleNextPress}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.nextBtnText}>CONTINUE 🚀</Text>
                  </TouchableOpacity>
                ) : (
                  <>
                    {!isAutoMatching && (
                      <TouchableOpacity
                        style={styles.showAnswersBtn}
                        onPress={showAllMatches}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.showAnswersBtnText}>
                          SHOW ALL MATCHES
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.skipBtn}
                      onPress={() => onClose(0)}
                      disabled={isAutoMatching}
                    >
                      <Text style={styles.skipBtnText}>SKIP FOR NOW</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </>
          )}
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(9, 9, 11, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: 12,
  },
  container: {
    backgroundColor: "#18181b",
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: "#3f3f46",
  },
  header: { alignItems: "center", marginBottom: 24 },
  title: {
    color: "#fcd34d",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: 16,
  },
  progressContainer: {
    width: "85%",
    height: 10,
    backgroundColor: "#27272a",
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: { height: "100%", backgroundColor: "#3b82f6" },
  progressText: { color: "#a1a1aa", fontSize: 13, fontWeight: "600" },
  progressHighlight: { color: "#f4f4f5", fontWeight: "800" },
  infoPopup: {
    position: "absolute",
    top: 60,
    backgroundColor: "#fcd34d",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    zIndex: 100,
  },
  infoPopupEmoji: { fontSize: 18, marginRight: 8 },
  infoPopupText: { color: "#18181b", fontWeight: "900", fontSize: 13 },
  successContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  successEmoji: { fontSize: 72, marginBottom: 16 },
  successTitle: { color: "#34d399", fontSize: 28, fontWeight: "900" },
  tableContainer: {
    borderWidth: 1,
    borderColor: "#3f3f46",
    borderRadius: 16,
    backgroundColor: "#18181b",
    overflow: "hidden",
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#27272a",
    borderBottomWidth: 1,
    borderBottomColor: "#3f3f46",
  },
  tableHeaderCell: { flex: 1, paddingVertical: 12, alignItems: "center" },
  tableHeaderText: { color: "#a1a1aa", fontSize: 12, fontWeight: "900" },
  tableHeaderDivider: { width: 1, backgroundColor: "#3f3f46" },
  tableBody: { flexDirection: "row" },
  tableVerticalDivider: { width: 1, backgroundColor: "#3f3f46" },
  column: { flex: 1 },
  cellTrack: {
    height: 64,
    backgroundColor: "#09090b",
    borderBottomWidth: 1,
    borderBottomColor: "#27272a",
    justifyContent: "center",
  },
  revealIcon: {
    position: "absolute",
    fontSize: 18,
    color: "#3f3f46",
    opacity: 0.8,
  },
  cellContent: {
    flex: 1,
    backgroundColor: "#18181b",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
  },
  cellText: {
    color: "#f4f4f5",
    fontWeight: "800",
    fontSize: 14,
    textAlign: "center",
  },
  matchBadge: {
    position: "absolute",
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },
  matchBadgeText: { color: "#fff", fontSize: 11, fontWeight: "900" },
  selectedCell: { backgroundColor: "#2563eb" },
  correctCell: { backgroundColor: "#16a34a" },
  wrongCell: { backgroundColor: "#dc2626" },
  matchedText: { textDecorationLine: "line-through", opacity: 0.9 },
  buttonArea: { marginTop: 28, alignItems: "center", gap: 14 },
  nextBtn: {
    backgroundColor: "#3b82f6",
    paddingVertical: 14,
    borderRadius: 14,
    width: "100%",
    alignItems: "center",
  },
  nextBtnText: { color: "#ffffff", fontWeight: "900", fontSize: 14 },
  showAnswersBtn: {
    backgroundColor: "rgba(239, 68, 68, 0.05)",
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#ef4444",
    width: "100%",
    alignItems: "center",
  },
  showAnswersBtnText: { color: "#ef4444", fontWeight: "900", fontSize: 13 },
  skipBtn: { padding: 12 },
  skipBtnText: { color: "#71717a", fontWeight: "700", fontSize: 13 },
});
