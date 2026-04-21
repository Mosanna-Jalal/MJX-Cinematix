import { motion } from "framer-motion";

export function BollywoodBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 paisley-bg opacity-45" />

      <motion.div
        className="absolute -top-28 -left-20 h-72 w-72 rounded-full"
        style={{
          background:
            "radial-gradient(circle at 30% 30%, rgba(245,197,24,0.35), rgba(245,197,24,0.03) 70%, transparent 75%)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 70, repeat: Infinity, ease: "linear" }}
      />

      <motion.div
        className="absolute -bottom-24 -right-20 h-96 w-96 rounded-full"
        style={{
          background:
            "radial-gradient(circle at 60% 40%, rgba(255,153,51,0.28), rgba(139,30,63,0.04) 70%, transparent 78%)",
        }}
        animate={{ rotate: -360 }}
        transition={{ duration: 90, repeat: Infinity, ease: "linear" }}
      />

      <div className="absolute top-8 left-1/2 -translate-x-1/2 w-[80%] h-20 shimmer opacity-50" />
    </div>
  );
}
