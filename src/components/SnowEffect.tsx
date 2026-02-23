import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Dimensions, Easing, StyleSheet, View } from "react-native";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

// Ayarlar
const SNOW_FLAKES_COUNT = 45; // Sayıyı biraz artırdık çünkü derinlik hissi var
const MIN_SIZE = 3; // En küçük tanecik (Uzakta)
const MAX_SIZE = 11; // En büyük tanecik (Yakında)

type FlakeConfig = {
  id: number;
  xPosition: number;
  size: number;
  opacity: number;
  duration: number; // Düşüş hızı
  delay: number; // Başlangıç gecikmesi
  swayAmount: number; // Sağa sola ne kadar savrulacağı
  swayDuration: number; // Savrulma hızı
};

/**
 * Tek bir kar tanesini yöneten alt bileşen
 */
const Snowflake = ({ config }: { config: FlakeConfig }) => {
  const translateY = useRef(new Animated.Value(-50)).current;
  const translateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let isRunning = true;

    // 1. Dikey Düşüş Animasyonu (Sürekli Döngü)
    const startVerticalAnimation = () => {
      if (!isRunning) return;
      translateY.setValue(-50);

      Animated.sequence([
        Animated.delay(config.delay),
        Animated.timing(translateY, {
          toValue: SCREEN_H + 50,
          duration: config.duration,
          easing: Easing.linear, // Düşüş sabit hızda olur
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished && isRunning) {
          config.delay = 0; // İkinci turda bekleme yapma
          startVerticalAnimation();
        }
      });
    };

    // 2. Yatay Rüzgar / Salınım Animasyonu (Sinüs dalgası gibi sağa sola)
    const startHorizontalAnimation = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(translateX, {
            toValue: config.swayAmount,
            duration: config.swayDuration,
            easing: Easing.inOut(Easing.sin), // Yumuşak dönüşler
            useNativeDriver: true,
          }),
          Animated.timing(translateX, {
            toValue: -config.swayAmount,
            duration: config.swayDuration * 2, // Tam zıttına gitme süresi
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

    startVerticalAnimation();

    // Yatay savrulmayı da hafif gecikmeli başlat ki hepsi senkronize sallanmasın
    setTimeout(() => {
      if (isRunning) startHorizontalAnimation();
    }, config.delay);

    return () => {
      isRunning = false;
      translateY.stopAnimation();
      translateX.stopAnimation();
    };
  }, [config, translateX, translateY]);

  return (
    <Animated.View
      style={[
        styles.flake,
        {
          left: config.xPosition,
          width: config.size,
          height: config.size,
          borderRadius: config.size / 2,
          opacity: config.opacity,
          transform: [
            { translateY },
            { translateX }, // Sağa sola salınımı uygula
          ],
        },
      ]}
    />
  );
};

/**
 * Ana Kar Efekti Konteyner Bileşeni
 */
export default function SnowEffect() {
  const flakesConfig = useMemo<FlakeConfig[]>(() => {
    const configs: FlakeConfig[] = [];
    for (let i = 0; i < SNOW_FLAKES_COUNT; i++) {
      // ✅ Boyuta göre derinlik hesaplama (Büyük olanlar kameraya yakındır)
      const size = Math.random() * (MAX_SIZE - MIN_SIZE) + MIN_SIZE;

      // Yakındakiler (büyükler) daha hızlı düşer (örn: 6sn), uzaktakiler daha yavaş (örn: 15sn)
      const sizeRatio = (size - MIN_SIZE) / (MAX_SIZE - MIN_SIZE); // 0 ile 1 arası
      const duration = 15000 - sizeRatio * 9000;

      configs.push({
        id: i,
        xPosition: Math.random() * SCREEN_W,
        size: size,
        // Yakındakiler daha net, uzaktakiler daha silik
        opacity: sizeRatio * 0.5 + 0.3,
        duration: duration,
        delay: Math.random() * 8000, // Ekrana kademeli girmeleri için
        // Rüzgar salınımı: 15px ile 45px arası sağa sola kayma
        swayAmount: Math.random() * 30 + 15,
        // Salınım hızı: 2sn ile 4sn arası
        swayDuration: Math.random() * 2000 + 2000,
      });
    }
    return configs;
  }, []);

  return (
    <View style={styles.container} pointerEvents="none">
      {flakesConfig.map((config) => (
        <Snowflake key={config.id} config={config} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1, // Arka planın üstünde, içeriğin altında
    overflow: "hidden", // Ekran dışına taşan karları gizle
  },
  flake: {
    position: "absolute",
    top: 0,
    backgroundColor: "white",
    // Gerçekçi bir ışık / parlama efekti
    shadowColor: "#FFFFFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 4,
    elevation: 3,
  },
});
