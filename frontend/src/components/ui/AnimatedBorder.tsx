import type { PropsWithChildren } from "react";

import clsx from "clsx";

export default function AnimatedBorder({
  children,
  className,
}: PropsWithChildren<{ className?: string }>) {
  return (
    <div
      className={clsx(
        "relative rounded-[18px] p-px bg-gradient-to-r from-Bablu-cyan/35 via-Bablu-amber/20 to-Bablu-cyan/35",
        className,
      )}
    >
      <div className="rounded-[17px]">{children}</div>
    </div>
  );
}
