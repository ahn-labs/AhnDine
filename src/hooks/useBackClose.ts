import { useEffect, useRef } from 'react';

/**
 * 모달/팝업이 열렸을 때 브라우저·모바일 뒤로가기(popstate) 및 ESC 키로 닫히도록 처리합니다.
 */
export function useBackClose(isOpen: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    let closedByPopState = false;
    const modalToken = `ahndine-modal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    window.history.pushState({ ...(window.history.state ?? {}), ahndineModal: modalToken }, '');

    const handlePopState = () => {
      closedByPopState = true;
      onCloseRef.current();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
      if (!closedByPopState && window.history.state?.ahndineModal === modalToken) {
        window.history.back();
      }
    };
  }, [isOpen]);
}
