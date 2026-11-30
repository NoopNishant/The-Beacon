import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface DrawerMotionProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export const DrawerMotion: React.FC<DrawerMotionProps> = ({
  open,
  onClose,
  children,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 backdrop-blur-xs"
            style={{ backgroundColor: 'rgba(36, 30, 27, 0.18)' }}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{
              type: 'spring',
              stiffness: 320,
              damping: 32,
              mass: 0.9,
            }}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-border-subtle bg-surface-elevated shadow-2xl"
          >
            {children}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
