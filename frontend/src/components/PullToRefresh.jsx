import React, { useRef, useState } from "react";
import { Loader2, ArrowDown } from "lucide-react";

/**
 * PullToRefresh — wraps content. Listens to touch on the document.
 * When user pulls down at scrollTop=0, shows indicator and triggers onRefresh.
 */
export const PullToRefresh = ({ onRefresh, children, testid = "ptr" }) => {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(null);
  const TRIGGER = 70;
  const MAX = 110;

  const isAtTop = () => (window.scrollY || document.documentElement.scrollTop || 0) <= 0;

  const onStart = (e) => {
    if (!isAtTop() || refreshing) { startY.current = null; return; }
    startY.current = e.touches[0].clientY;
  };
  const onMove = (e) => {
    if (startY.current == null) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy <= 0) { setPull(0); return; }
    // damped
    const v = Math.min(MAX, dy * 0.55);
    setPull(v);
  };
  const onEnd = async () => {
    if (startY.current == null) return;
    startY.current = null;
    if (pull >= TRIGGER) {
      setRefreshing(true);
      setPull(TRIGGER);
      try { await onRefresh?.(); } finally {
        setRefreshing(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
  };

  return (
    <div onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} data-testid={testid}>
      <div
        className="flex items-center justify-center text-[#D4AF37] overflow-hidden"
        style={{ height: `${pull}px`, transition: startY.current == null && !refreshing ? "height 0.25s ease" : "none" }}
      >
        {refreshing ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <ArrowDown
            size={18}
            style={{ transform: `rotate(${Math.min(180, (pull / TRIGGER) * 180)}deg)`, transition: "transform 0.1s linear" }}
          />
        )}
      </div>
      <div style={{ transform: `translateY(${pull * 0}px)` }}>{children}</div>
    </div>
  );
};

export default PullToRefresh;
