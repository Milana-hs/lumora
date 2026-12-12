import AnnouncementBar from "@/components/site/AnnouncementBar";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import CustomCursor from "@/components/site/CustomCursor";
import PageTransition from "@/components/site/PageTransition";
import GrainOverlay from "@/components/site/GrainOverlay";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-bg flex flex-col min-h-screen">
      <GrainOverlay />
      <CustomCursor />
      <PageTransition />
      <AnnouncementBar />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
