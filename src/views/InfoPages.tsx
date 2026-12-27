import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { apiRequest, getDashboardPath } from '../lib/api';

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-14 lg:pt-4 lg:pb-20 space-y-12">
      <div className="space-y-4">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111317]">
          About PixelMart
        </h1>
        <p className="text-base text-[#4B5262] leading-relaxed max-w-[68ch]">
          PixelMart is a multi-vendor digital product marketplace built for independent designers, frontend engineers, and publishers. Our goal is straightforward: give creators fair economics and secure file delivery, while giving buyers transparent specifications and verified reviews.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#E4E6EB] pt-10">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#111317]">Curated Quality</h2>
          <p className="text-sm text-[#4B5262] mt-2 leading-relaxed">
            Every submitted product enters a moderation queue where file format, previews, descriptions, and licensing clarity are inspected before publication.
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold text-[#111317]">Fair 90 / 10 Split</h2>
          <p className="text-sm text-[#4B5262] mt-2 leading-relaxed">
            Sellers earn 90% of every verified sale. The remaining 10% covers secure asset hosting, payment verification infrastructure, and moderation.
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold text-[#111317]">Protected Delivery</h2>
          <p className="text-sm text-[#4B5262] mt-2 leading-relaxed">
            Uploaded source archives live outside the public web root and are streamed exclusively after the backend confirms a paid order belonging to the buyer.
          </p>
        </div>
      </div>

      <div className="pt-8 border-t border-[#E4E6EB] flex flex-wrap gap-3">
        <Link
          to="/explore"
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
        >
          Explore Products
        </Link>
        <Link
          to="/become-a-seller"
          className="px-5 py-2.5 text-sm font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
        >
          Sell on PixelMart
        </Link>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentMessage, setSentMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSentMessage('');
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: { name, email, subject, message },
      });
      setSentMessage(res.message);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      toast.success('Message received.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-14 lg:pt-4 lg:pb-20">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#111317]">Contact Us</h1>
      <p className="text-sm sm:text-[15px] text-[#4B5262] mt-2 leading-relaxed">
        Questions about licensing, order verification, or seller applications? Send us a note or email{' '}
        <span className="font-mono text-[#111317]">support@pixelmart.io</span>.
      </p>

      <div className="mt-8 bg-white border border-[#E4E6EB] rounded-lg p-6 sm:p-8">
        {sentMessage && (
          <div className="mb-5 p-4 bg-[#F0FDF4] border border-[#BBF7D0] rounded-md text-sm text-[#166534]">
            {sentMessage}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-name" className="block text-xs font-medium text-[#111317] mb-1.5">Name</label>
              <input
                id="c-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-[#CFD4DC] rounded-md px-3.5 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="block text-xs font-medium text-[#111317] mb-1.5">Email</label>
              <input
                id="c-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-[#CFD4DC] rounded-md px-3.5 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label htmlFor="c-subject" className="block text-xs font-medium text-[#111317] mb-1.5">Subject</label>
            <input
              id="c-subject"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full border border-[#CFD4DC] rounded-md px-3.5 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="c-msg" className="block text-xs font-medium text-[#111317] mb-1.5">Message</label>
            <textarea
              id="c-msg"
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full border border-[#CFD4DC] rounded-md px-3.5 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {sending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-14 lg:pt-4 lg:pb-20 space-y-6 text-sm text-[#4B5262] leading-relaxed">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#111317]">Privacy Policy</h1>
      <p className="font-mono text-xs text-[#666E80]">Effective December 2026</p>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-[#111317]">1. Information We Collect</h2>
        <p>
          When you register on PixelMart, we collect your name, email address, hashed password, and any optional profile details you provide (photo, phone number, bio, and seller store metadata).
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-[#111317]">2. Payments &amp; Audit Records</h2>
        <p>
          Payment card details are never stored on PixelMart servers. We retain only non-sensitive transaction identifiers, order totals, coupon codes, and gateway verification timestamps required for downloads and accounting.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-[#111317]">3. Sessions &amp; Security</h2>
        <p>
          Authentication sessions use signed tokens delivered in HttpOnly cookies and in-memory bearer headers. Private product files are confined to protected server storage and never indexed publicly.
        </p>
      </section>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-14 lg:pt-4 lg:pb-20 space-y-6 text-sm text-[#4B5262] leading-relaxed">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#111317]">
        Terms &amp; Conditions
      </h1>
      <p className="font-mono text-xs text-[#666E80]">Effective December 2026</p>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-[#111317]">1. Marketplace Licensing</h2>
        <p>
          Purchases grant a non-exclusive, standard commercial license to use the downloaded asset in personal or client end-products. Reselling or redistributing the standalone source package is prohibited.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-[#111317]">2. Seller Obligations &amp; Commission</h2>
        <p>
          Sellers confirm they own rights to all uploaded files. PixelMart retains a 10% platform commission on each verified paid sale, with 90% credited to seller net earnings reporting.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-[#111317]">3. Account Moderation</h2>
        <p>
          Administrators may remove policy-violating reviews with a documented reason, reject or archive listings, or block accounts that abuse the platform.
        </p>
      </section>
    </div>
  );
}

export function UnauthorizedPage() {
  const { user } = useApp();
  return (
    <div className="max-w-lg mx-auto px-4 pt-8 pb-20 text-center space-y-4">
      <p className="font-mono text-xs text-[#B91C1C]">403 · Unauthorized</p>
      <h1 className="font-display text-3xl font-bold text-[#111317]">Access restricted</h1>
      <p className="text-sm text-[#4B5262] leading-relaxed">
        Your current account role does not have permission to open this page.
      </p>
      <div className="pt-2 flex items-center justify-center gap-3">
        {user ? (
          <Link
            to={getDashboardPath(user.role)}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
          >
            Go to Your Dashboard
          </Link>
        ) : (
          <Link
            to="/login"
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
          >
            Login
          </Link>
        )}
        <Link
          to="/"
          className="px-5 py-2.5 text-sm font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
        >
          Home
        </Link>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto px-4 pt-8 pb-20 text-center space-y-4">
      <p className="font-mono text-xs text-[#666E80]">404 · Not Found</p>
      <h1 className="font-display text-3xl font-bold text-[#111317]">Page not found</h1>
      <p className="text-sm text-[#4B5262] leading-relaxed">
        The route or digital asset you requested does not exist or may have moved.
      </p>
      <div className="pt-2 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
        >
          Back to Home
        </Link>
        <Link
          to="/explore"
          className="px-5 py-2.5 text-sm font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
        >
          Explore Products
        </Link>
      </div>
    </div>
  );
}
