import React from 'react';
import { motion } from 'framer-motion';

/**
 * 3D isometric hand-drawn stack of books in warm pastel red, green, yellow, and beige.
 */
export const SketchBookStack3D: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  return (
    <div className={`perspective-stage ${className}`}>
      <motion.div
        animate={{
          y: [0, -5, 0],
          rotateX: [4, 8, 4],
          rotateY: [-6, -2, -6],
        }}
        whileHover={{
          scale: 1.07,
          rotateX: 12,
          rotateY: 10,
          transition: { type: 'spring', stiffness: 260, damping: 18 },
        }}
        transition={{
          duration: 5.2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className="cursor-pointer select-none"
      >
        <svg
          width="94"
          height="84"
          viewBox="0 0 110 98"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-sm"
        >
          {/* Bottom book — Pastel Sage Green */}
          <path
            d="M14 66 L58 52 L96 68 L52 84 Z"
            fill="rgb(var(--c-pastel-green))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M14 66 L52 84 L52 93 L14 75 Z"
            fill="rgb(var(--c-pastel-beige))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M52 84 L96 68 L96 77 L52 93 Z"
            fill="rgb(var(--c-pastel-green))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Middle book — Pastel Butter Yellow */}
          <path
            d="M18 46 L60 33 L94 48 L52 62 Z"
            fill="rgb(var(--c-pastel-yellow))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M18 46 L52 62 L52 71 L18 55 Z"
            fill="rgb(var(--c-pastel-beige))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M52 62 L94 48 L94 57 L52 71 Z"
            fill="rgb(var(--c-pastel-yellow))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Top book — Pastel Warm Red */}
          <path
            d="M22 25 L62 13 L92 27 L52 40 Z"
            fill="rgb(var(--c-pastel-red))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M22 25 L52 40 L52 48 L22 33 Z"
            fill="rgb(var(--c-pastel-beige))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M52 40 L92 27 L92 35 L52 48 Z"
            fill="rgb(var(--c-pastel-red))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Little bookmark ribbon */}
          <path
            d="M66 36 L66 53 L71 49 L76 53 L76 33"
            fill="rgb(var(--c-pastel-yellow))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </motion.div>
    </div>
  );
};

/**
 * 3D sketchy desk lamp / beacon casting a warm pastel glow (extra cozy in Night Mode).
 */
export const SketchDeskLamp3D: React.FC<{
  isNight?: boolean;
  className?: string;
}> = ({ isNight = false, className = '' }) => {
  return (
    <div className={`perspective-stage ${className}`}>
      <motion.div
        animate={{
          y: [0, -4, 0],
          rotateY: [-5, 5, -5],
          rotateZ: [-1.5, 1.5, -1.5],
        }}
        whileHover={{
          scale: 1.08,
          rotateY: 14,
          transition: { type: 'spring', stiffness: 260, damping: 18 },
        }}
        transition={{
          duration: 4.8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className="cursor-pointer select-none"
      >
        <svg
          width="88"
          height="88"
          viewBox="0 0 96 96"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Warm glow cone */}
          <motion.path
            d="M35 38 L10 82 L64 82 L50 38 Z"
            fill="rgb(var(--c-pastel-yellow))"
            animate={{ opacity: isNight ? [0.28, 0.44, 0.28] : [0.16, 0.26, 0.16] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Base */}
          <ellipse
            cx="62"
            cy="80"
            rx="18"
            ry="6.5"
            fill="rgb(var(--c-pastel-beige))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
          />
          {/* Arm */}
          <path
            d="M62 76 L72 46 L50 28"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="72"
            cy="46"
            r="3.5"
            fill="rgb(var(--c-pastel-green))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="1.8"
          />
          {/* Lamp Shade (Pastel Red) */}
          <path
            d="M38 22 L54 24 L56 40 L28 38 Z"
            fill="rgb(var(--c-pastel-red))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Bulb */}
          <circle
            cx="42"
            cy="40"
            r="5"
            fill="rgb(var(--c-pastel-yellow))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="1.6"
          />
        </svg>
      </motion.div>
    </div>
  );
};

/**
 * Floating 3D sketchy sticky note + pencil accent.
 */
export const SketchStickyNote3D: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  return (
    <div className={`perspective-stage ${className}`}>
      <motion.div
        animate={{
          y: [0, -6, 0],
          rotateX: [6, -4, 6],
          rotateY: [8, -6, 8],
        }}
        whileHover={{
          scale: 1.08,
          rotateZ: -6,
          transition: { type: 'spring', stiffness: 280, damping: 18 },
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className="cursor-pointer select-none"
      >
        <svg
          width="72"
          height="72"
          viewBox="0 0 84 84"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Sticky note shadow */}
          <path
            d="M17 19 L65 16 L68 62 L55 71 L14 68 Z"
            fill="rgb(var(--c-pastel-beige))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Sticky note body (Pastel Yellow) */}
          <path
            d="M14 14 L62 12 L65 56 L52 67 L12 64 Z"
            fill="rgb(var(--c-pastel-yellow))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Curled corner */}
          <path
            d="M52 67 L53 56 L65 56 Z"
            fill="rgb(var(--c-pastel-beige))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Sketchy lines */}
          <path
            d="M22 28 L52 27 M22 38 L48 37 M22 48 L42 47"
            stroke="rgb(var(--c-ink))"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Pastel green pin */}
          <circle
            cx="38"
            cy="14"
            r="4.5"
            fill="rgb(var(--c-pastel-green))"
            stroke="rgb(var(--c-ink))"
            strokeWidth="1.8"
          />
        </svg>
      </motion.div>
    </div>
  );
};
