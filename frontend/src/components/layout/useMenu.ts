import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';

/**
 * A button that opens a menu. It closes with Esc, which gives the focus back, and with a click outside
 * the container.
 */
export function useMenu<Container extends HTMLElement>() {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<Container>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [isOpen]);

  const closeWithEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !isOpen) return;
    event.stopPropagation(); // One Esc closes one menu, not the one around it too.
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  return {
    isOpen,
    close: () => setIsOpen(false),
    menuId,
    container: { ref: containerRef, onKeyDown: closeWithEscape },
    button: {
      ref: buttonRef,
      type: 'button' as const,
      'aria-expanded': isOpen,
      'aria-controls': menuId,
      onClick: () => setIsOpen(!isOpen),
    },
  };
}
