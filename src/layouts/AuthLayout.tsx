import React from 'react'
import { Outlet } from 'react-router-dom'
import { motion } from 'framer-motion'

export const AuthLayout = () => {
  return (
    <div className="relative min-h-screen w-full flex justify-center items-center overflow-hidden select-none bg-[#09090b] text-zinc-100 font-['Inter',system-ui,sans-serif]">
      {/* Background: subtle dot grid */}
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />
      {/* Background: ambient radial glow — slow breathing pulse */}
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0.7] }}
        transition={{ duration: 3, ease: 'easeOut', times: [0, 0.4, 1] }}
        style={{
          background: 'radial-gradient(ellipse 60% 50% at 50% 40%, rgba(99,102,241,0.06) 0%, transparent 70%)',
        }}
      />

      {/* Content */}
      <motion.div
        className="relative z-10 w-full max-w-[440px] px-5 sm:px-6 py-8 flex flex-col items-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Brand */}
        <header className="flex flex-col items-center gap-3.5 mb-10">
          <motion.div
            className="relative w-7 h-7 rounded-full border-[1.5px] border-zinc-100 flex items-center justify-center shadow-[0_0_10px_rgba(99,102,241,0.25)]"
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.3 }}
          >
            {/* Pulse ring on mount */}
            <motion.div
              className="absolute inset-0 rounded-full border-[1.5px] border-indigo-500"
              initial={{ scale: 1, opacity: 0.6 }}
              animate={{ scale: 2.5, opacity: 0 }}
              transition={{ duration: 1.2, delay: 0.6, ease: 'easeOut' }}
            />
            <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
          </motion.div>
          <motion.h1
            className="font-['Space_Grotesk',system-ui,sans-serif] text-[15px] font-medium tracking-[0.22em] text-zinc-100 uppercase select-none"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            PROMANAGE
          </motion.h1>
        </header>

        <Outlet />

        {/* Trust badges */}
        <motion.p
          className="mt-10 text-[11px] tracking-wider text-zinc-600 font-['JetBrains_Mono',ui-monospace,monospace]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.7 }}
        >
          TLS 1.3 · ISO 27001 · SOC2
        </motion.p>
      </motion.div>
    </div>
  )
}
