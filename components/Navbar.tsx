'use client';

import Link from 'next/link';
import { useState } from 'react';
import { FileText, Menu, X, ChevronDown } from 'lucide-react';
import { CATEGORIES } from '@/types';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">
              Docu<span className="text-brand">land</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-8">
            <Link
              href="/browse"
              className="text-gray-600 hover:text-brand font-medium transition-colors"
            >
              Browse Documents
            </Link>
            <div className="relative">
              <button
                onClick={() => setCatOpen((v) => !v)}
                aria-expanded={catOpen}
                className="flex items-center gap-1 text-gray-600 hover:text-brand font-medium cursor-pointer transition-colors"
              >
                <span>Categories</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${catOpen ? 'rotate-180' : ''}`} />
              </button>
              {catOpen && (
                <div className="absolute left-0 top-full mt-3 w-64 bg-white border border-gray-100 rounded-xl shadow-lg py-2 z-50">
                  {CATEGORIES.map((cat) => (
                    <Link
                      key={cat}
                      href={`/browse?category=${encodeURIComponent(cat)}`}
                      onClick={() => setCatOpen(false)}
                      className="block px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-brand transition-colors"
                    >
                      {cat}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Buyers never sign in — checkout is guest-only */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/browse"
              className="px-5 py-2 bg-brand text-white rounded-lg font-medium hover:bg-brand-dark transition-colors"
            >
              Browse Documents
            </Link>
          </div>

          {/* Mobile toggle */}
          <button
            className="md:hidden p-2 rounded-md text-gray-600 hover:text-brand"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Outside-click backdrop for the categories dropdown */}
      {catOpen && (
        <button
          aria-hidden
          tabIndex={-1}
          onClick={() => setCatOpen(false)}
          className="fixed inset-0 z-40 cursor-default"
        />
      )}

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-gray-100 bg-white">
          <div className="px-4 py-4 flex flex-col gap-4">
            <Link
              href="/browse"
              className="text-gray-700 font-medium hover:text-brand"
              onClick={() => setOpen(false)}
            >
              Browse Documents
            </Link>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
                Categories
              </p>
              <div className="flex flex-col gap-1">
                {CATEGORIES.map((cat) => (
                  <Link
                    key={cat}
                    href={`/browse?category=${encodeURIComponent(cat)}`}
                    onClick={() => setOpen(false)}
                    className="text-sm text-gray-600 hover:text-brand"
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            </div>
            <hr className="border-gray-100" />
            <Link
              href="/browse"
              className="px-4 py-2.5 bg-brand text-white rounded-lg font-medium text-center hover:bg-brand-dark transition-colors"
              onClick={() => setOpen(false)}
            >
              Browse Documents
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
