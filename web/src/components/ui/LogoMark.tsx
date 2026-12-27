import Image from "next/image";
import { SITE_BRAND } from "@/content/site";
import { withBasePath } from "@/lib/asset-path";

interface LogoMarkProps {
  readonly className?: string;
}

export function LogoMark({ className = "h-8 w-8" }: LogoMarkProps) {
  return (
    <Image
      src={withBasePath(SITE_BRAND.logoSrc)}
      alt=""
      width={36}
      height={36}
      aria-hidden="true"
      className={className}
    />
  );
}
