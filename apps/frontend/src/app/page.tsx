
import Navbar from "@/features/quotation/components/Navbar";
import HeroSection from "@/features/quotation/components/HeroSection";
import StudioSection from "@/features/quotation/components/StudioSection";
import ServicesSection from "@/features/quotation/components/ServicesSection";
import WeddingPackages from "@/features/quotation/components/WeddingPackages";
import PackageComparison from "@/features/quotation/components/PackageComparison";
import CelebrationPackages from "@/features/quotation/components/CelebrationPackages";
import QuotationCalculator from "@/features/quotation/components/QuotationCalculator";
import PortfolioSection from "@/features/quotation/components/PortfolioSection";
import ProcessSection from "@/features/quotation/components/ProcessSection";
import BookingSection from "@/features/quotation/components/BookingSection";
import Footer from "@/features/quotation/components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />

      <main>
        <HeroSection />
        <StudioSection />
        <ServicesSection />
        <WeddingPackages />
        <PackageComparison />
        <CelebrationPackages />
        <QuotationCalculator />
        <PortfolioSection />
        <ProcessSection />
        <BookingSection />
      </main>
      <Footer />
    </>
  );
}
