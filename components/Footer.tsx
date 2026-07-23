import Link from 'next/link';
import { FileText, ExternalLink } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <span className="text-white text-xl font-bold">
                Docu<span className="text-brand-light">land</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed mb-4">
              Africa&apos;s HR document marketplace. Find, buy, and sell
              professional HR documents built for African workplaces.
            </p>
            <a
              href="https://startuphr.africa"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-brand-light hover:text-brand font-medium"
            >
              A StartupHR Africa product
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Marketplace */}
          <div>
            <h4 className="text-white font-semibold mb-4">Marketplace</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/browse" className="hover:text-white transition-colors">Browse All Documents</Link></li>
              <li><Link href="/browse?category=Policies%2FPolicy%20templates" className="hover:text-white transition-colors">Policies & Templates</Link></li>
              <li><Link href="/browse?category=Onboarding" className="hover:text-white transition-colors">Onboarding</Link></li>
              <li><Link href="/browse?category=Employee%20Contracts" className="hover:text-white transition-colors">Employee Contracts</Link></li>
              <li><Link href="/browse?category=Performance%20Appraisal%2FMgt" className="hover:text-white transition-colors">Performance Mgt</Link></li>
            </ul>
          </div>

          {/* Buying */}
          <div>
            <h4 className="text-white font-semibold mb-4">Buying</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/browse" className="hover:text-white transition-colors">All Documents</Link></li>
              <li><span className="text-gray-500">No account needed</span></li>
              <li><span className="text-gray-500">Instant download</span></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-white font-semibold mb-4">Company</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="https://startuphr.africa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  StartupHR Africa
                </a>
              </li>
              <li><Link href="/admin/login" className="hover:text-white transition-colors">Staff Sign In</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs">
          <p>&copy; {new Date().getFullYear()} Doculand by StartupHR Africa. All rights reserved.</p>
          <p>Built for African HR professionals.</p>
        </div>
      </div>
    </footer>
  );
}
