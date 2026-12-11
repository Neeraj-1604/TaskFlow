import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertIcon, CheckIcon, InfoIcon, XIcon } from '../components/Icons.jsx';

const ToastContext = createContext(null);
const AUTO_DISMISS_MS = 3500;

const ICONS = {
    success: CheckIcon,
    error: AlertIcon,
    info: InfoIcon,
};

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const counter = useRef(0);

    const dismiss = useCallback((id) => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
    }, []);

    const toast = useCallback(
        (message, tone = 'success') => {
            counter.current += 1;
            const id = counter.current;
            setToasts((current) => [...current.slice(-2), { id, message, tone }]);
            window.setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
        },
        [dismiss]
    );

    const value = useMemo(() => toast, [toast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="toast-viewport" role="status" aria-live="polite">
                {toasts.map((item) => {
                    const Icon = ICONS[item.tone] || InfoIcon;
                    return (
                        <div
                            key={item.id}
                            className={`toast toast-${item.tone}`}
                            style={{ '--toast-life': `${AUTO_DISMISS_MS}ms` }}
                        >
                            <span className="toast-icon">
                                <Icon size={16} />
                            </span>
                            <span className="toast-message">{item.message}</span>
                            <button
                                type="button"
                                className="toast-close"
                                onClick={() => dismiss(item.id)}
                                aria-label="Dismiss notification"
                            >
                                <XIcon size={14} />
                            </button>
                            <span className="toast-timer" aria-hidden="true" />
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) throw new Error('useToast must be used inside <ToastProvider>');
    return context;
};
