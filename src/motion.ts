import { useEffect, useState } from "react";
import { AccessibilityInfo, Easing } from "react-native";

/** Same curves as pacific_web (--ease-out-expo / --ease-spring in globals.css). */
export const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_SPRING = Easing.bezier(0.3, 1.25, 0.4, 1);

/** Mirrors the web's prefers-reduced-motion handling. */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => alive && setReduce(v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}
