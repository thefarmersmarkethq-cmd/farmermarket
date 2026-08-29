import React from 'react';
import { motion } from 'framer-motion';
import { usePageMeta } from '../hooks/usePageMeta';

const PrivacyPolicy = () => {
  usePageMeta({
    title: 'Privacy Policy',
    description:
      'How Farmers Market collects, uses and protects your data, your controls, and our Nigeria Data Protection Regulation (NDPR) compliance.',
  });
  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-6 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-secondary-container/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-4xl mx-auto relative z-10 text-left">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="border-b border-outline-variant/30 pb-6 mb-10"
        >
          <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">Legal Documents</span>
          <h1 className="font-display font-bold text-3xl md:text-4xl text-primary tracking-tight mt-2">
            Privacy Policy
          </h1>
          <p className="font-body text-xs text-on-surface-variant font-medium mt-1">
            Last Updated: June 25, 2026
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Table of Contents - Sticky Sidebar */}
          <div className="md:col-span-1 hidden md:block sticky top-24 h-fit">
            <h4 className="font-display font-bold text-xs uppercase tracking-widest text-on-surface-variant mb-4">Sections</h4>
            <ul className="flex flex-col gap-2 font-body text-xs font-bold text-on-surface-variant/80">
              <li><a href="#collection" className="hover:text-primary transition-colors py-1 block">1. Data We Collect</a></li>
              <li><a href="#usage" className="hover:text-primary transition-colors py-1 block">2. How We Use Data</a></li>
              <li><a href="#protection" className="hover:text-primary transition-colors py-1 block">3. Data Protection</a></li>
              <li><a href="#sharing" className="hover:text-primary transition-colors py-1 block">4. Third Parties</a></li>
              <li><a href="#rights" className="hover:text-primary transition-colors py-1 block">5. Your Controls</a></li>
              <li><a href="#ndpr" className="hover:text-primary transition-colors py-1 block">6. NDPR Compliance</a></li>
            </ul>
          </div>

          {/* Legal Text */}
          <div className="md:col-span-3 font-body text-sm font-medium text-on-surface-variant flex flex-col gap-8 leading-relaxed">
            <section id="collection">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">1. Data We Collect</h3>
              <p className="mb-3">
                We collect personal information necessary to deliver marketplace services. This includes:
              </p>
              <ul className="list-disc pl-5 mb-3 flex flex-col gap-1.5">
                <li>Identity details: Name, email address, physical farm locations, and profiles.</li>
                <li>Financial details: Simulated wallet transaction data, Paystack top-up responses, and bank account numbers for farmer payouts.</li>
                <li>Device logs: IP address, cookies, and mobile browser user agent strings.</li>
              </ul>
            </section>

            <section id="usage">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">2. How We Use Data</h3>
              <p className="mb-3">
                Your data is processed to ensure smooth marketplace operations:
              </p>
              <ul className="list-disc pl-5 flex flex-col gap-1.5">
                <li>Fulfilling customer orders and calculating regional hub delivery distance.</li>
                <li>Managing farmer payouts to commercial accounts.</li>
                <li>Resolving transactional disputes and preventing fraud in the wallet ledger.</li>
              </ul>
            </section>

            <section id="protection">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">3. Data Protection</h3>
              <p className="mb-3">
                We store account credentials using secure, modern password encodings. Financial ledger balances are signed client-side to prevent simple browser script modifications from altering cash balances.
              </p>
              <p>
                Access to data is restricted strictly to active administrative operators with explicit permission levels (e.g., fulfillment supervisors).
              </p>
            </section>

            <section id="sharing">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">4. Third Parties</h3>
              <p>
                We do not sell user profiles or farming crop data to advertisers. We share delivery names and drop-off coordinates only with verified regional riders and dispatch hubs.
              </p>
            </section>

            <section id="rights">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">5. Your Controls</h3>
              <p>
                You can view, edit, or remove your profile information through your settings panel (Customer Account / Vendor Farm Profile).
              </p>
            </section>

            <section id="ndpr">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">6. NDPR Compliance</h3>
              <p>
                Our services comply with the Nigerian Data Protection Regulation (NDPR). Any claims, audits, or delete requests must be routed directly to support@farmersmarket.ng.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
