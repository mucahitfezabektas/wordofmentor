// app/store.tsx
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useGameStore } from "../src/store/gameStore";

const CONTENT_MAX_WIDTH = 500;

const PACKAGES = [
  { id: 0, safir: 3, cost: 100, label: "BAŞLANGIÇ" },
  { id: 1, safir: 10, cost: 300, label: "STANDART" },
  { id: 2, safir: 50, cost: 1250, label: "POPÜLER", isPopular: true },
  { id: 3, safir: 250, cost: 5000, label: "USTA" },
];

const GEM_PACKS = [
  { id: "gem_1", amount: 480, price: "149.99₺", isBest: false },
  { id: "gem_2", amount: 1340, price: "399.99₺", isBest: true },
  { id: "gem_3", amount: 2940, price: "799.99₺", isBest: false },
];

export default function StoreScreen() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { progress, buySafirPackage, addCoins, load } = useGameStore();

  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    visible: boolean;
    amount: number;
    price: string;
  }>({
    visible: false,
    amount: 0,
    price: "",
  });

  useEffect(() => {
    load();
  }, []);

  const handleClose = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const handleBuySafir = async (packageId: number) => {
    const pkg = PACKAGES.find((p) => p.id === packageId);
    if (!pkg) return;
    if (progress.coins < pkg.cost) {
      Alert.alert(
        "Yetersiz Elmas",
        "Daha fazla elmas kazanmak için bölümleri tamamla!",
      );
      return;
    }
    setIsProcessing(true);
    const result = await buySafirPackage(packageId);
    setIsProcessing(false);
    if (result.success && Platform.OS !== "web") {
      Alert.alert("Başarılı!", `${pkg.safir} Safir bakiyene eklendi.`);
    }
  };

  // ✅ Satın alma onay modalını tetikler
  const openConfirmModal = (amount: number, price: string) => {
    setConfirmModal({ visible: true, amount, price });
  };

  // ✅ Onay modalında "Satın Al" denildiğinde çalışan fonksiyon
  const processGemPurchase = async () => {
    const { amount } = confirmModal;
    setConfirmModal({ ...confirmModal, visible: false });
    setIsProcessing(true);

    try {
      await addCoins(amount);
      if (Platform.OS !== "web") {
        Alert.alert(
          "Tebrikler!",
          `${amount} Elmas başarıyla cüzdanına eklendi.`,
        );
      }
    } catch (error) {
      Alert.alert("Hata", "Ödeme işlenirken bir sorun oluştu.");
    } finally {
      setIsProcessing(false);
    }
  };

  const columns = windowWidth < 380 ? 2 : 3;
  const GAP = 12;
  const cardWidth =
    (Math.min(windowWidth, CONTENT_MAX_WIDTH) - 40 - GAP * (columns - 1)) /
    columns;

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      <ImageBackground
        source={require("../assets/bg_main_screen.jpg")}
        style={[
          StyleSheet.absoluteFill,
          { width: windowWidth, height: windowHeight },
        ]}
        imageStyle={{ resizeMode: "cover" }}
        blurRadius={20}
      >
        <View style={styles.overlay} />
      </ImageBackground>

      <SafeAreaView style={styles.safe}>
        <View style={[styles.content, { maxWidth: CONTENT_MAX_WIDTH }]}>
          <View style={styles.header}>
            <View style={styles.hudRow}>
              <View style={styles.pill}>
                <Text style={styles.pillText}>💎 {progress.coins}</Text>
              </View>
              <View style={[styles.pill, { borderColor: "#A29BFE" }]}>
                <Text style={styles.pillText}>🅦 {progress.safir}</Text>
              </View>
            </View>
            <Text style={styles.headerTitle}>MAĞAZA</Text>
            <Pressable
              onPress={handleClose}
              style={styles.closeBtn}
              hitSlop={20}
            >
              <Text style={styles.closeIcon}>✕</Text>
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>SAFİR DÖNÜŞTÜR</Text>
              <Text style={styles.sectionSubTitle}>
                Elmaslarını Safir'e çevirerek ipucu al!
              </Text>
            </View>

            <View style={[styles.safirGrid, { gap: GAP }]}>
              {PACKAGES.map((pkg) => (
                <SafirCard
                  key={pkg.id}
                  width={cardWidth}
                  amount={pkg.safir}
                  cost={pkg.cost}
                  isPopular={pkg.isPopular}
                  onBuy={() => handleBuySafir(pkg.id)}
                  disabled={isProcessing}
                />
              ))}
            </View>

            {isProcessing && (
              <ActivityIndicator
                color="#6366F1"
                style={{ marginVertical: 10 }}
              />
            )}

            <Text style={[styles.sectionTitle, { marginTop: 30 }]}>
              ELMAS PAKETLERİ
            </Text>
            {GEM_PACKS.map((pack) => (
              <GemPack
                key={pack.id}
                amount={pack.amount}
                price={pack.price}
                isBest={pack.isBest}
                onPress={() => openConfirmModal(pack.amount, pack.price)}
                disabled={isProcessing}
              />
            ))}

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </SafeAreaView>

      {/* ✅ SATIN ALMA ONAY MODALI */}
      <Modal
        visible={confirmModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setConfirmModal({ ...confirmModal, visible: false })
        }
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalEmoji}>💎</Text>
            <Text style={styles.modalTitle}>Emin misiniz?</Text>
            <Text style={styles.modalDesc}>
              <Text style={{ fontWeight: "900", color: "#FFF" }}>
                {confirmModal.amount} Elmas
              </Text>{" "}
              karşılığında {confirmModal.price} tutarında satın alma işlemi
              yapılacaktır.
            </Text>

            <View style={styles.modalButtons}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() =>
                  setConfirmModal({ ...confirmModal, visible: false })
                }
              >
                <Text style={styles.modalCancelText}>VAZGEÇ</Text>
              </Pressable>

              <Pressable
                style={styles.modalConfirmBtn}
                onPress={processGemPurchase}
              >
                <Text style={styles.modalConfirmText}>SATIN AL</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// --- Yardımcı Bileşenler ---
