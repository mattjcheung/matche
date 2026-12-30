"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";
import styles from "./Dialog.module.css";

/** Modal dialog. Render it only while open; it calls `onClose` on Esc or ×. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby={id} className={styles.dialog} onClose={onClose}>
      <div className={styles.head}>
        <h2 id={id} className={styles.title}>
          {title}
        </h2>
        <button type="button" aria-label="Close" className={styles.close} onClick={onClose}>
          <Icon name="x" size={20} strokeWidth={2} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
