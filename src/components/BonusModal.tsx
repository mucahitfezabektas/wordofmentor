import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface BonusModalProps {
  visible: boolean;
  onClose: () => void;
  foundBonusWords: string[]; // Kullanıcının o ana kadar bulduğu kelimeler
  allBonusWords: string[]; // Seviyenin sahip olduğu tüm bonus kelimeler
}

export default function BonusModal({
  visible,
  onClose,
  foundBonusWords = [],
  allBonusWords = [],
}: BonusModalProps) {
  const foundSet = new Set(foundBonusWords.map((w) => w.toUpperCase()));
  const foundCount = foundBonusWords.length;
  const totalCount = allBonusWords.length;
  const REWARD_PRICE = 10; // Her bulunan kelime için verilecek ödül miktarı (örneğin 2 Safir)
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.content}>
          {/* Header Section */}
          <View style={styles.header}>
            <View style={styles.badgeContainer}>
              <Text style={styles.badgeEmoji}>✨</Text>
            </View>
            <Text style={styles.title}>BONUS DICTIONARY</Text>
            <Text style={styles.subtitle}>Hidden gems you've discovered</Text>
          </View>

          {/* Stats Bar */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>PROGRESS</Text>
              <Text style={styles.statValue}>
                <Text style={styles.textGreen}>{foundCount}</Text>
                <Text style={styles.textMuted}> / {totalCount}</Text>
              </Text>
            </View>
            <View style={[styles.statItem, styles.borderLeft]}>
              <Text style={styles.statLabel}>REWARD</Text>
              <Text style={styles.statValue}>
                💎 {foundCount * REWARD_PRICE}
              </Text>
            </View>
          </View>

          {/* Word List Container */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.grid}
            showsVerticalScrollIndicator={false}
          >
            {allBonusWords.length > 0 ? (
              allBonusWords.map((word, index) => {
                const isFound = foundSet.has(word.toUpperCase());

                return (
                  <View
                    key={index}
                    style={[
                      styles.wordItem,
                      isFound ? styles.itemFound : styles.itemHidden,
                    ]}
                  >
                    <Text
                      style={[
                        styles.wordLabel,
                        isFound ? styles.labelFound : styles.labelHidden,
                      ]}
                    >
                      {isFound
                        ? word.toUpperCase()
                        : "• ".repeat(word.length).trim()}
                    </Text>
                    {isFound && (
                      <View style={styles.checkCircle}>
                        <Text style={styles.checkText}>✓</Text>
                      </View>
                    )}
                  </View>
                );
              })
            ) : (
              <Text style={styles.noBonusText}>
                No bonus words in this level.
              </Text>
            )}
          </ScrollView>

          {/* Footer Action */}
          <Pressable style={styles.closeAction} onPress={onClose}>
            <Text style={styles.closeActionText}>GOT IT</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(2, 6, 23, 0.9)",
    justifyContent: "center",
    padding: 24,
  },
  content: {
    backgroundColor: "#1E293B",
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    padding: 24,
    maxHeight: "80%",
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  badgeContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(99, 102, 241, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  badgeEmoji: { fontSize: 24 },
  title: {
    color: "#F8FAFC",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 1,
  },
  subtitle: {
    color: "#94A3B8",
    fontSize: 13,
    marginTop: 4,
    fontWeight: "600",
  },
  statsRow: {
    flexDirection: "row",
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    borderRadius: 20,
    paddingVertical: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  borderLeft: {
    borderLeftWidth: 1,
    borderLeftColor: "rgba(255,255,255,0.1)",
  },
  statLabel: {
    color: "#64748B",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  statValue: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "900",
  },
  textGreen: { color: "#10B981" },
  textMuted: { color: "#475569" },
  scroll: { flexGrow: 0 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 12,
    paddingBottom: 8,
  },
  wordItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    minWidth: 90,
    justifyContent: "center",
  },
  itemFound: {
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  itemHidden: {
    backgroundColor: "rgba(30, 41, 59, 0.5)",
    borderColor: "rgba(255,255,255,0.03)",
    borderStyle: "dashed",
  },
  wordLabel: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  labelFound: { color: "#10B981" },
  labelHidden: { color: "#475569" },
  checkCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#10B981",
    marginLeft: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  checkText: { color: "#FFF", fontSize: 11, fontWeight: "900" },
  noBonusText: { color: "#64748B", textAlign: "center", marginVertical: 20 },
  closeAction: {
    backgroundColor: "#6366F1",
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 32,
    shadowColor: "#6366F1",
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  closeActionText: {
    color: "#FFF",
    fontWeight: "900",
    fontSize: 15,
    letterSpacing: 1,
  },
});
