import React from 'react';
import { motion } from 'framer-motion';
import { usePageMeta } from '../hooks/usePageMeta';

const TermsOfService = () => {
  usePageMeta({
    title: 'Terms of Service',
    description:
      'The terms governing your use of Farmers Market — user accounts, vendor guidelines, wallets & fees, dispute rules and liability limits.',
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
            Terms of Service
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
              <li><a href="#intro" className="hover:text-primary transition-colors py-1 block">1. Introduction</a></li>
              <li><a href="#accounts" className="hover:text-primary transition-colors py-1 block">2. User Accounts</a></li>
              <li><a href="#marketplace" className="hover:text-primary transition-colors py-1 block">3. Vendor Guidelines</a></li>
              <li><a href="#payments" className="hover:text-primary transition-colors py-1 block">4. Wallets & Fees</a></li>
              <li><a href="#disputes" className="hover:text-primary transition-colors py-1 block">5. Dispute Rules</a></li>
              <li><a href="#liability" className="hover:text-primary transition-colors py-1 block">6. Liability Limits</a></li>
            </ul>
          </div>

          {/* Legal Text */}
          <div className="md:col-span-3 font-body text-sm font-medium text-on-surface-variant flex flex-col gap-8 leading-relaxed">
            <section id="intro">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">1. Introduction</h3>
              <p className="mb-3">
                Welcome to Farmers Market ("we", "us", "our"). These Terms of Service govern your access to and use of our digital marketplace, including our mobile applications, website platform, and regional warehouse hub depots located in Nigeria.
              </p>
              <p>
                By creating an account, top-up of wallets, or listing agricultural crop items, you agree to comply with and be bound by these legal conditions.
              </p>
            </section>

            <section id="accounts">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">2. User Accounts</h3>
              <p className="mb-3">
                Users can register as Customer Buyers, Farm Vendors, or Administrative Operator accounts. You must supply accurate information, including email addresses, physical location states, and banking records.
              </p>
              <p>
                Account passwords must be secure. You are liable for any wallet actions triggered under your credentials. Sharing administrative operator privileges is strictly prohibited.
              </p>
            </section>

            <section id="marketplace">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">3. Vendor Guidelines</h3>
              <p className="mb-3">
                Farmers who list crops in the Catalog are solely responsible for product freshness, weight measurements, and agricultural quality standards. Fake, rotten, or mislabeled items will be removed instantly by fulfillment supervisors.
              </p>
              <p>
                Vendors must fulfill orders promptly. If stock runs out, yams, rice, tomatoes, or catfish must be marked as "Out of Stock" to prevent checkout failures.
              </p>
            </section>

            <section id="payments">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">4. Wallets & Fees</h3>
              <p className="mb-3">
                Farmers Market provides a simulated electronic wallet for customer checkouts and vendor earnings. Top-ups are logged to the ledger system.
              </p>
              <p>
                The platform deducts a standard platform commission (default 5%) on gross sales. Payout requests are processed and settled directly to registered bank details (e.g. FCMB).
              </p>
            </section>

            <section id="disputes">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">5. Dispute Rules</h3>
              <p className="mb-3">
                If items are damaged during logistics transit, or if a vendor sends a bad harvest lot, buyers can flag the order as an "Open Dispute".
              </p>
              <p>
                Administrators will review the audit notes and choose to either payout the farmer or refund the buyer's wallet. Resolution actions are logged as final.
              </p>
            </section>

            <section id="liability">
              <h3 className="font-display font-bold text-lg text-on-surface mb-3 border-b border-outline-variant/10 pb-2">6. Liability Limits</h3>
              <p>
                Farmers Market Nigeria serves solely as a transaction portal and logistics facilitator. We are not liable for direct crop rot, weather delay disruptions, or payment gateway service shutdowns.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
