import { MotionProvider } from "@/components/ui/MotionPrimitives";
import { LandingPageClient } from "@/components/LandingPageClient";

export default function HomePage() {
  return (
    <MotionProvider>
      <LandingPageClient />
    </MotionProvider>
  );
}
