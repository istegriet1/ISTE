import { useState } from 'react';
import { CheckCircle2, UserPlus } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Button, Card, ErrorBanner, Input, Select } from '../../components/common/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';

const departmentOptions = [
  { value: 'CSE', label: 'Computer Science & Engineering (CSE)' },
  { value: 'IT', label: 'Information Technology (IT)' },
  { value: 'ECE', label: 'Electronics & Communication (ECE)' },
  { value: 'EEE', label: 'Electrical & Electronics (EEE)' },
  { value: 'ME', label: 'Mechanical Engineering (ME)' },
  { value: 'CE', label: 'Civil Engineering (CE)' },
  { value: 'CSM', label: 'CSE — AI & Machine Learning' },
  { value: 'CSD', label: 'CSE — Data Science' },
  { value: 'OTHER', label: 'Other' },
];

const yearOptions = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
];

const initialForm = {
  fullName: '',
  rollNumber: '',
  email: '',
  phone: '',
  department: '',
  academicYear: '',
  interests: '',
  introduction: '',
  website: '', // anti-spam honeypot
};

export default function MembershipPage() {
  const { addToast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.fullName.trim()) next.fullName = 'Full name is required.';
    if (!form.rollNumber.trim() || form.rollNumber.trim().length < 6) {
      next.rollNumber = 'Enter a valid college roll number.';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!form.phone.trim() || !/^[0-9+\-\s]{10,15}$/.test(form.phone.trim())) {
      next.phone = 'Enter a valid 10-digit phone number.';
    }
    if (!form.department) next.department = 'Please select your department.';
    if (!form.academicYear) next.academicYear = 'Please select your academic year.';
    if (!form.interests.trim()) next.interests = 'Please list at least one area of interest.';
    if (!form.introduction.trim() || form.introduction.trim().length < 20) {
      next.introduction = 'Please write a short introduction (at least 20 characters).';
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

    // Honeypot bot guard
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
        message: 'Form validated. Connect Supabase to store applications.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('membership_applications').insert({
        full_name: form.fullName.trim(),
        roll_number: form.rollNumber.trim().toUpperCase(),
        college_email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        department: form.department,
        academic_year: form.academicYear,
        areas_of_interest: form.interests.trim(),
        introduction: form.introduction.trim(),
        status: 'pending',
      });

      if (error) throw error;

      setErrors({});
      setSubmitted(true);
      setForm(initialForm);
      addToast({
        type: 'success',
        title: 'Application submitted',
        message: 'Your membership application has been received for review.',
      });
    } catch (err) {
      setServerError(err?.message || 'Unable to submit application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHero
        badge="Membership"
        title="Join ISTE GRIET Chapter"
        description="Apply to become a student member of ISTE GRIET. Gain access to workshops, hackathons, mentorship, and leadership opportunities."
        breadcrumbs={[{ label: 'Membership' }]}
      />

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Card theme="dark" padding="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-semibold text-white">Student Membership Application</h2>
              <p className="text-xs text-public-muted">
                All fields are required. Applications are reviewed privately by authorized administrators.
              </p>
            </div>
          </div>

          {serverError && (
            <div className="mt-5">
              <ErrorBanner theme="dark" title="Submission failed" message={serverError} />
            </div>
          )}

          {submitted && (
            <div
              role="status"
              className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-4 text-sm text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Application submitted successfully!</p>
                <p className="mt-0.5 text-emerald-100/90">
                  Thank you for applying to ISTE GRIET. Our Application Managers will review your request soon.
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
                value={form.fullName}
                onChange={handleChange('fullName')}
                error={errors.fullName}
                placeholder="Enter your full name"
              />
              <Input
                theme="dark"
                label="College Roll Number"
                required
                value={form.rollNumber}
                onChange={handleChange('rollNumber')}
                error={errors.rollNumber}
                placeholder="e.g., 24241A05XX"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                theme="dark"
                type="email"
                label="College Email"
                required
                value={form.email}
                onChange={handleChange('email')}
                error={errors.email}
                placeholder="you@grietcollege.com"
              />
              <Input
                theme="dark"
                type="tel"
                label="Phone Number"
                required
                value={form.phone}
                onChange={handleChange('phone')}
                error={errors.phone}
                placeholder="10-digit mobile number"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Select
                theme="dark"
                label="Department"
                required
                placeholder="Select department"
                options={departmentOptions}
                value={form.department}
                onChange={handleChange('department')}
                error={errors.department}
              />
              <Select
                theme="dark"
                label="Academic Year"
                required
                placeholder="Select year"
                options={yearOptions}
                value={form.academicYear}
                onChange={handleChange('academicYear')}
                error={errors.academicYear}
              />
            </div>

            <Input
              theme="dark"
              label="Areas of Interest"
              required
              value={form.interests}
              onChange={handleChange('interests')}
              error={errors.interests}
              placeholder="e.g., Web Development, AI/ML, Cybersecurity, Robotics, Design"
            />

            <div>
              <label htmlFor="membership-intro" className="mb-1.5 block text-sm font-medium text-public-muted">
                Short Introduction<span className="ml-0.5 text-red-500">*</span>
              </label>
              <textarea
                id="membership-intro"
                rows={4}
                required
                value={form.introduction}
                onChange={handleChange('introduction')}
                placeholder="Tell us briefly about yourself and why you would like to join ISTE GRIET..."
                aria-invalid={Boolean(errors.introduction)}
                className={`w-full rounded-lg border bg-public-bg/70 px-3.5 py-2.5 text-sm text-white placeholder:text-public-muted/50 transition focus:outline-none focus:ring-2 ${
                  errors.introduction
                    ? 'border-red-400 focus:border-red-400 focus:ring-red-400/25'
                    : 'border-public-border focus:border-public-accent focus:ring-public-accent/25'
                }`}
              />
              {errors.introduction && (
                <p className="mt-1.5 text-xs text-red-300">{errors.introduction}</p>
              )}
            </div>

            <div className="pt-2">
              <Button type="submit" theme="dark" variant="primary" size="lg" loading={submitting} className="w-full sm:w-auto">
                Submit Application
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
