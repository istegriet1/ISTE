import { useState } from 'react';
import { Mail, MapPin, Globe, Share2, Github, Youtube, CheckCircle2, Send } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Button, Card, ErrorBanner, Input } from '../../components/common/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';

const initialForm = {
  name: '',
  email: '',
  subject: '',
  message: '',
  website: '', // anti-spam honeypot
};

export default function ContactPage() {
  const { addToast } = useToast();
  const { chapterInfo, socialLinks, error: settingsError, reload: reloadSettings } = useSiteSettings();
  const [form, setForm] = useState(initialForm);

  const activeSocials = [
    { key: 'instagram', label: 'Instagram', href: socialLinks.instagram, icon: Share2 },
    { key: 'linkedin', label: 'LinkedIn', href: socialLinks.linkedin, icon: Globe },
    { key: 'github', label: 'GitHub', href: socialLinks.github, icon: Github },
    { key: 'youtube', label: 'YouTube', href: socialLinks.youtube, icon: Youtube },
  ].filter((item) => Boolean(item.href));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Please enter your full name.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.subject.trim()) next.subject = 'Please enter a subject.';
    if (!form.message.trim() || form.message.trim().length < 10) {
      next.message = 'Please enter a message of at least 10 characters.';
    }
    return next;
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (submitted) setSubmitted(false);
    if (serverError) setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    if (form.website.trim() !== '') {
      setSubmitted(true);
      return;
    }

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setSubmitted(true);
      setForm(initialForm);
      addToast({
        type: 'info',
        title: 'Preview mode',
        message: 'Form validated. Connect Supabase to store messages.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('contact_messages').insert({
        full_name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        subject: form.subject.trim(),
        message: form.message.trim(),
        status: 'new',
      });
      if (error) throw error;

      setErrors({});
      setSubmitted(true);
      setForm(initialForm);
      addToast({
        type: 'success',
        title: 'Message sent',
        message: 'Thank you for reaching out. Our team will review your message.',
      });
    } catch (err) {
      setServerError(err?.message || 'Unable to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHero
        badge="Contact Us"
        title="Get in Touch with ISTE GRIET"
        description="Have questions about events, collaborations, or membership? Reach out using the form below."
        breadcrumbs={[{ label: 'Contact' }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Card theme="dark" padding="p-6 sm:p-8">
              <h2 className="text-xl font-semibold text-white">Send a Message</h2>
              <p className="mt-1 text-sm text-public-muted">
                All fields are required. Messages are kept private for authorized administrators.
              </p>

              {serverError && (
                <div className="mt-5">
                  <ErrorBanner theme="dark" title="Unable to send message" message={serverError} />
                </div>
              )}

              {submitted && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-4 text-sm text-emerald-200"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Message received!</p>
                    <p className="mt-0.5 text-emerald-100/90">
                      Thank you for contacting ISTE GRIET. We will get back to you soon.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={handleChange('website')}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Input
                    theme="dark"
                    label="Full Name"
                    required
                    value={form.name}
                    onChange={handleChange('name')}
                    error={errors.name}
                    placeholder="Your name"
                  />
                  <Input
                    theme="dark"
                    type="email"
                    label="Email Address"
                    required
                    value={form.email}
                    onChange={handleChange('email')}
                    error={errors.email}
                    placeholder="you@example.com"
                  />
                </div>

                <Input
                  theme="dark"
                  label="Subject"
                  required
                  value={form.subject}
                  onChange={handleChange('subject')}
                  error={errors.subject}
                  placeholder="How can we help?"
                />

                <div>
                  <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-public-muted">
                    Message<span className="ml-0.5 text-red-500">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={form.message}
                    onChange={handleChange('message')}
                    placeholder="Write your message here..."
                    aria-invalid={Boolean(errors.message)}
                    className={`w-full rounded-lg border bg-public-bg/70 px-3.5 py-2.5 text-sm text-white placeholder:text-public-muted/50 transition focus:outline-none focus:ring-2 ${
                      errors.message
                        ? 'border-red-400 focus:border-red-400 focus:ring-red-400/25'
                        : 'border-public-border focus:border-public-accent focus:ring-public-accent/25'
                    }`}
                  />
                  {errors.message && (
                    <p className="mt-1.5 text-xs text-red-300">{errors.message}</p>
                  )}
                </div>

                <Button type="submit" theme="dark" variant="primary" loading={submitting} rightIcon={<Send className="h-4 w-4" />}>
                  Send Message
                </Button>
              </form>
            </Card>
          </div>

          <aside className="space-y-6 lg:col-span-5">
            <Card theme="dark">
              <h2 className="text-lg font-semibold text-white">Contact Information</h2>
              {settingsError && (
                <div className="mt-4">
                  <ErrorBanner
                    theme="dark"
                    title="Unable to load chapter details"
                    message={settingsError}
                    onRetry={reloadSettings}
                  />
                </div>
              )}
              <div className="mt-5 space-y-4 text-sm text-public-muted">
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-public-accent" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-white">Official Email</p>
                    {chapterInfo.email ? (
                      <a href={`mailto:${chapterInfo.email}`} className="transition hover:text-public-accent">
                        {chapterInfo.email}
                      </a>
                    ) : (
                      <p>Not configured yet — use the contact form.</p>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-public-accent" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-white">Campus Address</p>
                    <p>{chapterInfo.address || 'GRIET Campus, Bachupally, Hyderabad, Telangana'}</p>
                  </div>
                </div>
              </div>

              {activeSocials.length > 0 && (
                <div className="mt-6 border-t border-public-border pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-public-accent">
                    Social Channels
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {activeSocials.map((item) => {
                      const Icon = item.icon;
                      return (
                        <a
                          key={item.key}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={item.label}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-public-border bg-public-bg/60 px-3 py-2 text-xs font-medium text-public-muted transition hover:border-public-accent/50 hover:text-white"
                        >
                          <Icon className="h-3.5 w-3.5 text-public-accent" aria-hidden="true" />
                          {item.label}
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>

            <Card theme="dark">
              <h2 className="text-lg font-semibold text-white">Location</h2>
              <div className="mt-4 flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-public-border bg-public-bg/60 px-4 text-center">
                <MapPin className="h-8 w-8 text-public-accent/80" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-white">GRIET Campus, Hyderabad</p>
                <p className="mt-1 text-xs text-public-muted">
                  Interactive map embed can be added once approved location coordinates are finalized.
                </p>
              </div>
            </Card>
          </aside>
        </div>
      </div>
    </div>
  );
}
