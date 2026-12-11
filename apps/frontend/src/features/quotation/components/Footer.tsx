
import Link from "next/link";
import { ArrowUp, Camera } from "lucide-react";

const footerLinks = [
    { label: "Home", href: "#top" },
    { label: "Services", href: "#services" },
    { label: "Wedding Packages", href: "#packages" },
    { label: "Celebrations", href: "#celebrations" },
    { label: "Quotation", href: "#calculator" },
    { label: "Portfolio", href: "#work" },
    { label: "Booking", href: "#book" },
    { label: "Terms & Conditions", href: "#terms" },
];
const year = new Date().getUTCFullYear();

export default function Footer() {
    return (
        <footer className="bg-[#16130f] px-5 pb-8 pt-16 text-white">
            <div className="mx-auto max-w-7xl">
                <div className="grid gap-12 border-b border-white/10 pb-12 md:grid-cols-[1.3fr_1fr]">
                    <div>
                        <Link href="#top" className="inline-flex items-center gap-3">
                            <img
                                src="/assets/brand/logo_light.png"
                                alt="Memory Maker"
                                className="h-14 w-auto object-contain"
                            />
                        </Link>

                        <p className="mt-5 max-w-md text-sm leading-7 text-white/55">
                            Every celebration has a story. We help you preserve it through
                            photography, films and memories that stay with your family.
                        </p>

                        <div className="mt-6 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#d9b879]">
                            <Camera size={15} />
                            Memory Maker 4K Videography
                        </div>
                    </div>

                    <div>
                        <h3 className="mb-6 font-serif text-2xl">Explore</h3>

                        <div className="grid grid-cols-2 gap-x-5 gap-y-4">
                            {footerLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className="text-sm text-white/60 transition hover:text-[#d9b879]"
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-4 pt-7 text-xs text-white/40 sm:flex-row sm:items-center">
                    <p>
                        &copy; {year} Memory Maker 4K Videography.
                        All rights reserved.
                    </p>

                    <Link
                        href="#top"
                        className="inline-flex items-center gap-2 transition hover:text-[#d9b879]"
                    >
                        Back to top
                        <ArrowUp size={14} />
                    </Link>
                </div>
            </div>
        </footer>
    );
}
