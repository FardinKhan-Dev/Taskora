import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';


export const Modal = ({ isOpen, onClose, children, title, size = 'lg' }) => {

    const modalRef = useRef(null);

    let maxWidthClass;
    switch (size) {
        case 'sm': maxWidthClass = 'max-w-md'; break;
        case 'md': maxWidthClass = 'max-w-xl'; break;
        case 'xl': maxWidthClass = 'max-w-4xl'; break;
        case '3xl': maxWidthClass = 'max-w-5xl'; break;
        case '4xl': maxWidthClass = 'max-w-6xl'; break;
        case 'lg':
        default: maxWidthClass = 'max-w-2xl'; break;
    }


    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';

            if (modalRef.current) {
                modalRef.current.focus();
            }

            const handleEscape = (event) => {
                if (event.key === 'Escape') {
                    onClose();
                }
            };

            document.addEventListener('keydown', handleEscape);
            return () => {
                document.body.style.overflow = 'unset';
                document.removeEventListener('keydown', handleEscape);
            }
        } else {
            document.body.style.overflow = 'unset';
        }

    }, [isOpen, onClose]);



    const dropIn = {
        hidden: { y: "-100vh", opacity: 0, scale: 0.8 },
        visible: {
            y: "0",
            opacity: 1,
            scale: 1,
            transition: {
                duration: 0.2,
                type: "spring",
                damping: 25,
                stiffness: 500,
            },
        },
        exit: { y: "100vh", opacity: 0, scale: 0.9 },
    };

    return (
        <AnimatePresence
            initial={false}
            mode="wait"
            onExitComplete={() => null}
        >
            {isOpen && (

                <motion.div
                    className="fixed inset-0 z-50 overflow-y-auto backdrop-blur-md bg-black/40 dark:bg-black/60 flex items-center justify-center p-4"
                    ref={modalRef} 
                    tabIndex="-1"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-title"
                    onClick={onClose}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                >
                    <motion.div
                        className={`w-full ${maxWidthClass} overflow-hidden`}
                        onClick={(e) => e.stopPropagation()}
                        variants={dropIn}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                    >
                        <div>
                            {children}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};