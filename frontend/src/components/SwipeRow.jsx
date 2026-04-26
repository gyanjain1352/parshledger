import React, { useRef, useState } from "react";
import { Trash2, Pencil } from "lucide-react";

/**
 * SwipeRow — pointer-driven left/right reveal.
 * Left swipe -> Delete. Right swipe -> Edit.
 */
export const SwipeRow = ({ children, onDelete, onEdit, testid }) => {
  const [tx, setTx] = useState(0);
  const startX = useRef(null);
  const startY = useRef(null);
  const locked = useRef(false);
  const baseTx = useRef(0);
  const REVEAL = 88;
  const MAX = 110;

  const onPointerDown = (e) => {
    // only primary button or touch/pen
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    startX.current = e.clientX;
    startY.current = e.clientY;
    baseTx.current = tx;
    locked.current = false;
  };
  const onPointerMove = (e) => {
    if (startX.current == null) return;
    const dx = e.clientX - startX.current;
    const dy = e.clientY - startY.current;
    if (!locked.current) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dx) <= Math.abs(dy)) { startX.current = null; return; }
      locked.current = true;
    }
    e.preventDefault?.();
    let next = baseTx.current + dx;
    if (next > MAX) next = MAX;
    if (next < -MAX) next = -MAX;
    setTx(next);
  };
  const onPointerUp = (e) => {
    try { e.currentTarget.releasePointerCapture?.(e.pointerId); } catch {}
    if (!locked.current) { startX.current = null; return; }
    if (tx <= -REVEAL) setTx(-REVEAL);
    else if (tx >= REVEAL) setTx(REVEAL);
    else setTx(0);
    startX.current = null;
  };
  const reset = () => setTx(0);

  return (
    <div className="relative overflow-hidden rounded-2xl select-none" data-testid={testid}>
      {onEdit && (
        <button
          onClick={() => { onEdit(); reset(); }}
          aria-label="Edit"
          data-testid={testid ? `${testid}-edit` : "swipe-edit"}
          className="absolute left-0 top-0 bottom-0 w-[88px] flex items-center justify-center text-black"
          style={{ background: "linear-gradient(135deg,#F5D061,#D4AF37)" }}
        >
          <Pencil size={18} strokeWidth={1.8}/>
        </button>
      )}
      {onDelete && (
        <button
          onClick={() => { onDelete(); reset(); }}
          aria-label="Delete"
          data-testid={testid ? `${testid}-delete` : "swipe-delete"}
          className="absolute right-0 top-0 bottom-0 w-[88px] flex items-center justify-center text-white"
          style={{ background: "linear-gradient(135deg,#F87171,#7f1d1d)" }}
        >
          <Trash2 size={18} strokeWidth={1.8}/>
        </button>
      )}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          transform: `translateX(${tx}px)`,
          transition: startX.current == null ? "transform 0.25s cubic-bezier(0.2,0.8,0.2,1)" : "none",
          touchAction: "pan-y",
        }}
        className="relative"
      >
        {children}
      </div>
    </div>
  );
};

export default SwipeRow;
