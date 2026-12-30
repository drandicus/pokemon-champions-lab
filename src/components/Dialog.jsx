import { useEffect, useRef } from 'react';

/** Native <dialog>. Closes with Escape, the Close button or a click outside. */
export default function Dialog({ title, header, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d.open) d.showModal();
    // showModal() focuses the first control, which is Close, so move to the search box if there is one.
    d.querySelector('[data-focus]')?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <header>
        <div className="row">
          <h3>{title}</h3>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
        {header}
      </header>
      {children}
    </dialog>
  );
}
