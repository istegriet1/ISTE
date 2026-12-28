import { useState } from 'react';
import { Award, CheckCircle2, Search, XCircle } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Badge, Button, Card, ConfigNotice, ErrorBanner, Input } from '../../components/common/index.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';

export default function CertificatesPage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [searched, setSearched] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setSearched(false);

    const trimmed = code.trim().toUpperCase();
    if (trimmed.length < 4) {
      setError('Please enter a valid certificate number.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured yet. Verification will activate once connected.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('verify_certificate', {
        p_certificate_code: trimmed,
      });

      if (rpcError) throw rpcError;

      const match = Array.isArray(data) ? data[0] : data;
      setResult(match || null);
      setSearched(true);
    } catch (err) {
      setError(err?.message || 'Unable to verify certificate right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHero
        badge="Verification Portal"
        title="Verify a Certificate"
        description="Enter the unique certificate number printed on an ISTE GRIET certificate to confirm its authenticity."
        breadcrumbs={[{ label: 'Certificates' }]}
      />

      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
        <ConfigNotice theme="dark" />

        <Card theme="dark" padding="p-6 sm:p-8" className="mt-6">
          <form onSubmit={handleVerify} className="space-y-4" noValidate>
            <Input
              theme="dark"
              label="Certificate Number"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g., ISTE-2026-CLOUD-AB12CD"
            />
            <Button
              type="submit"
              theme="dark"
              variant="primary"
              loading={loading}
              leftIcon={<Search className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              Verify Certificate
            </Button>
          </form>

          {error && (
            <div className="mt-5">
              <ErrorBanner theme="dark" title="Verification error" message={error} />
            </div>
          )}

          {searched && !result && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-950/40 p-4 text-sm text-red-200">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Certificate not found</p>
                <p className="mt-1 opacity-90">
                  No certificate matches <strong>{code.trim().toUpperCase()}</strong>. Please check the number and try again.
                </p>
              </div>
            </div>
          )}

          {result && (
            <div
              className={`mt-6 rounded-xl border p-5 ${
                result.status === 'valid'
                  ? 'border-emerald-400/30 bg-emerald-500/10'
                  : 'border-red-400/30 bg-red-500/10'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-white">
                  {result.status === 'valid' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-300" aria-hidden="true" />
                  )}
                  <h2 className="text-lg font-semibold">
                    {result.status === 'valid' ? 'Verified Authentic Certificate' : 'Certificate Revoked'}
                  </h2>
                </div>
                <Badge theme="dark" tone={result.status === 'valid' ? 'success' : 'danger'}>
                  {result.status}
                </Badge>
              </div>

              <div className="mt-4 space-y-2 text-sm text-public-muted">
                <p className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-public-accent" aria-hidden="true" />
                  <span className="font-mono text-white">{result.certificate_code}</span>
                </p>
                <p><strong className="text-white">Recipient:</strong> {result.recipient_name}</p>
                <p><strong className="text-white">Event:</strong> {result.event_title || 'ISTE GRIET Chapter Event'}</p>
                <p><strong className="text-white">Type:</strong> {result.certificate_type}</p>
                <p><strong className="text-white">Issued On:</strong> {result.issued_on}</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
