import { useCallback, useEffect, useState } from 'react';
import { Settings, Archive, Save } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { logAuditAction } from '../../lib/cmsHelpers.js';
import {
  Button,
  Card,
  ConfigNotice,
  ConfirmDialog,
  ErrorBanner,
  Input,
  Loader,
} from '../../components/common/index.js';

export default function SettingsManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [chapterInfo, setChapterInfo] = useState({
    name: 'Indian Society for Technical Education — GRIET Chapter',
    tagline: 'Learn. Innovate. Grow.',
    email: '',
    address: '',
  });
  const [socialLinks, setSocialLinks] = useState({
    instagram: '',
    linkedin: '',
    github: '',
    youtube: '',
  });
  const [certDefaults, setCertDefaults] = useState({
    signatory_name: 'Faculty Advisor',
    signatory_title: 'Authorized Signatory, ISTE GRIET',
  });

  // Academic-year archiving
  const [archiveYear, setArchiveYear] = useState('2025-26');
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const loadSettings = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchErr } = await supabase.from('site_settings').select('key, value');
    if (fetchErr) {
      setError(fetchErr.message);
    } else {
      for (const row of data || []) {
        if (row.key === 'chapter_info' && row.value) setChapterInfo((p) => ({ ...p, ...row.value }));
        if (row.key === 'social_links' && row.value) setSocialLinks((p) => ({ ...p, ...row.value }));
        if (row.key === 'certificate_defaults' && row.value) setCertDefaults((p) => ({ ...p, ...row.value }));
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setError('');
    try {
      const updates = [
        { key: 'chapter_info', value: chapterInfo, is_public: true, description: 'Core chapter branding and contact details', updated_by: adminProfile?.id || null },
        { key: 'social_links', value: socialLinks, is_public: true, description: 'Official chapter social media URLs', updated_by: adminProfile?.id || null },
        { key: 'certificate_defaults', value: certDefaults, is_public: false, description: 'Default signatory details for generated PDF certificates', updated_by: adminProfile?.id || null },
      ];

      const { error: upsertErr } = await supabase
        .from('site_settings')
        .upsert(updates, { onConflict: 'key' });

      if (upsertErr) throw upsertErr;

      await logAuditAction(adminProfile, 'settings.updated', 'site_settings', null, {
        keys: updates.map((u) => u.key),
      });
      addToast({ type: 'success', title: 'Settings saved', message: 'Website settings updated successfully.' });
    } catch (err) {
      setError(err?.message || 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveAcademicYear = async () => {
    if (!archiveYear.trim() || !supabase) return;
    setArchiving(true);
    try {
      const { error: teamErr } = await supabase
        .from('team_members')
        .update({ is_current: false })
        .eq('academic_year', archiveYear.trim());

      if (teamErr) throw teamErr;

      await logAuditAction(adminProfile, 'academic_year.archived', 'team_members', archiveYear.trim(), {
        academic_year: archiveYear.trim(),
      });
      addToast({
        type: 'success',
        title: 'Academic year archived',
        message: `Team members for ${archiveYear.trim()} were moved to former/archive status.`,
      });
    } catch (err) {
      addToast({ type: 'error', title: 'Archive failed', message: err?.message });
    } finally {
      setArchiving(false);
      setConfirmArchive(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-admin-text">
          <Settings className="h-6 w-6 text-admin-primary" aria-hidden="true" />
          Website Settings
        </h1>
        <p className="mt-1 text-sm text-admin-muted">
          Manage global chapter details, social URLs, default certificate signatory, and academic-year archiving.
        </p>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Settings error" message={error} theme="light" onRetry={loadSettings} />}

      {loading ? (
        <Loader theme="light" label="Loading settings..." />
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <Card theme="light" className="space-y-4">
            <h2 className="text-base font-semibold text-admin-text">Chapter Information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                theme="light"
                label="Chapter Name"
                value={chapterInfo.name}
                onChange={(e) => setChapterInfo((p) => ({ ...p, name: e.target.value }))}
              />
              <Input
                theme="light"
                label="Tagline"
                value={chapterInfo.tagline}
                onChange={(e) => setChapterInfo((p) => ({ ...p, tagline: e.target.value }))}
              />
              <Input
                theme="light"
                type="email"
                label="Official Contact Email"
                value={chapterInfo.email}
                onChange={(e) => setChapterInfo((p) => ({ ...p, email: e.target.value }))}
              />
              <Input
                theme="light"
                label="Campus Address"
                value={chapterInfo.address}
                onChange={(e) => setChapterInfo((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
          </Card>

          <Card theme="light" className="space-y-4">
            <h2 className="text-base font-semibold text-admin-text">Social Media Links</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                theme="light"
                label="Instagram URL"
                value={socialLinks.instagram}
                onChange={(e) => setSocialLinks((p) => ({ ...p, instagram: e.target.value }))}
                placeholder="https://instagram.com/..."
              />
              <Input
                theme="light"
                label="LinkedIn URL"
                value={socialLinks.linkedin}
                onChange={(e) => setSocialLinks((p) => ({ ...p, linkedin: e.target.value }))}
                placeholder="https://linkedin.com/..."
              />
              <Input
                theme="light"
                label="GitHub URL"
                value={socialLinks.github}
                onChange={(e) => setSocialLinks((p) => ({ ...p, github: e.target.value }))}
                placeholder="https://github.com/..."
              />
              <Input
                theme="light"
                label="YouTube URL"
                value={socialLinks.youtube}
                onChange={(e) => setSocialLinks((p) => ({ ...p, youtube: e.target.value }))}
                placeholder="https://youtube.com/..."
              />
            </div>
          </Card>

          <Card theme="light" className="space-y-4">
            <h2 className="text-base font-semibold text-admin-text">Certificate Template Defaults</h2>
            <p className="text-xs text-admin-muted">
              Used automatically when generating new PDF certificates (can be overridden per batch).
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                theme="light"
                label="Default Authorized Signatory Name"
                value={certDefaults.signatory_name}
                onChange={(e) => setCertDefaults((p) => ({ ...p, signatory_name: e.target.value }))}
              />
              <Input
                theme="light"
                label="Default Signatory Title"
                value={certDefaults.signatory_title}
                onChange={(e) => setCertDefaults((p) => ({ ...p, signatory_title: e.target.value }))}
              />
            </div>
          </Card>

          <div>
            <Button
              type="submit"
              theme="light"
              variant="primary"
              loading={saving}
              disabled={!isSupabaseConfigured}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save All Settings
            </Button>
          </div>
        </form>
      )}

      {/* Academic-year archiving */}
      <Card theme="light" className="space-y-4 border-amber-200 bg-amber-50/40">
        <div>
          <h2 className="text-base font-semibold text-admin-text">Academic-Year Archiving</h2>
          <p className="mt-1 text-xs text-admin-muted">
            Mark all team members from a completed academic year as former/archived so they move neatly into the Team archive view.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Input
            theme="light"
            label="Academic Year to Archive"
            value={archiveYear}
            onChange={(e) => setArchiveYear(e.target.value)}
            placeholder="e.g., 2024-25"
            className="sm:w-64"
          />
          <Button
            theme="light"
            variant="danger"
            leftIcon={<Archive className="h-4 w-4" />}
            disabled={!isSupabaseConfigured || !archiveYear.trim()}
            onClick={() => setConfirmArchive(true)}
          >
            Archive Academic Year
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={confirmArchive}
        onClose={() => setConfirmArchive(false)}
        onConfirm={handleArchiveAcademicYear}
        loading={archiving}
        theme="light"
        variant="danger"
        title={`Archive Academic Year ${archiveYear}?`}
        message={`All team members tagged with academic year "${archiveYear}" will be marked as former (archived) members. They will remain preserved in the database and Team archives.`}
        confirmLabel="Archive Year"
      />
    </div>
  );
}
