import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useGameStore } from "../store/gameStore"; // Zustand store import edildi

const { width: SCREEN_W } = Dimensions.get("window");

type SettingsProps = {
  visible: boolean;
  onClose: () => void;
  levelId: number;
  onSaveAndQuit: () => void;
  onDiscardAndQuit: () => void;
};

export default function SettingsModal({
  visible,
  onClose,
  levelId,
  onSaveAndQuit,
  onDiscardAndQuit,
}: SettingsProps) {
  // ✅ Zustand Store'dan global ses durumlarını alıyoruz
  const { soundEnabled, musicEnabled, setSoundEnabled, setMusicEnabled } =
    useGameStore();

  const [view, setView] = useState<"settings" | "help" | "language">(
    "settings",
  );
  const [currentLang, setCurrentLang] = useState("English");

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  // ✅ Ayarları Yükle (İlk açılışta store zaten yüklenmiş olmalı ama güvenli olması için)
  useEffect(() => {
    const loadLang = async () => {
      const lang = await AsyncStorage.getItem("settings_lang");
      if (lang !== null) setCurrentLang(lang);
    };
    loadLang();
  }, []);

  // ✅ Modal Açılış Animasyonu
  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  // ✅ Ses Efektlerini (SFX) Aç/Kapat
  const toggleSound = async () => {
    const newVal = !soundEnabled;
    await setSoundEnabled(newVal); // Store'u ve AsyncStorage'ı günceller
  };

  // ✅ Müziği Aç/Kapat
  const toggleMusic = async () => {
    const newVal = !musicEnabled;
    await setMusicEnabled(newVal); // Store'u ve AsyncStorage'ı günceller

    // Uygulama genelinde ses modunu ayarla
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });
    } catch (e) {
      console.log("Audio mode error", e);
    }
  };

  const selectLanguage = async (lang: string) => {
    setCurrentLang(lang);
    await AsyncStorage.setItem("settings_lang", lang);
    setView("settings");
  };

  const closeWithAnimation = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
      setView("settings");
      if (callback) callback();
    });
  };

  const renderContent = () => {
    switch (view) {
      case "help":
        return (
          <View style={styles.innerContent}>
            <View style={styles.header}>
              <Text style={styles.title}>HOW TO PLAY</Text>
              <Pressable
                onPress={() => setView("settings")}
                style={styles.closeBtn}
              >
                <Text style={styles.closeIcon}>←</Text>
              </Pressable>
            </View>
            <ScrollView
              style={styles.helpScroll}
              showsVerticalScrollIndicator={false}
            >
              <HelpItem icon="☝️" text="Swipe letters to form words." />
              <HelpItem icon="🎯" text="Fill the grid to master the lesson." />
              <HelpItem icon="💎" text="Find bonus words for extra gems." />
              <HelpItem
                icon="💡"
                text="Use hints to reveal letters (1 Sapphire)."
              />
            </ScrollView>
            <Pressable
              style={[styles.mainBtn, styles.saveBtn]}
              onPress={() => setView("settings")}
            >
              <Text style={styles.mainBtnText}>BACK</Text>
            </Pressable>
          </View>
        );

      case "language":
        return (
          <View style={styles.innerContent}>
            <View style={styles.header}>
              <Text style={styles.title}>LANGUAGE</Text>
              <Pressable
                onPress={() => setView("settings")}
                style={styles.closeBtn}
              >
                <Text style={styles.closeIcon}>←</Text>
              </Pressable>
            </View>
            <View style={styles.menuList}>
              <LangRow
                label="English"
                selected={currentLang === "English"}
                onPress={() => selectLanguage("English")}
              />
              <LangRow label="Türkçe" disabled />
              <LangRow label="Deutsch" disabled />
              <LangRow label="Français" disabled />
            </View>
            <Pressable
              style={[styles.mainBtn, styles.saveBtn]}
              onPress={() => setView("settings")}
            >
              <Text style={styles.mainBtnText}>BACK</Text>
            </Pressable>
          </View>
        );

      default:
        return (
          <View style={styles.innerContent}>
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>SETTINGS</Text>
                <Text style={styles.levelIndicator}>
                  Module Lesson {levelId}
                </Text>
              </View>
              <Pressable
                onPress={() => closeWithAnimation()}
                hitSlop={20}
                style={styles.closeBtn}
              >
                <Text style={styles.closeIcon}>✕</Text>
              </Pressable>
            </View>

            <View style={styles.settingsGrid}>
              <ToggleButton
                label="SOUND"
                icon={soundEnabled ? "🔊" : "🔇"}
                isActive={soundEnabled}
                onPress={toggleSound}
              />
              <ToggleButton
                label="MUSIC"
                icon={musicEnabled ? "🎵" : "🔇"}
                isActive={musicEnabled}
                onPress={toggleMusic}
              />
            </View>

            <View style={styles.menuList}>
              <MenuRow
                label="Language"
                value={currentLang}
                icon="🌐"
                onPress={() => setView("language")}
              />
              <MenuRow
                label="How to Play"
                icon="❓"
                onPress={() => setView("help")}
              />
            </View>

            <View style={styles.actionArea}>
              <Pressable
                style={[styles.mainBtn, styles.saveBtn]}
                onPress={() => closeWithAnimation(onSaveAndQuit)}
              >
                <Text style={styles.mainBtnText}>SAVE AND RESUME</Text>
              </Pressable>
              <Pressable
                style={styles.discardBtn}
                onPress={() => closeWithAnimation(onDiscardAndQuit)}
              >
                <Text style={styles.discardBtnText}>Reset Level and Quit</Text>
              </Pressable>
            </View>
          </View>
        );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => closeWithAnimation()}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => closeWithAnimation()}
        >
          <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]} />
        </Pressable>
        <Animated.View
          style={[
            styles.content,
            { transform: [{ scale: scaleAnim }], opacity: fadeAnim },
          ]}
        >
          {renderContent()}
          <Text style={styles.versionTag}>v1.0.4 • EnglishWordMentor</Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

