import React from 'react';
import { motion } from 'framer-motion';
import { usePageMeta } from '../hooks/usePageMeta';

const About = () => {
  usePageMeta({
    title: 'About Us',
    description:
      'Learn how Farmers Market connects Nigerian farms directly to your table — fair pricing for farmers, fresher food for households, nationwide.',
  });
  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-6 relative overflow-hidden">
      {/* Background orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-secondary-container/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-4xl mx-auto relative z-10 text-left">
        {/* Header section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-xs font-bold text-secondary uppercase tracking-widest bg-secondary-container/10 px-3.5 py-1.5 rounded-full">
            Our Story
          </span>
          <h1 className="font-display font-bold text-4xl md:text-5xl text-primary tracking-tight mt-4">
            Connecting Nigerian Farms Direct to Your Table
          </h1>
          <p className="font-body text-on-surface-variant font-medium text-lg mt-4 max-w-2xl mx-auto leading-relaxed">
            We are building Nigeria's premier digital co-op marketplace, removing unnecessary middlemen so farmers earn more and households eat fresher for less.
          </p>
        </motion.div>

        {/* Vision & Mission grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16"
        >
          <div className="bg-white rounded-3xl p-8 border border-outline-variant/30 shadow-level-1">
            <h3 className="font-display font-bold text-xl text-primary tracking-tight mb-4">Our Mission</h3>
            <p className="font-body text-sm text-on-surface-variant font-medium leading-relaxed">
              To empower local agricultural growers across Nigeria with direct marketplace access, enabling fair pricing, reducing post-harvest wastage, and providing consumers with clean, traceable, and fresh foodstuffs.
            </p>
          </div>
          <div className="bg-white rounded-3xl p-8 border border-outline-variant/30 shadow-level-1">
            <h3 className="font-display font-bold text-xl text-secondary tracking-tight mb-4">Our Vision</h3>
            <p className="font-body text-sm text-on-surface-variant font-medium leading-relaxed">
              To shape a food-secure, resilient food distribution pipeline in West Africa where technology serves as the bridge between rural harvest fields and urban households.
            </p>
          </div>
        </motion.div>

        {/* Stats Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="bg-primary text-white rounded-3xl p-8 md:p-12 mb-16 shadow-level-2 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-secondary-container/10 rounded-full blur-2xl pointer-events-none" />
          <h2 className="font-display font-bold text-2xl md:text-3xl text-secondary-container tracking-tight mb-8 text-center">
            Farmers Market in Numbers
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { number: '5,000+', label: 'Registered Farmers' },
              { number: '50,000+', label: 'Households Fed' },
              { number: '12,000+', label: 'Logistics Deliveries' },
              { number: '₦150M+', label: 'Farmer Earnings' },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display font-bold text-3xl md:text-4xl text-white tracking-tight">{stat.number}</p>
                <p className="font-body text-xs text-white/70 font-semibold uppercase tracking-wider mt-2">{stat.label}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Core Values */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mb-16"
        >
          <h3 className="font-display font-bold text-2xl text-on-surface tracking-tight mb-8 text-center">Our Core Values</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: 'Freshness First', desc: 'Every product is sourced straight from active harvest fields, ensuring maximum nutrient preservation and flavor.' },
              { title: 'Farmer Equity', desc: 'We guarantee farmers receive a majority percentage of the retail price, backing sustainable rural development.' },
              { title: 'Frictionless Logistics', desc: 'From state-by-state farming belts directly to localized fulfillment hubs, we optimize every hub kilometer.' },
            ].map((val) => (
              <div key={val.title} className="bg-surface-container-low border border-outline-variant/15 rounded-2xl p-6 text-left">
                <h4 className="font-display font-bold text-lg text-primary mb-3">{val.title}</h4>
                <p className="font-body text-xs text-on-surface-variant font-medium leading-relaxed">{val.desc}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default About;
