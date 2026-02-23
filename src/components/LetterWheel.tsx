// src/components/LetterWheel.tsx
import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Dimensions,
  Easing,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useGameStore } from "../store/gameStore"; // Store import edildi

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type Props = {
  letters: string[];
  onWordFinal: (word: string) => void;
  minLen?: number;
  size?: number;
  onShuffle?: () => void;
};

type Pt = { x: number; y: number };

const dist = (a: Pt, b: Pt) =>
  Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));

function normAngle(a: number) {
  const twoPI = Math.PI * 2;
  let x = a % twoPI;
  if (x < 0) x += twoPI;
  return x;
}

function smallestAngleDiff(a: number, b: number) {
  const twoPI = Math.PI * 2;
  let d = Math.abs(a - b);
  if (d > Math.PI) d = twoPI - d;
  return d;
}

export default function LetterWheel({
  letters,
  onWordFinal,
  minLen = 3,
  size = SCREEN_WIDTH * 0.75,
  onShuffle,
}: Props) {
  const [active, setActive] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number[]>([]);
  const [touchPt, setTouchPt] = useState<Pt | null>(null);

  // ✅ Store'dan ses ayarını çekiyoruz
  const { soundEnabled } = useGameStore();

  // --- SES VE ANIMASYON REFLERİ ---
  const shuffleSoundRef = useRef<Audio.Sound | null>(null);
  const selectSoundRef = useRef<Audio.Sound | null>(null);
  const wheelRotation = useRef(new Animated.Value(0)).current;

  // Ses dosyalarını yükle
  useEffect(() => {
    async function setupSounds() {
      try {
        const { sound: shuffleSound } = await Audio.Sound.createAsync(
          require("../../assets/sounds/shuffle_click.mp3"),
        );
        shuffleSoundRef.current = shuffleSound;

        const { sound: selectSound } = await Audio.Sound.createAsync(
          require("../../assets/sounds/select_pop.mp3"),
        );
        selectSoundRef.current = selectSound;
      } catch (error) {
        console.log("Ses yükleme hatası (Build/Cihaz kontrolü):", error);
      }
    }
    setupSounds();

    return () => {
      shuffleSoundRef.current?.unloadAsync();
      selectSoundRef.current?.unloadAsync();
    };
  }, []);

  const playShuffleSound = async () => {
    // ✅ Ayar kapalıysa çalma
    if (!soundEnabled) return;
    try {
      if (shuffleSoundRef.current) {
        await shuffleSoundRef.current.replayAsync();
      }
    } catch (e) {}
  };

  const playSelectSound = async () => {
    // ✅ Ayar kapalıysa çalma
    if (!soundEnabled) return;
    try {
      if (selectSoundRef.current) {
        await selectSoundRef.current.replayAsync();
      }
    } catch (e) {}
  };

  // Shuffle tetiklendiğinde (Dönüş Animasyonu)
  useEffect(() => {
    wheelRotation.setValue(0);
    playShuffleSound();

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }

    Animated.timing(wheelRotation, {
      toValue: 1,
      duration: 800,
      easing: Easing.out(Easing.back(1.5)),
      useNativeDriver: true,
    }).start();
  }, [letters]);

  // --- INTERPOLATIONS ---
  const wheelRotate = wheelRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "720deg"],
  });

  const counterRotate = wheelRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "-720deg"],
  });

  // --- MANTIK REFLERİ ---
  const containerRef = useRef<View>(null);
  const layoutRef = useRef({ x: 0, y: 0 });
  const selectedRef = useRef<number[]>([]);
  const lastTouchRef = useRef<Pt | null>(null);
  const lastIdxRef = useRef<number>(-1);
  const lastAngleRef = useRef<number | null>(null);

  const center = { x: size / 2, y: size / 2 };
  const ringR = size * 0.35;
  const letterR = size * 0.11;
  const shuffleSize = size * 0.18;

  const ringBandInner = ringR - letterR * 0.95;
  const ringBandOuter = ringR + letterR * 1.15;
  const minMovePx = Math.max(6, size * 0.012);
  const hysteresisAngle = Math.max(
    (12 * Math.PI) / 180,
    (Math.PI * 2) / letters.length / 5,
  );

  const positions = useMemo(() => {
    const n = letters.length;
    const angle0 = -Math.PI / 2;
    return letters.map((_, i) => ({
      x: center.x + ringR * Math.cos(angle0 + (i * 2 * Math.PI) / n),
      y: center.y + ringR * Math.sin(angle0 + (i * 2 * Math.PI) / n),
    }));
  }, [letters.length, size, center.x, center.y, ringR]);

  const segmentCenters = useMemo(() => {
    const n = letters.length;
    const angle0 = -Math.PI / 2;
    const step = (Math.PI * 2) / n;
    return letters.map((_, i) => normAngle(angle0 + i * step));
  }, [letters.length]);

  const currentWord = useMemo(
    () => selectedIdx.map((i) => letters[i]).join(""),
    [selectedIdx, letters],
  );

  const getLocalTouchPoint = (pageX: number, pageY: number): Pt => ({
    x: pageX - layoutRef.current.x,
    y: pageY - layoutRef.current.y,
  });

  const pickIndexFromAngle = useCallback(
    (angle01: number) => {
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < segmentCenters.length; i++) {
        const d = smallestAngleDiff(angle01, segmentCenters[i]);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return { idx: best, delta: bestD };
    },
    [segmentCenters],
  );

  const tryPick = useCallback(
    (p: Pt) => {
      if (lastTouchRef.current) {
        const dMove = dist(p, lastTouchRef.current);
        if (dMove < minMovePx) return;
      }
      lastTouchRef.current = p;

      const r = dist(p, center);
      if (r < ringBandInner || r > ringBandOuter) return;

      const ang = normAngle(Math.atan2(p.y - center.y, p.x - center.x));
      const { idx: cand, delta } = pickIndexFromAngle(ang);

      if (lastAngleRef.current != null && lastIdxRef.current !== -1) {
        if (cand !== lastIdxRef.current) {
          const dFromLast = smallestAngleDiff(
            ang,
            segmentCenters[lastIdxRef.current],
          );
          if (delta > hysteresisAngle && dFromLast < hysteresisAngle) return;
        }
      }

      lastAngleRef.current = ang;
      const alreadyIn = selectedRef.current.includes(cand);
      const lastIdx = selectedRef.current[selectedRef.current.length - 1];
      const secondLastIdx = selectedRef.current[selectedRef.current.length - 2];

      if (!alreadyIn) {
        // --- HARF SEÇİM SESİ ---
        playSelectSound();

        selectedRef.current = [...selectedRef.current, cand];
        setSelectedIdx(selectedRef.current);
        lastIdxRef.current = cand;
        if (Platform.OS !== "web") {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
            () => {},
          );
        }
      } else if (cand === secondLastIdx && cand !== lastIdx) {
        selectedRef.current = selectedRef.current.slice(0, -1);
        setSelectedIdx(selectedRef.current);
        lastIdxRef.current =
          selectedRef.current[selectedRef.current.length - 1] ?? -1;
        if (Platform.OS !== "web") {
          Haptics.selectionAsync().catch(() => {});
        }
      }
    },
    [
      center,
      ringBandInner,
      ringBandOuter,
      minMovePx,
      pickIndexFromAngle,
      segmentCenters,
      hysteresisAngle,
      soundEnabled,
    ],
  );

  const resetGestureState = () => {
    lastTouchRef.current = null;
    lastIdxRef.current = -1;
    lastAngleRef.current = null;
  };

  const finalize = () => {
    if (currentWord.length >= minLen) onWordFinal(currentWord);
    setActive(false);
    setSelectedIdx([]);
    selectedRef.current = [];
    setTouchPt(null);
    resetGestureState();
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          containerRef.current?.measureInWindow((x, y) => {
            layoutRef.current = { x, y };
            const p = getLocalTouchPoint(
              evt.nativeEvent.pageX,
              evt.nativeEvent.pageY,
            );
            setActive(true);
            setTouchPt(p);
            resetGestureState();
            tryPick(p);
          });
        },
        onPanResponderMove: (evt) => {
          const p = getLocalTouchPoint(
            evt.nativeEvent.pageX,
            evt.nativeEvent.pageY,
          );
          setTouchPt(p);
          tryPick(p);
        },
        onPanResponderRelease: finalize,
        onPanResponderTerminate: finalize,
      }),
    [tryPick, currentWord, minLen],
  );

  const pathD = useMemo(() => {
    if (selectedIdx.length === 0) return "";
    const pts = selectedIdx.map((i) => positions[i]);
    let d = `M ${pts[0].x} ${pts[0].y}`;
    pts.slice(1).forEach((p) => (d += ` L ${p.x} ${p.y}`));
    if (touchPt) d += ` L ${touchPt.x} ${touchPt.y}`;
    return d;
  }, [selectedIdx, touchPt, positions]);

  return (
    <View style={[styles.mainContainer, { width: size }]}>
      <View
        style={[
          styles.wordBadge,
          active && styles.wordBadgeActive,
          {
            position: "absolute",
            top: -size * 0.25,
            alignSelf: "center",
            zIndex: 50,
          },
        ]}
      >
        <Text
          style={[styles.wordText, { fontSize: Math.max(size * 0.08, 16) }]}
        >
          {currentWord || " "}
        </Text>
      </View>

      <Animated.View
        ref={containerRef}
        collapsable={false}
        style={[
          styles.wheelContainer,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ rotate: wheelRotate }],
          },
        ]}
        {...panResponder.panHandlers}
      >
        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          {pathD ? (
            <Path
              d={pathD}
              stroke="#6C5CE7"
              strokeWidth={size * 0.045}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.6}
            />
          ) : null}
          {selectedIdx.map((idx, i) => (
            <Circle
              key={`dot-${i}`}
              cx={positions[idx].x}
              cy={positions[idx].y}
              r={size * 0.02}
              fill="#6C5CE7"
            />
          ))}
        </Svg>

        {letters.map((ch, i) => {
          const isSelected = selectedIdx.includes(i);
          return (
            <Animated.View
              key={`letter-${i}`}
              pointerEvents="none"
              style={[
                styles.letterCircle,
                {
                  left: positions[i].x - letterR,
                  top: positions[i].y - letterR,
                  width: letterR * 2,
                  height: letterR * 2,
                  borderRadius: letterR,
                  backgroundColor: isSelected ? "#6C5CE7" : "#FFFFFF",
                  transform: [
                    { scale: isSelected ? 1.15 : 1 },
                    { rotate: counterRotate },
                  ],
                },
              ]}
            >
              <Text
                style={[
                  styles.letterText,
                  { fontSize: size * 0.09 },
                  isSelected && { color: "#FFF" },
                ]}
              >
                {ch}
              </Text>
            </Animated.View>
          );
        })}

        <Animated.View
          style={[
            styles.shuffleContainer,
            {
              width: shuffleSize,
              height: shuffleSize,
              borderRadius: shuffleSize / 2,
              left: center.x - shuffleSize / 2,
              top: center.y - shuffleSize / 2,
              transform: [{ rotate: counterRotate }],
            },
          ]}
        >
          <Text
            onPress={onShuffle}
            style={[styles.shuffleIcon, { fontSize: shuffleSize * 0.45 }]}
          >
            ⇄
          </Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { alignItems: "center", overflow: "visible" },
  wordBadge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: "rgba(30, 41, 59, 0.95)",
    borderRadius: 20,
    opacity: 0,
    minWidth: 100,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    transform: [{ scale: 0.9 }],
  },
  wordBadgeActive: { opacity: 1, transform: [{ scale: 1 }] },
  wordText: {
    color: "#FFF",
    fontWeight: "900",
    letterSpacing: 3,
    textTransform: "uppercase",
  },
  wheelContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.98)",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 10,
    position: "relative",
    overflow: "visible",
    borderWidth: 1,
    borderColor: "rgba(108, 92, 231, 0.1)",
  },
  letterCircle: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
  },
  letterText: { fontWeight: "900", color: "#2D3436" },
  shuffleContainer: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#6C5CE7",
    zIndex: 10,
  },
  shuffleIcon: { color: "#6C5CE7", fontWeight: "bold", textAlign: "center" },
});
