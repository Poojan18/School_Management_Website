import { useRef } from "react";
import { motion, useInView } from "framer-motion";

// Reusable component — wraps any content with scroll-triggered fade+slide animation
// Usage: <Reveal> <YourComponent /> </Reveal>
// Props:
//   delay   — stagger delay in seconds (default 0)
//   y       — slide-from distance in px (default 32)
//   once    — only animate once (default true)

export default function Reveal({ children, delay = 0, y = 32, once = true, className = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once, margin: "-80px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{
        duration: 0.7,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