function SafirCard({ width, amount, cost, onBuy, isPopular, disabled }: any) {
  return (
    <Pressable
      disabled={disabled}
      style={({ pressed }) => [
        styles.safirCard,
        { width },
        isPopular && styles.popularCard,
        pressed && !disabled && { transform: [{ scale: 0.95 }] },
        disabled && { opacity: 0.6 },
      ]}
      onPress={onBuy}
    >
      {isPopular && (
        <View style={styles.popularBadge}>
          <Text style={styles.popularText}>POPÜLER</Text>
        </View>
      )}
      <Text style={styles.safirQty}>{amount}</Text>
      <Text style={styles.safirSymbol}>🅦</Text>
      <View style={styles.costTag}>
        <Text style={styles.costText}>💎 {cost}</Text>
      </View>
    </Pressable>
  );
}

function GemPack({ amount, price, isBest, onPress, disabled }: any) {
  return (
    <View style={[styles.gemPack, isBest && styles.bestGemPack]}>
      <View style={styles.gemLeft}>
        <Text style={styles.gemPackAmount}>💎 {amount}</Text>
        {isBest && <Text style={styles.bestLabel}>EN İYİ TEKLİF</Text>}
      </View>
      <Pressable style={styles.gemBuyBtn} onPress={onPress} disabled={disabled}>
        <Text style={styles.gemBuyText}>{price}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.7)",
  },
  safe: { flex: 1 },
  content: { flex: 1, alignSelf: "center", width: "100%" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  hudRow: { flexDirection: "row", gap: 8 },
  pill: {
    backgroundColor: "rgba(15, 23, 42, 0.9)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#00D2FF",
  },
  pillText: { color: "white", fontWeight: "900", fontSize: 13 },
  headerTitle: {
    color: "white",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 2,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeIcon: { color: "white", fontSize: 20, fontWeight: "bold" },
  scroll: { paddingHorizontal: 20 },
  sectionHeader: { alignItems: "center", marginBottom: 20 },
  sectionTitle: {
    color: "#FBBF24",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
  },
  sectionSubTitle: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 4,
  },
  safirGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  safirCard: {
    backgroundColor: "rgba(30, 41, 59, 0.95)",
    borderRadius: 20,
    paddingVertical: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    marginBottom: 10,
  },
  popularCard: { borderColor: "#FBBF24", borderWidth: 2 },
  popularBadge: {
    position: "absolute",
    top: -10,
    backgroundColor: "#FBBF24",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  popularText: { fontSize: 9, fontWeight: "900", color: "#020617" },
  safirQty: { fontWeight: "900", fontSize: 24, color: "#FFF" },
  safirSymbol: { fontSize: 32, color: "#A29BFE", marginVertical: 8 },
  costTag: {
    backgroundColor: "rgba(0, 210, 255, 0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#00D2FF",
  },
  costText: { color: "#00D2FF", fontWeight: "900", fontSize: 13 },
  gemPack: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderRadius: 24,
    backgroundColor: "#1E293B",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  bestGemPack: { borderColor: "#FBBF24", borderWidth: 1.5 },
  gemLeft: { gap: 4 },
  gemPackAmount: { fontSize: 22, fontWeight: "900", color: "#FFF" },
  bestLabel: {
    color: "#FBBF24",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  gemBuyBtn: {
    backgroundColor: "#6366F1",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 15,
  },
  gemBuyText: { color: "white", fontWeight: "900", fontSize: 14 },

  // ✅ MODAL STİLLERİ
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#1E293B",
    borderRadius: 30,
    padding: 30,
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  modalEmoji: { fontSize: 50, marginBottom: 15 },
  modalTitle: {
    color: "#FFF",
    fontSize: 24,
    fontWeight: "900",
    marginBottom: 10,
  },
  modalDesc: {
    color: "#94A3B8",
    textAlign: "center",
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 25,
  },
  modalButtons: { flexDirection: "row", gap: 15, width: "100%" },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
  },
  modalCancelText: { color: "#94A3B8", fontWeight: "900" },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 15,
    backgroundColor: "#6366F1",
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 5,
  },
  modalConfirmText: { color: "#FFF", fontWeight: "900" },
});