// --- Yardımcı Bileşenler ---

function LangRow({ label, selected, onPress, disabled }: any) {
  return (
    <Pressable
      onPress={!disabled ? onPress : null}
      style={[styles.menuRow, disabled && { opacity: 0.4 }]}
    >
      <Text style={[styles.menuRowLabel, selected && { color: "#6366F1" }]}>
        {label}
      </Text>
      {selected && <Text style={styles.checkMark}>✓</Text>}
      {disabled && <Text style={styles.comingSoon}>Soon</Text>}
    </Pressable>
  );
}

function MenuRow({ label, value, icon, onPress }: any) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        pressed && { backgroundColor: "rgba(255,255,255,0.05)" },
      ]}
    >
      <View style={styles.menuRowLeft}>
        <Text style={styles.menuRowIcon}>{icon}</Text>
        <Text style={styles.menuRowLabel}>{label}</Text>
      </View>
      {value ? (
        <Text style={styles.menuRowValue}>{value}</Text>
      ) : (
        <Text style={styles.arrow}>›</Text>
      )}
    </Pressable>
  );
}

function ToggleButton({ label, icon, isActive, onPress }: any) {
  return (
    <Pressable onPress={onPress} style={styles.toggleContainer}>
      <View style={[styles.toggleBox, !isActive && styles.toggleBoxOff]}>
        <Text style={styles.toggleIcon}>{icon}</Text>
      </View>
      <Text style={styles.toggleLabel}>{label}</Text>
    </Pressable>
  );
}

function HelpItem({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.helpItem}>
      <Text style={styles.helpIcon}>{icon}</Text>
      <Text style={styles.helpText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "center", alignItems: "center" },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.85)",
  },
  content: {
    width: SCREEN_W * 0.88,
    maxWidth: 380,
    backgroundColor: "#1E293B",
    borderRadius: 35,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    elevation: 20,
  },
  innerContent: { width: "100%" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    color: "#F8FAFC",
    letterSpacing: 1,
  },
  levelIndicator: {
    fontSize: 13,
    color: "#6366F1",
    fontWeight: "700",
    marginTop: 4,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeIcon: { fontSize: 16, color: "#94A3B8", fontWeight: "bold" },
  settingsGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 25,
  },
  toggleContainer: { alignItems: "center" },
  toggleBox: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "rgba(99, 102, 241, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 2,
    borderColor: "#6366F1",
  },
  toggleBoxOff: {
    backgroundColor: "rgba(148, 163, 184, 0.05)",
    borderColor: "#475569",
  },
  toggleIcon: { fontSize: 32 },
  toggleLabel: {
    fontSize: 11,
    fontWeight: "900",
    color: "#94A3B8",
    letterSpacing: 1,
  },
  menuList: {
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    borderRadius: 22,
    padding: 8,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  menuRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 14,
    alignItems: "center",
    borderRadius: 16,
  },
  menuRowLeft: { flexDirection: "row", alignItems: "center" },
  menuRowIcon: { marginRight: 12, fontSize: 18 },
  menuRowLabel: { fontWeight: "700", color: "#E2E8F0", fontSize: 15 },
  menuRowValue: { color: "#6366F1", fontWeight: "800" },
  arrow: { color: "#475569", fontSize: 20 },
  checkMark: { color: "#6366F1", fontWeight: "900", fontSize: 18 },
  comingSoon: {
    color: "#475569",
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  helpScroll: { maxHeight: 280, marginBottom: 15 },
  helpItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    paddingRight: 10,
  },
  helpIcon: { fontSize: 22, marginRight: 15 },
  helpText: {
    color: "#CBD5E1",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    flex: 1,
  },
  actionArea: { gap: 12 },
  mainBtn: { paddingVertical: 18, borderRadius: 22, alignItems: "center" },
  saveBtn: { backgroundColor: "#6366F1" },
  mainBtnText: {
    color: "#FFF",
    fontWeight: "900",
    fontSize: 16,
    letterSpacing: 1,
  },
  discardBtn: { padding: 12, alignItems: "center" },
  discardBtnText: {
    color: "#EF4444",
    fontSize: 13,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  versionTag: {
    textAlign: "center",
    marginTop: 20,
    fontSize: 11,
    color: "#475569",
    fontWeight: "600",
  },
});
