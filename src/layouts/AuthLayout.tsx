import React from 'react'
import { Outlet } from 'react-router-dom'

export const AuthLayout = () => {
  return (
    <div className="relative min-h-screen w-full flex justify-center items-center overflow-hidden select-none bg-[#09090b] text-zinc-100 font-['Inter',system-ui,sans-serif]">
      {/* Background: subtle dot grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />
      {/* Background: ambient radial glow */}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse 60% 50% at 50% 40%, rgba(99,102,241,0.06) 0%, transparent 70%)',
        }}
      />

      {/* Content */}
      <div className="relative z-10 w-full max-w-[440px] px-5 sm:px-6 py-8 flex flex-col items-center">
        {/* Brand */}
        <header className="flex flex-col items-center gap-3.5 mb-10">
          <div className="w-7 h-7 rounded-full border-[1.5px] border-zinc-100 flex items-center justify-center shadow-[0_0_10px_rgba(99,102,241,0.25)]">
            <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
          </div>
          <h1 className="font-['Space_Grotesk',system-ui,sans-serif] text-[15px] font-medium tracking-[0.22em] text-zinc-100 uppercase select-none">
            PROMANAGE
          </h1>
        </header>

        <Outlet />

        {/* Trust badges */}
        <p className="mt-10 text-[11px] tracking-wider text-zinc-600 font-['JetBrains_Mono',ui-monospace,monospace]">
          TLS 1.3 · ISO 27001 · SOC2
        </p>
      </div>
    </div>
  )
}
