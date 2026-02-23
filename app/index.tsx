import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  ImageBackground,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions, // ✅ Dinamik boyutlar için eklendi
} from "react-native";
import { useGameStore } from "../src/store/gameStore";

export default function SplashScreen() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const loadStore = useGameStore((s) => s.load);

  // Animasyon Değerleri
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Zamanlayıcıyı takip etmek için ref (Bellek sızıntısını önler)
  const timerRef = useRef<any>(null);

  useEffect(() => {
    // 1. Giriş Animasyonlarını Başlat
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 2500,
        useNativeDriver: false,
      }),
    ]).start();

    // 2. Veriyi Yükle ve Yönlendir
    const prepare = async () => {
      try {
        await loadStore();

        timerRef.current = setTimeout(() => {
          router.replace("/home" as any);
        }, 2800);
      } catch (error) {
        console.error("Uygulama başlatılırken hata oluştu:", error);
        router.replace("/home" as any);
      }
    };

    prepare();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={styles.container}>
      <StatusBar style="light" translucent backgroundColor="transparent" />

      {/* ✅ TAM RESPONSIVE ARKA PLAN */}
      <ImageBackground
        source={require("../assets/bg_main_screen.jpg")}
        style={[
          StyleSheet.absoluteFillObject,
          { width: windowWidth, height: windowHeight },
        ]}
        imageStyle={{ resizeMode: "cover" }}
      >
        <View style={styles.overlay} />
      </ImageBackground>

      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={styles.logoBadge}>
          <Text style={styles.logoEmoji}>🎓</Text>
        </View>

        <Text style={styles.title}>WORD</Text>
        <Text style={styles.subTitle}>MENTOR</Text>

        <View
          style={[
            styles.loadingContainer,
            { width: Math.min(windowWidth * 0.65, 300) },
          ]}
        >
          <View style={styles.barBackground}>
            <Animated.View style={[styles.barFill, { width: barWidth }]} />
          </View>
          <Text style={styles.loadingText}>PREPARING YOUR JOURNEY...</Text>
        </View>
      </Animated.View>

      <Text style={styles.footer}>EST. 2026 • ACADEMIC EXCELLENCE</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020617",
    justifyContent: "center",
    alignItems: "center",
    // ✅ TypeScript'in "100vh" uyarısını engellemenin güvenli yolu
    ...(Platform.OS === "web"
      ? ({ height: "100vh", overflow: "hidden" } as any)
      : {}),
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.75)",
  },
  content: {
    alignItems: "center",
    width: "100%",
    zIndex: 10,
  },
  logoBadge: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(99, 102, 241, 0.15)",
    borderWidth: 2,
    borderColor: "#6366F1",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
    ...Platform.select({
      ios: { shadowColor: "#6366F1", shadowOpacity: 0.3, shadowRadius: 15 },
      android: { elevation: 8 },
    }),
  },
  logoEmoji: { fontSize: 54 },
  title: {
    color: "#FFF",
    fontSize: 44,
    fontWeight: "900",
    letterSpacing: 10,
    textShadowColor: "rgba(0, 0, 0, 0.5)",
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 10,
    // ✅ TypeScript'in userSelect uyarısını engellemek için sadece Web'e özel tanımladık
    ...(Platform.OS === "web" ? ({ userSelect: "none" } as any) : {}),
  },
  subTitle: {
    color: "#6366F1",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 4,
    marginTop: -5,
  },
  loadingContainer: {
    marginTop: 70,
    alignItems: "center",
  },
  barBackground: {
    width: "100%",
    height: 4,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 2,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    backgroundColor: "#6366F1",
    borderRadius: 2,
  },
  loadingText: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "900",
    marginTop: 14,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  footer: {
    position: "absolute",
    bottom: 50,
    color: "rgba(255,255,255,0.25)",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
  },
});
