import React, { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";

// --- AYARLAR ---
const PARTICLE_COUNT = 35; // Ekranda aynı anda bulunacak ışıltı sayısı
const MIN_SIZE = 2; // Uzaktaki küçük ışıltılar
const MAX_SIZE = 7; // Yakındaki büyük ışıltılar

type ParticleConfig = {
  id: number;
  startX: number;
  size: number;
  baseOpacity: number;
  floatDuration: number; // Yukarı çıkış süresi
  delay: number; // Başlangıç gecikmesi
  swayAmount: number; // Sağa sola salınım
  swayDuration: number; // Salınım hızı
};

/**
 * Tek bir sihirli parçacığı (ışıltıyı) yöneten alt bileşen
 */
const Particle = ({
  config,
  screenHeight,
}: {
  config: ParticleConfig;
  screenHeight: number;
}) => {
  // Parçacıklar ekranın altından başlayıp yukarı doğru süzülecek
  const translateY = useRef(new Animated.Value(screenHeight + 50)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current; // Yanıp sönme efekti için

  useEffect(() => {
    let isRunning = true;

    // 1. Yukarı Doğru Süzülme Animasyonu (Sürekli Döngü)
    const startFloatAnimation = () => {
      if (!isRunning) return;
      translateY.setValue(screenHeight + 50);

      Animated.sequence([
        Animated.delay(config.delay),
        Animated.timing(translateY, {
          toValue: -100, // Ekranın üstünden çıkana kadar
          duration: config.floatDuration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished && isRunning) {
          config.delay = 0; // İkinci turda bekleme yapma
          startFloatAnimation();
        }
      });
    };

    // 2. Yatay Salınım Animasyonu (Rüzgarda savrulan toz gibi)
    const startSwayAnimation = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(translateX, {
            toValue: config.swayAmount,
            duration: config.swayDuration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(translateX, {
            toValue: -config.swayAmount,
            duration: config.swayDuration * 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(translateX, {
            toValue: 0,
            duration: config.swayDuration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ).start();
    };

    // 3. Yanıp Sönme (Twinkle) Animasyonu
    const startTwinkleAnimation = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, {
            toValue: config.baseOpacity,
            duration: 1500 + Math.random() * 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: config.baseOpacity * 0.2, // Hafifçe sönükleşir
            duration: 1500 + Math.random() * 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ).start();
    };

    startFloatAnimation();

    setTimeout(() => {
      if (isRunning) {
        startSwayAnimation();
        startTwinkleAnimation();
      }
    }, config.delay);

    return () => {
      isRunning = false;
      translateY.stopAnimation();
      translateX.stopAnimation();
      opacity.stopAnimation();
    };
  }, [config, translateX, translateY, opacity, screenHeight]);

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: config.startX,
          width: config.size,
          height: config.size,
          borderRadius: config.size / 2,
          opacity: opacity,
          transform: [{ translateY }, { translateX }],
        },
      ]}
    />
  );
};

/**
 * Ana Parçacık Efekti Konteyner Bileşeni
 */
export default function MysticParticles() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  // Ekran boyutu değiştiğinde parçacıkların dağılımını yeniden hesaplar
  const particlesConfig = useMemo<ParticleConfig[]>(() => {
    const configs: ParticleConfig[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const size = Math.random() * (MAX_SIZE - MIN_SIZE) + MIN_SIZE;
      const sizeRatio = (size - MIN_SIZE) / (MAX_SIZE - MIN_SIZE);

      // Büyük parçacıklar daha hızlı (yakında), küçükler daha yavaş süzülür (uzakta)
      const floatDuration = 20000 - sizeRatio * 10000;

      configs.push({
        id: i,
        startX: Math.random() * windowWidth,
        size: size,
        baseOpacity: sizeRatio * 0.4 + 0.2, // Şeffaflık ayarı
        floatDuration: floatDuration,
        delay: Math.random() * 15000, // Ekrana çok daha doğal, yavaş yavaş girmeleri için
        swayAmount: Math.random() * 40 + 20, // Daha geniş salınım
        swayDuration: Math.random() * 3000 + 3000, // Daha yavaş, sakin salınım
      });
    }
    return configs;
  }, [windowWidth]);

  return (
    <View style={styles.container} pointerEvents="none">
      {particlesConfig.map((config) => (
        <Particle key={config.id} config={config} screenHeight={windowHeight} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
    overflow: "hidden",
  },
  particle: {
    position: "absolute",
    top: 0,
    backgroundColor: "#FDE047", // Altın/Sarı tonlarında bir renk (Tailwind Yellow-300)
    shadowColor: "#FBBF24", // Parlama efekti
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 4,
  },
});
