import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import {
  Animated,
  Dimensions,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { EASE_OUT_EXPO, useReduceMotion } from "../motion";
import { reportScroll } from "../scrollState";

/**
 * Native counterpart of pacific_web's ScrollReveal (data-aos).
 * Variants, delay, duration and stagger use the same names and defaults.
 */
export type RevealVariant =
  | "fade"
  | "fade-up"
  | "fade-down"
  | "fade-left"
  | "fade-right"
  | "zoom-in"
  | "zoom-out"
  | "blur-in";

const DISTANCE = 28;

type Viewport = { top: number; bottom: number };
type Ctx = { subscribe: (fn: () => void) => () => void; viewport: () => Viewport } | null;
const RevealContext = createContext<Ctx>(null);

/** ScrollView that tells every <Reveal> inside it when the user scrolls. */
export function RevealScrollView({ onScroll, onLayout, ...rest }: ScrollViewProps) {
  const listeners = useRef(new Set<() => void>());
  const box = useRef<React.ElementRef<typeof ScrollView> | null>(null);
  const viewport = useRef<Viewport>({ top: 0, bottom: Dimensions.get("window").height });
  const lastRun = useRef(0);

  const notify = useCallback(() => listeners.current.forEach((fn) => fn()), []);

  const ctx = useMemo<Ctx>(
    () => ({
      subscribe: (fn) => {
        listeners.current.add(fn);
        return () => listeners.current.delete(fn);
      },
      viewport: () => viewport.current,
    }),
    [],
  );

  return (
    <RevealContext.Provider value={ctx}>
      <ScrollView
        {...rest}
        ref={box}
        scrollEventThrottle={rest.scrollEventThrottle ?? 32}
        onLayout={(e) => {
          onLayout?.(e);
          box.current?.measureInWindow((_x: number, y: number, _w: number, h: number) => {
            if (h > 0) viewport.current = { top: y, bottom: y + h };
            notify();
          });
        }}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
          onScroll?.(e);
          reportScroll(e.nativeEvent.contentOffset.y);
          const now = Date.now();
          if (now - lastRun.current > 60) {
            lastRun.current = now;
            notify();
          }
        }}
        onMomentumScrollEnd={(e) => {
          rest.onMomentumScrollEnd?.(e);
          notify();
        }}
      />
    </RevealContext.Provider>
  );
}

type Props = {
  children: ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  /** Position in a list; multiplies `stagger` (like data-aos-stagger). */
  index?: number;
  stagger?: number;
  style?: StyleProp<ViewStyle>;
};

function startValues(variant: RevealVariant) {
  switch (variant) {
    case "fade-up":
      return { y: DISTANCE, x: 0, s: 1 };
    case "fade-down":
      return { y: -DISTANCE, x: 0, s: 1 };
    case "fade-left":
      return { y: 0, x: DISTANCE, s: 1 };
    case "fade-right":
      return { y: 0, x: -DISTANCE, s: 1 };
    case "zoom-in":
      return { y: 0, x: 0, s: 0.92 };
    case "zoom-out":
      return { y: 0, x: 0, s: 1.08 };
    case "blur-in":
      return { y: 10, x: 0, s: 0.97 };
    default:
      return { y: 0, x: 0, s: 1 };
  }
}

export function Reveal({
  children,
  variant = "fade-up",
  delay = 0,
  duration = 700,
  index = 0,
  stagger = 60,
  style,
}: Props) {
  const reduce = useReduceMotion();
  const ctx = useContext(RevealContext);
  const from = useMemo(() => startValues(variant), [variant]);
  const progress = useRef(new Animated.Value(0)).current;
  const played = useRef(false);
  const ref = useRef<React.ElementRef<typeof View>>(null);
  const totalDelay = delay + Math.min(index * stagger, 480);

  const play = useCallback(() => {
    if (played.current) return;
    played.current = true;
    Animated.timing(progress, {
      toValue: 1,
      duration,
      delay: totalDelay,
      easing: EASE_OUT_EXPO,
      useNativeDriver: true,
    }).start();
  }, [duration, progress, totalDelay]);

  const check = useCallback(() => {
    if (played.current) return;
    if (!ctx) return play();
    ref.current?.measureInWindow((_x: number, y: number, _w: number, h: number) => {
      const vp = ctx.viewport();
      // Same trigger as the web: reveal once ~12% of the element is inside the viewport.
      if (y + h * 0.12 < vp.bottom && y + h > vp.top) play();
    });
  }, [ctx, play]);

  useEffect(() => {
    if (!ctx) return;
    return ctx.subscribe(check);
  }, [ctx, check]);

  if (reduce) return <View style={style}>{children}</View>;

  return (
    <Animated.View
      ref={ref}
      collapsable={false}
      onLayout={() => setTimeout(check, 30)}
      style={[
        style,
        {
          opacity: progress,
          transform: [
            { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [from.x, 0] }) },
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [from.y, 0] }) },
            { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [from.s, 1] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
