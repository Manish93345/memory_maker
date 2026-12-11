
"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const navLinks = [
  { label: "Services", href: "#services" },
  { label: "Weddings", href: "#packages" },
  { label: "Celebrations", href: "#celebrations" },
  { label: "Quote Calculator", href: "#calculator" },
  { label: "Selected Work", href: "#work" },
  { label: "How It Works", href: "#process" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#16130f]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 lg:px-8">
        <Link
          href="#top"
          onClick={closeMenu}
          aria-label="Memory Maker home"
          className="shrink-0"
        >
          <img
            src="/assets/brand/logo_light.png"
            alt="Memory Maker 4K Videography"
            className="h-12 w-auto object-contain"
          />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-white/75 transition hover:text-[#d9b879]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="#calculator"
            className="text-sm font-medium text-[#d9b879] transition hover:text-white"
          >
            ✦ Calculate Quote
          </Link>
          <Link
            href="#book"
            className="rounded-full bg-[#d9b879] px-5 py-2.5 text-sm font-semibold text-[#16130f] transition hover:bg-white"
          >
            Book Date
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          className="rounded-md p-2 text-white transition hover:bg-white/10 lg:hidden"
        >
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>
      </div>

      {menuOpen && (
        <nav className="border-t border-white/10 bg-[#16130f] px-5 py-5 lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className="text-sm text-white/80 transition hover:text-[#d9b879]"
              >
                {link.label}
              </Link>
            ))}

            <Link
              href="#terms"
              onClick={closeMenu}
              className="text-sm text-white/80 transition hover:text-[#d9b879]"
            >
              Good to Know (Terms)
            </Link>

            <Link
              href="#calculator"
              onClick={closeMenu}
              className="mt-2 rounded-full bg-[#d9b879] px-5 py-3 text-center text-sm font-semibold text-[#16130f]"
            >
              ✦ Custom Quote Calculator
            </Link>

            <a
              href="https://wa.me/917992382506?text=Hello%20Memory%20Maker%2C%20I%20would%20like%20to%20book%20my%20event."
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeMenu}
              className="rounded-full border border-white/20 px-5 py-3 text-center text-sm font-medium text-white"
            >
              Chat on WhatsApp
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
