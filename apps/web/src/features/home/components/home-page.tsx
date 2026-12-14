import { m } from "../../../paraglide/messages.js";

export const HomePage = () => (
  <section className="flex flex-col items-center gap-[18px] pt-8 text-center sm:pt-[72px]">
    <h2 className="max-w-[520px] font-display text-[48px] leading-[46px] text-balance sm:text-[76px] sm:leading-[72px]">
      {m.home_title()}
      <span className="text-brand">.</span>
    </h2>
    <p className="max-w-[560px] text-lg leading-7 text-pretty text-muted-foreground">
      {m.home_lead()}
    </p>
  </section>
);
