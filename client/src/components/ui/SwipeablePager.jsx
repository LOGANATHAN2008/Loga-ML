import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

const IGNORE_TAG_NAMES = new Set([
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'OPTION',
  'CANVAS',
  'AUDIO',
  'VIDEO',
]);

function isHorizontallyScrollableAncestor(el, boundaryEl) {
  let node = el;
  while (node && node !== boundaryEl && node !== document.body) {
    if (node instanceof HTMLElement) {
      const style = window.getComputedStyle(node);
      const ovX = style.overflowX;
      if (
        (ovX === 'auto' || ovX === 'scroll') &&
        node.scrollWidth > node.clientWidth + 4
      ) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

function shouldBlockGestureStart(target, boundaryEl, pointerType) {
  if (!(target instanceof Element)) return false;
  if (target.closest('[data-no-swipe="true"], [role="dialog"], .recharts-wrapper')) {
    return true;
  }
  const tag = target.tagName;
  if (IGNORE_TAG_NAMES.has(tag)) return true;
  if (target.closest('button, a, label, [contenteditable="true"], [role="slider"]')) {
    // Allow finger swiping starting on passive cards/links slightly differently:
    // for mouse drag, don't hijack clicks on buttons/links/labels
    if (pointerType === 'mouse') return true;
    // For touch, buttons inside cards shouldn't block unless inside scrollable bar
  }
  if (isHorizontallyScrollableAncestor(target, boundaryEl)) {
    return true;
  }
  return false;
}

function applyRubberBand(delta, maxPull = 92) {
  const sign = delta < 0 ? -1 : 1;
  const abs = Math.abs(delta);
  return sign * (1 - 1 / (1 + abs / 180)) * maxPull;
}

function PeekPageCard({ item, direction }) {
  if (!item) return null;
  const Icon = item.icon;
  return (
    <div className="h-full w-full px-1 sm:px-2">
      <div className="h-full min-h-[360px] rounded-3xl border border-amber-200/80 bg-white/95 p-6 shadow-xl backdrop-blur-md flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
            {direction === 'prev' && <ChevronLeft size={12} />}
            <span>{direction === 'prev' ? 'Previous' : 'Next'} Page</span>
            {direction === 'next' && <ChevronRight size={12} />}
          </span>
          {item.group && (
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600">
              {item.group}
            </span>
          )}
        </div>

        <div className="my-auto py-8 flex flex-col items-center text-center space-y-3.5">
          {Icon && (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-300/70 bg-gradient-to-br from-[#0B1B3F] via-[#1E3A8A] to-[#2563EB] text-amber-300 shadow-lg">
              <Icon size={28} />
            </div>
          )}
          <div>
            <h2 className="font-heading text-xl font-bold text-slate-900">{item.label}</h2>
            {item.subtitle && (
              <p className="mt-1 max-w-xs text-xs text-slate-500 leading-relaxed">
                {item.subtitle}
              </p>
            )}
          </div>
          <div className="w-full max-w-xs space-y-2 pt-3 opacity-60" aria-hidden="true">
            <div className="h-3 w-3/4 mx-auto rounded-full bg-blue-100" />
            <div className="h-16 w-full rounded-2xl border border-blue-100 bg-slate-50" />
            <div className="h-12 w-full rounded-2xl border border-blue-100 bg-slate-50" />
          </div>
        </div>

        <div className="text-center text-[11px] font-medium text-slate-400">
          Release to open <strong className="text-blue-700">{item.label}</strong>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive iPhone-style spring swipe & drag pager.
 * Supports touch dragging, mouse cursor dragging, and two-finger trackpad swipes.
 */
export default function SwipeablePager({
  items = [],
  currentIndex = 0,
  onSelectIndex,
  onDragProgress,
  disabled = false,
  className = '',
  children,
}) {
  const containerRef = useRef(null);
  const trackRef = useRef(null);
  const rafRef = useRef(null);
  const springStateRef = useRef({
    x: 0,
    v: 0,
    target: 0,
    pendingIndex: null,
  });

  const dragRef = useRef({
    active: false,
    locked: false,
    pointerId: null,
    pointerType: 'touch',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    vx: 0,
  });

  const wheelRef = useRef({
    offset: 0,
    vx: 0,
    lastEventTime: 0,
    timerId: null,
    active: false,
  });

  const [isDraggingUi, setIsDraggingUi] = useState(false);

  const prevItem = currentIndex > 0 ? items[currentIndex - 1] : null;
  const nextItem =
    currentIndex >= 0 && currentIndex < items.length - 1 ? items[currentIndex + 1] : null;

  const stopAnimation = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const applyTrackTransform = useCallback(
    (xPx) => {
      const track = trackRef.current;
      const box = containerRef.current;
      if (track) {
        track.style.transform = `translate3d(${xPx}px, 0, 0)`;
      }
      if (box && onDragProgress) {
        const w = box.clientWidth || 360;
        const progress = Math.max(-1, Math.min(1, -xPx / w));
        onDragProgress(progress);
      }
    },
    [onDragProgress]
  );

  const animateSpringTo = useCallback(
    (targetX, initialVelocity = 0, pendingIdx = null) => {
      stopAnimation();

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (reduced) {
        springStateRef.current.x = 0;
        springStateRef.current.v = 0;
        applyTrackTransform(0);
        setIsDraggingUi(false);
        if (pendingIdx !== null && pendingIdx !== currentIndex) {
          onSelectIndex?.(pendingIdx);
        }
        return;
      }

      springStateRef.current.target = targetX;
      springStateRef.current.v = initialVelocity;
      springStateRef.current.pendingIndex = pendingIdx;

      const stiffness = 310;
      const damping = 28;
      const mass = 0.85;
      let lastTs = performance.now();

      const step = (now) => {
        const dt = Math.min(0.032, Math.max(0.004, (now - lastTs) / 1000));
        lastTs = now;

        const st = springStateRef.current;
        const displacement = st.x - st.target;
        const springForce = -stiffness * displacement;
        const dampingForce = -damping * st.v;
        const accel = (springForce + dampingForce) / mass;

        st.v += accel * dt;
        st.x += st.v * dt;

        applyTrackTransform(st.x);

        // Once close enough to off-screen target during commit, switch tab & spring in from opposite edge
        if (st.pendingIndex !== null && Math.abs(st.x - st.target) < 42) {
          const nextIdx = st.pendingIndex;
          const boxWidth = containerRef.current?.clientWidth || 360;
          const goingNext = nextIdx > currentIndex;
          st.pendingIndex = null;
          onSelectIndex?.(nextIdx);
          // Place incoming page slightly off-edge and let spring settle softly to 0
          st.x = goingNext ? boxWidth * 0.28 : -boxWidth * 0.28;
          st.v = goingNext ? -420 : 420;
          st.target = 0;
          applyTrackTransform(st.x);
          rafRef.current = requestAnimationFrame(step);
          return;
        }

        if (Math.abs(st.x - st.target) < 0.75 && Math.abs(st.v) < 8) {
          st.x = st.target;
          st.v = 0;
          applyTrackTransform(st.target);
          setIsDraggingUi(false);
          rafRef.current = null;
          return;
        }

        rafRef.current = requestAnimationFrame(step);
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [applyTrackTransform, currentIndex, onSelectIndex, stopAnimation]
  );

  const settleSwipe = useCallback(
    (offsetPx, velocityPxPerSec) => {
      const box = containerRef.current;
      const width = box?.clientWidth || 360;
      const distRatio = Math.abs(offsetPx) / width;
      const fastFlick = Math.abs(velocityPxPerSec) > 420;
      const enoughDistance = distRatio > 0.22;

      const wantsPrev = offsetPx > 0 && (enoughDistance || (fastFlick && velocityPxPerSec > 0));
      const wantsNext = offsetPx < 0 && (enoughDistance || (fastFlick && velocityPxPerSec < 0));

      if (wantsPrev && prevItem) {
        animateSpringTo(width, velocityPxPerSec, currentIndex - 1);
      } else if (wantsNext && nextItem) {
        animateSpringTo(-width, velocityPxPerSec, currentIndex + 1);
      } else {
        animateSpringTo(0, velocityPxPerSec, null);
      }
    },
    [animateSpringTo, currentIndex, nextItem, prevItem]
  );

  useEffect(() => {
    return () => {
      stopAnimation();
      if (wheelRef.current.timerId) {
        window.clearTimeout(wheelRef.current.timerId);
      }
    };
  }, [stopAnimation]);

  // Reset transform whenever currentIndex changes externally (e.g. clicking a nav button)
  useEffect(() => {
    if (!dragRef.current.active && !rafRef.current) {
      springStateRef.current.x = 0;
      applyTrackTransform(0);
    }
  }, [currentIndex, applyTrackTransform]);

  useEffect(() => {
    if (disabled) return undefined;

    const onPointerMove = (e) => {
      const d = dragRef.current;
      if (!d.active || e.pointerId !== d.pointerId) return;

      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;

      if (!d.locked) {
        if (Math.hypot(dx, dy) < 10) return;
        // Require intentional horizontal swipe (don't hijack vertical scroll!)
        if (Math.abs(dx) <= Math.abs(dy) * 1.25) {
          d.active = false;
          d.pointerId = null;
          return;
        }
        d.locked = true;
        stopAnimation();
        setIsDraggingUi(true);
      }

      if (d.pointerType === 'mouse') {
        e.preventDefault();
      }

      const now = performance.now();
      const dt = Math.max(4, now - d.lastTime);
      const instantV = ((e.clientX - d.lastX) / dt) * 1000;
      d.vx = d.vx * 0.45 + instantV * 0.55;
      d.lastX = e.clientX;
      d.lastTime = now;

      let effectiveX = dx;
      if ((effectiveX > 0 && !prevItem) || (effectiveX < 0 && !nextItem)) {
        effectiveX = applyRubberBand(effectiveX);
      }
      springStateRef.current.x = effectiveX;
      applyTrackTransform(effectiveX);
    };

    const finishPointer = (e) => {
      const d = dragRef.current;
      if (!d.active || (e && e.pointerId !== d.pointerId)) return;
      const wasLocked = d.locked;
      const finalX = springStateRef.current.x;
      const finalVx = d.vx;

      d.active = false;
      d.locked = false;
      d.pointerId = null;

      if (wasLocked) {
        settleSwipe(finalX, finalVx);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', finishPointer);
    window.addEventListener('pointercancel', finishPointer);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishPointer);
      window.removeEventListener('pointercancel', finishPointer);
    };
  }, [applyTrackTransform, disabled, nextItem, prevItem, settleSwipe, stopAnimation]);

  const handlePointerDown = (e) => {
    if (disabled || items.length < 2) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (shouldBlockGestureStart(e.target, containerRef.current, e.pointerType)) return;

    dragRef.current = {
      active: true,
      locked: false,
      pointerId: e.pointerId,
      pointerType: e.pointerType || 'touch',
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      vx: 0,
    };
  };

  // Trackpad two-finger horizontal swipe with spring momentum
  const handleWheel = (e) => {
    if (disabled || items.length < 2) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.45 || Math.abs(e.deltaX) < 3) return;
    if (shouldBlockGestureStart(e.target, containerRef.current, 'mouse')) return;

    stopAnimation();
    const w = wheelRef.current;
    const now = performance.now();
    const dt = Math.max(8, now - (w.lastEventTime || now - 16));
    w.lastEventTime = now;

    if (!w.active) {
      w.active = true;
      w.offset = springStateRef.current.x;
      setIsDraggingUi(true);
    }

    let nextOffset = w.offset - e.deltaX * 0.9;
    if ((nextOffset > 0 && !prevItem) || (nextOffset < 0 && !nextItem)) {
      nextOffset = applyRubberBand(nextOffset);
    }

    const boxWidth = containerRef.current?.clientWidth || 360;
    nextOffset = Math.max(-boxWidth, Math.min(boxWidth, nextOffset));
    w.vx = (-e.deltaX / dt) * 1000;
    w.offset = nextOffset;

    springStateRef.current.x = nextOffset;
    applyTrackTransform(nextOffset);

    if (w.timerId) window.clearTimeout(w.timerId);
    w.timerId = window.setTimeout(() => {
      const committedX = w.offset;
      const committedVx = w.vx;
      w.active = false;
      w.offset = 0;
      w.vx = 0;
      settleSwipe(committedX, committedVx);
    }, 130);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onWheel={handleWheel}
      style={{ touchAction: 'pan-y' }}
      className={`relative w-full min-w-0 overflow-x-clip ${
        isDraggingUi ? 'select-none cursor-grabbing' : 'md:cursor-grab'
      } ${className}`}
    >
      <div
        ref={trackRef}
        className="relative w-full min-w-0 will-change-transform"
        style={{ transform: 'translate3d(0px, 0, 0)' }}
      >
        {/* Previous page live peek sheet */}
        {isDraggingUi && prevItem && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-full w-full"
          >
            <PeekPageCard item={prevItem} direction="prev" />
          </div>
        )}

        {/* Active interactive page */}
        <div className="w-full min-w-0">{children}</div>

        {/* Next page live peek sheet */}
        {isDraggingUi && nextItem && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-full w-full"
          >
            <PeekPageCard item={nextItem} direction="next" />
          </div>
        )}
      </div>
    </div>
  );
}
