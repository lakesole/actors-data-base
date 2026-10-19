import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./Button";
import styles from "./ConfirmDialog.module.css";

type ConfirmOptions = {
  title?: string;
  confirmLabel?: string;
  danger?: boolean;
};

type Request = ConfirmOptions & { message: string; resolve: (ok: boolean) => void };

const ConfirmContext = createContext<((message: string, options?: ConfirmOptions) => Promise<boolean>) | null>(null);

/** window.confirm 대신 쓰는 확인 창. 앱 최상단에 한 번 둔다. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const confirm = useCallback(
    (message: string, options: ConfirmOptions = {}) =>
      new Promise<boolean>((resolve) => setRequest({ message, resolve, ...options })),
    []
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (request && !dialog.open) dialog.showModal();
    if (!request && dialog.open) dialog.close();
  }, [request]);

  function finish(ok: boolean) {
    request?.resolve(ok);
    setRequest(null);
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="confirm-title"
        onCancel={(e) => { e.preventDefault(); finish(false); }}
        onClick={(e) => { if (e.target === e.currentTarget) finish(false); }}
      >
        {request && (
          <div className={styles.body}>
            <h2 id="confirm-title" className={styles.title}>{request.title ?? "확인"}</h2>
            <p className={styles.message}>{request.message}</p>
            <div className={styles.actions}>
              <Button variant="soft" onClick={() => finish(false)}>취소</Button>
              <Button variant={request.danger ? "danger" : "ink"} onClick={() => finish(true)} autoFocus>
                {request.confirmLabel ?? "확인"}
              </Button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("ConfirmProvider 안에서만 쓸 수 있습니다.");
  return ctx;
}
