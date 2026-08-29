import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { usePageMeta } from '../hooks/usePageMeta';
import useUIStore from '../stores/useUIStore';

const Contact = () => {
  usePageMeta({
    title: 'Contact Us',
    description:
      'Questions about deliveries, bulk buying or joining our grower network? Contact Farmers Market support, find our depot addresses, or send us a message.',
  });
  const showToast = useUIStore((s) => s.showToast);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('buyer');
  const [message, setMessage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !email || !message) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }
    showToast('Thank you! Your message has been received. Our team will contact you within 24 hours.', 'success');
    setName('');
    setEmail('');
    setRole('buyer');
    setMessage('');
  };

  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-6 relative overflow-hidden">
      {/* Background orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-secondary-container/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-5xl mx-auto relative z-10 text-left">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-xs font-bold text-primary uppercase tracking-widest bg-primary/10 px-3.5 py-1.5 rounded-full">
            Get In Touch
          </span>
          <h1 className="font-display font-bold text-4xl md:text-5xl text-primary tracking-tight mt-4">
            We'd Love to Hear From You
          </h1>
          <p className="font-body text-on-surface-variant font-medium text-lg mt-4 max-w-2xl mx-auto leading-relaxed">
            Have questions about deliveries, bulk buying, or joining our grower network? Let's start a conversation.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 items-start">
          {/* Contact Details Panel */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="lg:col-span-2 flex flex-col gap-8"
          >
            <div className="bg-white rounded-3xl p-8 border border-outline-variant/30 shadow-level-1">
              <h3 className="font-display font-bold text-xl text-primary tracking-tight mb-6">Contact Channels</h3>
              <div className="flex flex-col gap-5">
                <div>
                  <p className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">Customer Support</p>
                  <p className="font-body text-sm font-semibold text-on-surface mt-1">support@farmersmarket.ng</p>
                  <p className="font-body text-xs text-on-surface-variant mt-0.5">+234 (0) 803 123 4567</p>
                </div>
                <div>
                  <p className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">Grower Partnerships</p>
                  <p className="font-body text-sm font-semibold text-on-surface mt-1">growers@farmersmarket.ng</p>
                </div>
                <div>
                  <p className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">Media & Press</p>
                  <p className="font-body text-sm font-semibold text-on-surface mt-1">press@farmersmarket.ng</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-outline-variant/30 shadow-level-1">
              <h3 className="font-display font-bold text-xl text-secondary tracking-tight mb-6">Physical Hub Depots</h3>
              <div className="flex flex-col gap-5">
                <div>
                  <p className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">Lagos Central Depot</p>
                  <p className="font-body text-xs text-on-surface font-semibold mt-1">Plot 12, Industrial Avenue, Ikeja, Lagos</p>
                </div>
                <div>
                  <p className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">Abuja Logistics Depot</p>
                  <p className="font-body text-xs text-on-surface font-semibold mt-1">Block C, Gwagwalada Farming Belt, Abuja</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Contact Form Panel */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="lg:col-span-3 bg-white rounded-3xl p-8 border border-outline-variant/30 shadow-level-2"
          >
            <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Send Us a Message</h3>
            <form
              id="contact-form"
              name="contact-form"
              onSubmit={handleSubmit}
              className="flex flex-col gap-5"
              data-mcp-action="send-inquiry"
              data-mcp-description="Send a business inquiry to the Farmers Market team. Provide your full name, email address and a description of your project or question."
              data-mcp-params='{"required": ["name", "email", "message"], "optional": ["role"]}'
            >
              <div className="flex flex-col gap-1.5">
                <label htmlFor="contact-name" className="font-body font-bold text-sm text-on-surface px-1">Your Full Name *</label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="e.g. Amara Adebayo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/30 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/40"
                  data-mcp-param="name"
                  data-mcp-description="Full name of the person sending the inquiry"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="contact-email" className="font-body font-bold text-sm text-on-surface px-1">Email Address *</label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="amara@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/30 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/40"
                  data-mcp-param="email"
                  data-mcp-description="Email address for reply"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="contact-role" className="font-body font-bold text-sm text-on-surface px-1">I am a...</label>
                <select
                  id="contact-role"
                  name="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/30 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all cursor-pointer"
                  data-mcp-param="role"
                  data-mcp-description="Which best describes you: customer/buyer, farmer/grower, or corporate/logistics partner"
                >
                  <option value="buyer">Customer / Buyer</option>
                  <option value="farmer">Farmer / Grower</option>
                  <option value="partner">Corporate / Logistics Partner</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="contact-message" className="font-body font-bold text-sm text-on-surface px-1">Your Message *</label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  rows={4}
                  placeholder="Describe your inquiry, order issues, or business partnerships details..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-background/30 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all min-h-[120px] resize-none placeholder:text-on-surface-variant/40"
                  data-mcp-param="message"
                  data-mcp-description="Description of the inquiry, order issue, or partnership details"
                />
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full mt-4 font-bold">
                Send Message
              </Button>
            </form>
          </motion.div>
        </div>
      </div>    </div>
  );
};

export default Contact;
