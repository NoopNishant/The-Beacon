import React from 'react';
import { motion } from 'framer-motion';

interface BeaconPulseLoaderProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const BeaconPulseLoader: React.FC<BeaconPulseLoaderProps> = ({
  label = 'Illuminating notes…',
  size = 'md',
}) => {
  const dim = size === 'sm' ? 36 : size === 'lg' ? 76 : 56;
  const core = size === 'sm' ? 8 : size === 'lg' ? 14 : 11;

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-6">
      <div
        className="relative flex items-center justify-center"
        style={{ width: dim, height: dim }}
      >
        {[0, 1, 2].map((ring) => (
          <motion.span
            key={ring}
            className="absolute rounded-full border border-beacon-accent"
            style={{ width: core, height: core }}
            initial={{ scale: 1, opacity: 0.75 }}
            animate={{
              scale: [1, dim / core],
              opacity: [0.72, 0],
            }}
            transition={{
              duration: 1.8,
              ease: 'easeOut',
              repeat: Infinity,
              delay: ring * 0.55,
            }}
          />
        ))}
        <span
          className="relative z-10 rounded-full bg-beacon-accent shadow-sm"
          style={{ width: core, height: core }}
        />
      </div>
      {label && (
        <span className="font-mono text-xs tracking-wide text-ink-muted">
          {label}
        </span>
      )}
    </div>
  );
};
