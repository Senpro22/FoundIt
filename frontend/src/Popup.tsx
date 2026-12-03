import { useEffect, useRef, type ReactNode } from 'react';

type PopupProps = {
  judul: string;
  children: ReactNode;
  onClose: () => void;
  sibuk?: boolean;
};

export default function Popup({
  judul,
  children,
  onClose,
  sibuk = false,
}: PopupProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="popup-foundit"
      aria-label={judul}
      onCancel={(e) => {
        e.preventDefault();

        if (!sibuk) {
          onClose();
        }
      }}
    >
      <div className="popup-isi">
        <h2 className="popup-judul">{judul}</h2>
        {children}
      </div>
    </dialog>
  );
}