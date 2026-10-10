import type { Metadata } from 'next';
import { FaqList } from '@/components/public/FaqList';
import { FAQS } from '@/lib/faqs';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Help centre',
  description: 'Answers about booking, fares, changes, weather and safety.',
};

export default function HelpPage() {
  return (
    <div className="page max-w-3xl py-12 lg:py-20">
      <p className="eyebrow">Help centre</p>
      <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">How can we help?</h1>
      <p className="mt-4 text-lg text-dim">Search for an answer, or browse by topic.</p>

      <div className="mt-10">
        <FaqList faqs={FAQS} />
      </div>

      <section className="card mt-16" aria-labelledby="contact">
        <h2 id="contact" className="font-display text-xl font-bold">Still stuck?</h2>
        <p className="mt-2 text-dim">
          Email us at{' '}
          <a href={`mailto:${SITE.supportEmail}`} className="text-signal underline">{SITE.supportEmail}</a>{' '}
          and include your ride’s date and pickup point if it is about a trip.
        </p>
      </section>
    </div>
  );
}