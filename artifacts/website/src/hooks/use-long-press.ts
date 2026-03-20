import { useCallback, useRef } from "react";

export function useLongPress(onLongPress: () => void, ms: number = 800) {
  const timerRef = useRef<number | null>(null);
  const longPressTriggered = useRef(false);

  const startPress = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      if ("button" in e && e.button !== 0) return;
      longPressTriggered.current = false;
      timerRef.current = window.setTimeout(() => {
        longPressTriggered.current = true;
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

  const handleClick = useCallback((e: React.MouseEvent) => {
    if (longPressTriggered.current) {
      e.preventDefault();
      e.stopPropagation();
      longPressTriggered.current = false;
    }
  }, []);

  return {
    onMouseDown: startPress,
    onMouseUp: endPress,
    onMouseLeave: endPress,
    onTouchStart: startPress,
    onTouchEnd: endPress,
    onClick: handleClick,
  };
}
