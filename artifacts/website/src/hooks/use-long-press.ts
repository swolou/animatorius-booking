import { useCallback, useRef } from "react";

export function useLongPress(onLongPress: () => void, ms: number = 800) {
  const timerRef = useRef<number | null>(null);

  const startPress = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      // Only trigger on left click for mouse events
      if ("button" in e && e.button !== 0) return;
      
      timerRef.current = window.setTimeout(() => {
        onLongPress();
      }, ms);
    },
    [onLongPress, ms]
  );

  const endPress = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  return {
    onMouseDown: startPress,
    onMouseUp: endPress,
    onMouseLeave: endPress,
    onTouchStart: startPress,
    onTouchEnd: endPress,
  };
}
