export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="ambient-mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Top-left emerald sage glowing orb */}
      <div
        className="animate-orb-slow absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full opacity-65 blur-3xl sm:h-[520px] sm:w-[520px]"
        style={{ backgroundColor: "#A3C9B8" }}
      />

      {/* Top-right soft warm gold glowing orb */}
      <div
        className="animate-orb-reverse absolute -right-20 top-12 h-[380px] w-[380px] rounded-full opacity-75 blur-3xl sm:h-[480px] sm:w-[480px]"
        style={{ backgroundColor: "#E8D5B5" }}
      />

      {/* Center behind AI chat viewport: soft emerald & gold luminosity */}
      <div
        className="animate-orb-slow absolute left-1/2 top-[42%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-45 blur-3xl sm:h-[560px] sm:w-[560px]"
        style={{ backgroundColor: "#A3C9B8" }}
      />

      {/* Bottom-left warm gold orb */}
      <div
        className="animate-orb-reverse absolute -bottom-24 left-[12%] h-[360px] w-[360px] rounded-full opacity-65 blur-3xl sm:h-[460px] sm:w-[460px]"
        style={{ backgroundColor: "#E8D5B5" }}
      />

      {/* Bottom-right soft emerald orb */}
      <div
        className="animate-orb-slow absolute -bottom-28 right-[8%] h-[340px] w-[340px] rounded-full opacity-50 blur-3xl sm:h-[440px] sm:w-[440px]"
        style={{ backgroundColor: "#A3C9B8" }}
      />
    </div>
  );
}

