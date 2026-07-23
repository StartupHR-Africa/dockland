import Link from 'next/link';
import {
  Search,
  Shield,
  UserPlus,
  TrendingUp,
  FilePen,
  ArrowRight,
  CreditCard,
  Download,
  Heart,
  Users,
  BookOpen,
  Scale,
} from 'lucide-react';
import DocumentCard from '@/components/DocumentCard';
import { MOCK_DOCUMENTS } from '@/lib/mock-data';
import type { DocumentCategory } from '@/types';

const CATEGORIES: { label: DocumentCategory; icon: React.ElementType; color: string }[] = [
  { label: 'Policies/Policy templates', icon: Shield, color: 'text-blue-600 bg-blue-50' },
  { label: 'Performance Appraisal/Mgt', icon: TrendingUp, color: 'text-orange-600 bg-orange-50' },
  { label: 'Onboarding', icon: UserPlus, color: 'text-yellow-600 bg-yellow-50' },
  { label: 'Employee Contracts', icon: FilePen, color: 'text-red-600 bg-red-50' },
  { label: 'Benefits', icon: Heart, color: 'text-pink-600 bg-pink-50' },
  { label: 'Retention', icon: Users, color: 'text-purple-600 bg-purple-50' },
  { label: 'Handbook', icon: BookOpen, color: 'text-teal-600 bg-teal-50' },
  { label: 'Code of Conduct', icon: Scale, color: 'text-gray-600 bg-gray-100' },
];

const STATS = [
  { value: '500+', label: 'HR Documents' },
  { value: '2,000+', label: 'HR Professionals' },
  { value: '8', label: 'Categories' },
  { value: '10+', label: 'African Countries' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Search,
    title: 'Browse & Discover',
    description: 'Search our library of professionally written HR documents by category, keyword, or price.',
  },
  {
    step: '02',
    icon: CreditCard,
    title: 'Purchase Securely',
    description: 'Pay securely via Stripe. Your purchase is processed instantly with a receipt.',
  },
  {
    step: '03',
    icon: Download,
    title: 'Download & Use',
    description: 'Download your document immediately. Edit it in Word or Google Docs and use it right away.',
  },
];

export default function HomePage() {
  const featured = MOCK_DOCUMENTS.slice(0, 6);

  return (
    <>
      {/* ─── HERO ─── */}
      <section
        className="relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #6D0000 0%, #F23205 60%, #CF3B2E 100%)' }}
      >
        {/* subtle grid overlay */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
          <div className="max-w-3xl">
            {/* Badge */}
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white/80 text-sm font-medium mb-6 border border-white/20">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              A StartupHR Africa Product
            </span>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white leading-tight mb-6">
              Africa&apos;s HR Document{' '}
              <span className="text-white/90 italic">Marketplace</span>
            </h1>
            <p className="text-lg sm:text-xl text-white/75 mb-10 max-w-2xl leading-relaxed">
              Designed by Africa&apos;s leading HR experts for African startups building globally.
            </p>

            {/* Search bar */}
            <div className="flex flex-col sm:flex-row gap-3 max-w-xl mb-10">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search HR documents..."
                  className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-accent shadow-lg"
                />
              </div>
              <Link
                href="/browse"
                className="px-6 py-3.5 bg-accent hover:bg-accent-dark text-white font-semibold rounded-xl transition-colors shadow-lg text-center whitespace-nowrap"
              >
                Browse All
              </Link>
            </div>

            {/* CTA row */}
            <div className="flex flex-wrap gap-4">
              <Link
                href="/browse"
                className="flex items-center gap-2 px-6 py-3 bg-white text-brand font-semibold rounded-xl hover:bg-gray-50 transition-colors shadow"
              >
                Explore Documents
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── STATS ─── */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-3xl font-bold text-brand">{s.value}</p>
                <p className="text-sm text-gray-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CATEGORIES ─── */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">Browse by Category</h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Every document is tailored for African workplaces and easy to customise.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {CATEGORIES.map(({ label, icon: Icon, color }) => (
              <Link
                key={label}
                href={`/browse?category=${encodeURIComponent(label)}`}
                className="group bg-white border border-gray-200 rounded-xl p-5 flex flex-col items-center text-center gap-3 hover:shadow-md hover:border-brand/40 transition-all duration-200"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-sm font-medium text-gray-700 group-hover:text-brand transition-colors">
                  {label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FEATURED DOCUMENTS ─── */}
      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-1">Popular Documents</h2>
              <p className="text-gray-500">Most downloaded by HR professionals across Africa</p>
            </div>
            <Link
              href="/browse"
              className="hidden sm:flex items-center gap-1.5 text-brand font-medium hover:text-brand-dark transition-colors"
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} />
            ))}
          </div>
          <div className="mt-8 text-center sm:hidden">
            <Link
              href="/browse"
              className="inline-flex items-center gap-1.5 text-brand font-medium"
            >
              View all documents <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section className="py-20" style={{ background: 'linear-gradient(180deg, #F4ECEB 0%, #FAF6F1 100%)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">How It Works</h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              From discovery to download in three simple steps.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map(({ step, icon: Icon, title, description }) => (
              <div key={step} className="bg-white rounded-2xl p-8 shadow-sm border border-brand/10 text-center">
                <div className="text-brand/20 text-5xl font-black mb-4 leading-none">{step}</div>
                <div className="w-14 h-14 bg-brand rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

    </>
  );
}
