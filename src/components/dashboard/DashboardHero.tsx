"use client";

export function DashboardHero() {
  return (
    <section className="pb-6">
      <div className="relative h-[300px] w-full overflow-visible rounded-[18px] border border-white/10 bg-[radial-gradient(circle_at_50%_18%,rgba(96,165,250,0.16),transparent_34%),linear-gradient(180deg,#101827_0%,#0a0f18_100%)] shadow-[0_30px_80px_rgba(0,0,0,0.32)] md:h-[380px]">
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.02),transparent_18%,transparent_82%,rgba(255,255,255,0.02))]" />
        <div className="absolute inset-x-8 bottom-[66px] z-[1] md:inset-x-12 md:bottom-[78px]">
          <div className="h-px bg-[linear-gradient(90deg,transparent,rgba(191,219,254,0.75)_18%,rgba(224,242,254,0.92)_50%,rgba(191,219,254,0.75)_82%,transparent)]" />
          <div className="mx-auto mt-1 h-4 w-[58%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(148,163,184,0.26),transparent_72%)] blur-sm" />
        </div>
        <img
          src="/hero.png"
          alt=""
          className="pointer-events-none absolute bottom-[-14px] left-1/2 z-[2] w-[94%] max-w-none -translate-x-1/2 object-contain drop-shadow-[0_26px_40px_rgba(8,15,28,0.42)] md:bottom-[-18px] md:w-[90%]"
        />
      </div>
    </section>
  );
}
