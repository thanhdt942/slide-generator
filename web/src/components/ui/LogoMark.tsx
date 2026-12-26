import Image from "next/image";
import { SITE_BRAND } from "@/content/site";

interface LogoMarkProps {
  readonly className?: string;
}

export function LogoMark({ className = "h-8 w-8" }: LogoMarkProps) {
  return (
    <Image
      src={SITE_BRAND.logoSrc}
      alt=""
      width={36}
      height={36}
      aria-hidden="true"
      className={className}
    />
  );
}
