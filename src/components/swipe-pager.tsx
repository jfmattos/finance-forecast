import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, Platform, type StyleProp, type ViewStyle } from 'react-native';

/** How far the finger must travel, or how fast, to turn the page */
const DISTANCE = 60;
const VELOCITY = 0.4;
/** How far the new page slides in from */
const SLIDE = 48;
const useNativeDriver = Platform.OS !== 'web';

/**
 * Turns pages with a horizontal swipe, next to the arrow buttons that do the same: swiping left
 * goes to the next page, right to the previous one. Vertical scrolling inside keeps working,
 * because only a clearly horizontal drag is taken. Leave `onPrevious` or `onNext` out at an end.
 * When `page` changes the content slides in from the side it came from, so pages must sort in
 * order: a number, or a date string such as `2026-12`.
 */
export function SwipePager({
  page,
  onPrevious,
  onNext,
  style,
  children,
}: {
  page: string | number;
  onPrevious?: () => void;
  onNext?: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [offset] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => new Animated.Value(1));
  // Rebuilt only when the callbacks change, which (with the React Compiler keeping them stable)
  // happens when the page does, after the gesture has ended
  const responder = useMemo(() => {
    const settle = () => Animated.spring(offset, { toValue: 0, useNativeDriver, bounciness: 4 }).start();
    return PanResponder.create({
      // Capture, so a drag that starts on a button or a row still turns the page
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => offset.setValue(g.dx * 0.4),
      onPanResponderRelease: (_, g) => {
        if ((g.dx < -DISTANCE || g.vx < -VELOCITY) && onNext) onNext();
        else if ((g.dx > DISTANCE || g.vx > VELOCITY) && onPrevious) onPrevious();
        else settle();
      },
      onPanResponderTerminate: settle,
    });
  }, [offset, onPrevious, onNext]);

  // A new page: slide in from the side it came from. The arrows turn pages too, so this runs
  // on every page change, not only after a swipe
  const shown = useRef(page);
  useEffect(() => {
    if (shown.current === page) return;
    const forward = page > shown.current;
    shown.current = page;
    offset.setValue((forward ? 1 : -1) * SLIDE);
    opacity.setValue(0.3);
    Animated.parallel([
      Animated.spring(offset, { toValue: 0, useNativeDriver, bounciness: 0, speed: 18 }),
      Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver }),
    ]).start();
  }, [page, offset, opacity]);

  return (
    <Animated.View {...responder.panHandlers} style={[style, { opacity, transform: [{ translateX: offset }] }]}>
      {children}
    </Animated.View>
  );
}
