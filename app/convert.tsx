import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  ImageBackground,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useGameStore } from "../src/store/gameStore";

const { width } = Dimensions.get("window");

// Paket tanımları (Store'daki SAFIR_PACKAGES ile ID bazlı uyumlu)
const PACKAGES = [
  { id: 0, safir: 3, cost: 100, label: "Starter" },
  { id: 1, safir: 10, cost: 300, label: "Starter" },
  { id: 2, safir: 50, cost: 1250, label: "Popular", isPopular: true },
  { id: 3, safir: 250, cost: 5000, label: "Master" },
];

export default function ConvertScreen() {
  const { progress, buySafirPackage, load } = useGameStore();
  const [selectedPackage, setSelectedPackage] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    load();
  }, []);

  const handleConvert = async () => {
    if (isProcessing) return;

    const pkg = PACKAGES[selectedPackage];

    // Bakiye kontrolü
    if (progress.coins < pkg.cost) {
      Alert.alert("Insufficient Gems", "Solve more puzzles to earn gems!");
      return;
    }

    setIsProcessing(true);

    try {
      // Store'daki merkezi Firebase entegreli fonksiyonu çağırıyoruz
      const result = await buySafirPackage(pkg.id);

      if (result.success) {
        Alert.alert(
          "Success!",
          `You have successfully exchanged gems for ${pkg.safir} Sapphires.`,
          [{ text: "Great!", onPress: () => {} }],
        );
      } else {
        Alert.alert("Error", result.error || "Transaction failed.");
      }
    } catch (error) {
      Alert.alert("System Error", "Something went wrong. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const currentPkg = PACKAGES[selectedPackage];
  const canAfford = progress.coins >= currentPkg.cost;

  return (
    <View style={styles.container}>
      <ImageBackground
        source={require("../assets/bg_main_screen.jpg")}
        style={StyleSheet.absoluteFill}
        blurRadius={Platform.OS === "ios" ? 25 : 15}
      >
        <View style={styles.overlay} />
      </ImageBackground>

      <SafeAreaView style={styles.safe}>
        <View style={styles.innerContainer}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              style={styles.backBtn}
              hitSlop={15}
            >
              <Text style={styles.backIcon}>←</Text>
            </Pressable>
            <Text style={styles.headerTitle}>EXCHANGE</Text>
            <View style={{ width: 44 }} />
          </View>

          {/* Balance Card */}
          <View style={styles.balanceCard}>
            <View style={styles.balanceBox}>
              <Text style={styles.balanceLabel}>GEMS</Text>
              <Text style={styles.balanceValue}>💎 {progress.coins}</Text>
            </View>
            <View style={styles.arrowContainer}>
              <Text style={styles.arrowText}>➔</Text>
            </View>
            <View style={styles.balanceBox}>
              <Text style={styles.balanceLabel}>SAPPHIRES</Text>
              <Text style={[styles.balanceValue, { color: "#A29BFE" }]}>
                🅦 {progress.safir}
              </Text>
            </View>
          </View>

          {/* Selection Area */}
          <View style={styles.selectionSection}>
            <Text style={styles.sectionTitle}>Select Amount</Text>
            <View style={styles.packageGrid}>
              {PACKAGES.map((pkg) => (
                <Pressable
                  key={pkg.id}
                  onPress={() => setSelectedPackage(pkg.id)}
                  style={[
                    styles.pkgCard,
                    selectedPackage === pkg.id && styles.pkgCardActive,
                  ]}
                >
                  {pkg.isPopular && (
                    <View style={styles.popularBadge}>
                      <Text style={styles.popularText}>BEST</Text>
                    </View>
                  )}
                  <Text style={styles.pkgSafir}>{pkg.safir}</Text>
                  <Text style={styles.pkgUnit}>🅦</Text>
                  <View style={styles.priceTag}>
                    <Text style={styles.priceText}>💎 {pkg.cost}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Action Section */}
          <View style={styles.footer}>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryTitle}>Exchange Summary</Text>
              <Text style={styles.summaryDesc}>
                Spend <Text style={styles.whiteText}>💎 {currentPkg.cost}</Text>{" "}
                to get{" "}
                <Text style={styles.purpleText}>🅦 {currentPkg.safir}</Text>
              </Text>
            </View>

            <Pressable
              onPress={handleConvert}
              disabled={!canAfford || isProcessing}
              style={[
                styles.mainBtn,
                (!canAfford || isProcessing) && styles.btnDisabled,
              ]}
            >
              <Text style={styles.mainBtnText}>
                {isProcessing
                  ? "PROCESSING..."
                  : canAfford
                    ? "CONFIRM EXCHANGE"
                    : "INSUFFICIENT GEMS"}
              </Text>
            </Pressable>
            <Text style={styles.infoNote}>
              Sapphires are consumed when using hints in-game.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.85)",
  },
  safe: { flex: 1 },
  innerContainer: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 15,
    marginBottom: 25,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  backIcon: { color: "#FFF", fontSize: 22, fontWeight: "600" },
  headerTitle: {
    color: "#FFF",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 2,
    textAlign: "center",
  },
  balanceCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.7)",
    borderRadius: 28,
    paddingVertical: 22,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.15)",
  },
  balanceBox: { flex: 1, alignItems: "center" },
  balanceLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 6,
  },
  balanceValue: { color: "#FFF", fontSize: 20, fontWeight: "900" },
  arrowContainer: { width: 30, alignItems: "center" },
  arrowText: { color: "#475569", fontSize: 18 },
  selectionSection: { marginTop: 45 },
  sectionTitle: {
    color: "#FBBF24",
    fontSize: 17,
    fontWeight: "900",
    marginBottom: 18,
    paddingLeft: 4,
  },
  packageGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
  },
  pkgCard: {
    width: (width - 72) / 2, // 2'li grid yapısı için hesaplandı
    backgroundColor: "rgba(30, 41, 59, 0.6)",
    borderRadius: 24,
    paddingVertical: 20,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
    marginBottom: 4,
  },
  pkgCardActive: {
    backgroundColor: "rgba(99, 102, 241, 0.12)",
    borderColor: "#6366F1",
  },
  popularBadge: {
    position: "absolute",
    top: -10,
    backgroundColor: "#F43F5E",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    zIndex: 10,
  },
  popularText: { color: "#FFF", fontSize: 9, fontWeight: "900" },
  pkgSafir: { color: "#FFF", fontSize: 28, fontWeight: "900" },
  pkgUnit: {
    color: "#A29BFE",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 8,
  },
  priceTag: {
    backgroundColor: "rgba(2, 6, 23, 0.5)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(0, 210, 255, 0.2)",
  },
  priceText: { color: "#00D2FF", fontSize: 13, fontWeight: "900" },
  footer: { flex: 1, justifyContent: "flex-end", marginBottom: 35 },
  summaryBox: {
    alignItems: "center",
    marginBottom: 25,
    backgroundColor: "rgba(2, 6, 23, 0.3)",
    padding: 15,
    borderRadius: 20,
  },
  summaryTitle: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 4,
  },
  summaryDesc: { color: "#94A3B8", fontSize: 15, fontWeight: "600" },
  whiteText: { color: "#FFF", fontWeight: "800" },
  purpleText: { color: "#A29BFE", fontWeight: "800" },
  mainBtn: {
    backgroundColor: "#6366F1",
    paddingVertical: 20,
    borderRadius: 24,
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 8,
  },
  btnDisabled: { backgroundColor: "#334155", shadowOpacity: 0 },
  mainBtnText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  infoNote: {
    color: "#475569",
    fontSize: 12,
    textAlign: "center",
    marginTop: 20,
    fontWeight: "600",
  },
});
