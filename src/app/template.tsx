"use client";
import { motion } from "motion/react";

// Every page fades and lifts in on navigation. The filter and transform are cleared afterwards:
// left in place they trap fixed overlays (like the photo viewer) underneath the site header.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none", transform: "none" } }} transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}
