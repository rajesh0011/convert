import React, { createContext, useCallback, useContext, useState } from 'react';
import Toast from 'react-bootstrap/Toast';
import ToastContainer from 'react-bootstrap/ToastContainer';
import { uid } from '../../utils/fileUtils';

const ToastContext = createContext(() => {});

const ICONS = { success: '✓', danger: '!', warning: '!', info: 'i' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, variant = 'success') => {
    setToasts((prev) => [...prev.slice(-3), { id: uid(), message, variant }]);
  }, []);

  const dismiss = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <ToastContainer position="bottom-end" className="p-3 position-fixed toast-stack">
        {toasts.map((t) => (
          <Toast
            key={t.id}
            onClose={() => dismiss(t.id)}
            delay={3500}
            autohide
            className={`app-toast app-toast-${t.variant}`}
          >
            <Toast.Body className="d-flex align-items-center gap-2">
              <span className="app-toast-icon">{ICONS[t.variant] || 'i'}</span>
              <span className="flex-grow-1">{t.message}</span>
              <button
                type="button"
                className="btn-close btn-sm"
                aria-label="Close"
                onClick={() => dismiss(t.id)}
              />
            </Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
