import { Link } from 'react-router-dom';
import { Shield, Mail, MapPin } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Card } from '../../components/common/index.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';

const SECTIONS = [
  {
    id: 'collect',
    title: 'Information We Collect',
    items: [
      'Event registrations: full name, college roll number, email address, phone number, department, academic year, and registration/attendance status.',
      'Membership applications: full name, college roll number, college email address, phone number, department, academic year, areas of interest, and a short introduction.',
      'Contact form submissions: full name, email address, subject, and message content.',
      'Administrator accounts: this website does not offer public user signup. Administrator accounts are created by invitation only and store an account identifier, email address, full name, assigned role, active status, and last sign-in timestamp.',
    ],
  },
  {
    id: 'use',
    title: 'How We Use Information',
    items: [
      'Manage event registrations, enforce capacity limits, track attendance, and issue event certificates.',
      'Review student membership applications and coordinate chapter onboarding.',
      'Respond to inquiries, collaboration requests, and feedback sent through the contact form.',
      'Verify the authenticity of issued certificates when a visitor enters an exact certificate code.',
      'Maintain internal administrative records and audit logs for authorized chapter administrators.',
    ],
  },
  {
    id: 'storage',
    title: 'How Information Is Stored and Protected',
    paragraphs: [
      'Form submissions, registrations, certificates, and administrator records are stored in the chapter’s Supabase PostgreSQL database and associated storage buckets. Public visitors can access only intentionally published content and exact certificate verification results.',
      'Private records such as event registrations, membership applications, contact messages, certificates, and audit logs are restricted to authorized chapter administrators through database access controls and role-based permissions.',
      'While reasonable technical and organizational safeguards are applied, no online system can guarantee absolute security.',
    ],
  },
  {
    id: 'sharing',
    title: 'Public Visibility and Access',
    paragraphs: [
      'Personal details submitted through event registration, membership, and contact forms are not publicly listed on this website. Only authorized administrators with the appropriate chapter role can view or update those records.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  const { chapterInfo } = useSiteSettings();

  return (
    <div>
      <PageHero
        badge="Privacy"
        title="Privacy Policy"
        description="How the Indian Society for Technical Education (ISTE), GRIET Chapter collects, uses, and protects information submitted through this website."
        breadcrumbs={[{ label: 'Privacy Policy' }]}
      />

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <Card theme="dark" className="flex items-start gap-4">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-white">Overview</h2>
            <p className="mt-2 text-sm leading-relaxed text-public-muted sm:text-base">
              This policy describes the information handled by the {chapterInfo.name} website.
              If you have questions about your submission or would like to request a correction or
              removal of your information, please reach out using the contact details below.
            </p>
          </div>
        </Card>

        {SECTIONS.map((section) => (
          <Card key={section.id} theme="dark">
            <h2 className="text-xl font-semibold text-white">{section.title}</h2>
            {section.paragraphs && (
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-public-muted sm:text-base">
                {section.paragraphs.map((text) => (
                  <p key={text}>{text}</p>
                ))}
              </div>
            )}
            {section.items && (
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-public-muted sm:text-base">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </Card>
        ))}

        <Card theme="dark">
          <h2 className="text-xl font-semibold text-white">Contact Regarding Your Information</h2>
          <p className="mt-3 text-sm leading-relaxed text-public-muted sm:text-base">
            To ask about, update, or request removal of personal information you submitted through
            this website, please contact the chapter administrators.
          </p>

          <div className="mt-5 space-y-3 text-sm text-public-muted">
            {chapterInfo.email && (
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
                <a
                  href={`mailto:${chapterInfo.email}`}
                  className="transition hover:text-public-accent"
                >
                  {chapterInfo.email}
                </a>
              </div>
            )}
            {chapterInfo.address && (
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
                <span>{chapterInfo.address}</span>
              </div>
            )}
          </div>

          <div className="mt-6">
            <Link
              to="/contact"
              className="inline-flex items-center rounded-lg border border-public-border bg-public-bg/60 px-4 py-2 text-sm font-semibold text-white transition hover:border-public-accent/50 hover:bg-public-primary/20"
            >
              Go to Contact Form
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
