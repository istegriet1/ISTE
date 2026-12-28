import { useCallback, useEffect, useState } from 'react';
import { FolderPlus, Upload, Eye, EyeOff, Trash2, Pencil, Images } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { STORAGE_BUCKETS, buildGalleryImagePath } from '../../lib/storagePaths.js';
import {
  slugify,
  validateFile,
  uploadToBucket,
  getPublicFileUrl,
  logAuditAction,
} from '../../lib/cmsHelpers.js';
import {
  Badge,
  Button,
  Card,
  ConfigNotice,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Input,
  Loader,
  Modal,
} from '../../components/common/index.js';

export default function GalleryManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [albums, setAlbums] = useState([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState('');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  // Album modal
  const [albumModalOpen, setAlbumModalOpen] = useState(false);
  const [albumForm, setAlbumForm] = useState({ id: null, title: '', slug: '', description: '', is_published: true });
  const [savingAlbum, setSavingAlbum] = useState(false);
  const [albumError, setAlbumError] = useState('');

  // Multi-upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [captionPrefix, setCaptionPrefix] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAlbums = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('gallery_albums')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load albums.');
    } else {
      setAlbums(data || []);
      if (!selectedAlbumId && data?.length) {
        setSelectedAlbumId(data[0].id);
      }
    }
    setLoading(false);
  }, [selectedAlbumId]);

  const fetchImages = useCallback(async (albumId) => {
    if (!supabase || !albumId) {
      setImages([]);
      return;
    }
    const { data, error: imgError } = await supabase
      .from('gallery_images')
      .select('*')
      .eq('album_id', albumId)
      .order('created_at', { ascending: false });

    if (imgError) {
      addToast({ type: 'error', title: 'Error', message: imgError.message });
    } else {
      setImages(data || []);
    }
  }, [addToast]);

  useEffect(() => {
    fetchAlbums();
  }, [fetchAlbums]);

  useEffect(() => {
    fetchImages(selectedAlbumId);
  }, [selectedAlbumId, fetchImages]);

  const handleSaveAlbum = async (e) => {
    e.preventDefault();
    setAlbumError('');
    const title = albumForm.title.trim();
    const slug = slugify(albumForm.slug || title);
    if (!title || !slug) return setAlbumError('Album title and valid slug are required.');

    setSavingAlbum(true);
    try {
      const payload = {
        title,
        slug,
        description: albumForm.description.trim() || null,
        is_published: albumForm.is_published,
      };
      if (albumForm.id) {
        const { error: updErr } = await supabase.from('gallery_albums').update(payload).eq('id', albumForm.id);
        if (updErr) throw updErr;
        await logAuditAction(adminProfile, 'gallery_album.updated', 'gallery_albums', albumForm.id, { title });
        addToast({ type: 'success', title: 'Album updated', message: `${title} saved.` });
      } else {
        const { data: inserted, error: insErr } = await supabase
          .from('gallery_albums')
          .insert({ ...payload, created_by: adminProfile?.id || null })
          .select('id')
          .single();
        if (insErr) throw insErr;
        await logAuditAction(adminProfile, 'gallery_album.created', 'gallery_albums', inserted?.id, { title });
        addToast({ type: 'success', title: 'Album created', message: `${title} created.` });
        if (inserted?.id) setSelectedAlbumId(inserted.id);
      }
      setAlbumModalOpen(false);
      await fetchAlbums();
    } catch (err) {
      setAlbumError(err?.message || 'Failed to save album.');
    } finally {
      setSavingAlbum(false);
    }
  };

  const handleFilesSelected = (e) => {
    const list = Array.from(e.target.files || []);
    setUploadError('');
    for (const f of list) {
      const err = validateFile(f, { maxMb: 5 });
      if (err) {
        setUploadError(`${f.name}: ${err}`);
        e.target.value = '';
        return;
      }
    }
    setFiles(list);
  };

  const handleUploadMultiple = async (e) => {
    e.preventDefault();
    const album = albums.find((a) => a.id === selectedAlbumId);
    if (!album) return setUploadError('Select an album first.');
    if (!files.length) return setUploadError('Select at least one image.');

    setUploading(true);
    setUploadError('');
    try {
      let uploaded = 0;
      for (const file of files) {
        const path = buildGalleryImagePath({ albumSlug: album.slug, fileName: file.name });
        await uploadToBucket(STORAGE_BUCKETS.GALLERY, path, file);
        const title = captionPrefix.trim()
          ? `${captionPrefix.trim()} (${uploaded + 1})`
          : file.name.replace(/\.[^.]+$/, '');
        const { error: insErr } = await supabase.from('gallery_images').insert({
          album_id: album.id,
          title,
          caption: captionPrefix.trim() || null,
          storage_path: path,
          is_published: true,
          uploaded_by: adminProfile?.id || null,
        });
        if (insErr) throw insErr;
        uploaded += 1;
      }

      await logAuditAction(adminProfile, 'gallery_images.uploaded', 'gallery_images', album.id, { count: uploaded });
      addToast({ type: 'success', title: 'Upload complete', message: `${uploaded} photograph(s) uploaded.` });
      setUploadOpen(false);
      setFiles([]);
      setCaptionPrefix('');
      await fetchImages(album.id);
    } catch (err) {
      setUploadError(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const toggleImagePublish = async (img) => {
    const { error: updErr } = await supabase
      .from('gallery_images')
      .update({ is_published: !img.is_published })
      .eq('id', img.id);
    if (updErr) {
      addToast({ type: 'error', title: 'Update failed', message: updErr.message });
    } else {
      await fetchImages(selectedAlbumId);
    }
  };

  const handleDeleteImage = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await supabase.storage.from(STORAGE_BUCKETS.GALLERY).remove([deleteTarget.storage_path]);
      const { error: delErr } = await supabase.from('gallery_images').delete().eq('id', deleteTarget.id);
      if (delErr) throw delErr;
      await logAuditAction(adminProfile, 'gallery_image.deleted', 'gallery_images', deleteTarget.id, { title: deleteTarget.title });
      addToast({ type: 'success', title: 'Photo deleted', message: 'Image removed from album.' });
      await fetchImages(selectedAlbumId);
    } catch (err) {
      addToast({ type: 'error', title: 'Delete failed', message: err?.message || 'Unable to delete photo.' });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const activeAlbum = albums.find((a) => a.id === selectedAlbumId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-admin-text">Gallery Management</h1>
          <p className="mt-1 text-sm text-admin-muted">
            Create albums, upload multiple photographs, toggle visibility, and delete images stored in Supabase Storage.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            theme="light"
            variant="secondary"
            leftIcon={<FolderPlus className="h-4 w-4" />}
            disabled={!isSupabaseConfigured}
            onClick={() => {
              setAlbumForm({ id: null, title: '', slug: '', description: '', is_published: true });
              setAlbumError('');
              setAlbumModalOpen(true);
            }}
          >
            New Album
          </Button>
          <Button
            theme="light"
            variant="primary"
            leftIcon={<Upload className="h-4 w-4" />}
            disabled={!activeAlbum}
            onClick={() => {
              setFiles([]);
              setCaptionPrefix('');
              setUploadError('');
              setUploadOpen(true);
            }}
          >
            Upload Photos
          </Button>
        </div>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Gallery error" message={error} theme="light" onRetry={fetchAlbums} />}

      {loading ? (
        <Loader theme="light" label="Loading albums..." />
      ) : !albums.length ? (
        <EmptyState
          theme="light"
          icon={Images}
          title="No gallery albums yet"
          description="Create your first album to start uploading event photographs."
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => setSelectedAlbumId(album.id)}
                className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
                  selectedAlbumId === album.id
                    ? 'border-admin-primary bg-blue-50 text-admin-primary'
                    : 'border-admin-border bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {album.title}
                {!album.is_published && <span className="ml-2 text-xs text-amber-600">(Hidden)</span>}
              </button>
            ))}
            {activeAlbum && (
              <Button
                theme="light"
                variant="ghost"
                size="sm"
                leftIcon={<Pencil className="h-3.5 w-3.5" />}
                onClick={() => {
                  setAlbumForm({
                    id: activeAlbum.id,
                    title: activeAlbum.title,
                    slug: activeAlbum.slug,
                    description: activeAlbum.description || '',
                    is_published: Boolean(activeAlbum.is_published),
                  });
                  setAlbumError('');
                  setAlbumModalOpen(true);
                }}
              >
                Edit Album
              </Button>
            )}
          </div>

          {!images.length ? (
            <EmptyState
              theme="light"
              icon={Images}
              title="No photos in this album"
              description="Click 'Upload Photos' to add multiple images at once."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {images.map((img) => (
                <Card key={img.id} theme="light" padding="p-0" className="overflow-hidden">
                  <img
                    src={getPublicFileUrl(STORAGE_BUCKETS.GALLERY, img.storage_path)}
                    alt={img.title}
                    className="h-44 w-full object-cover"
                    loading="lazy"
                  />
                  <div className="space-y-2 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-admin-text">{img.title}</p>
                      <Badge tone={img.is_published ? 'success' : 'warning'} theme="light">
                        {img.is_published ? 'Live' : 'Hidden'}
                      </Badge>
                    </div>
                    {img.caption && <p className="line-clamp-2 text-xs text-admin-muted">{img.caption}</p>}
                    <div className="flex items-center justify-end gap-1 border-t border-admin-border pt-2">
                      <Button theme="light" variant="ghost" size="sm" onClick={() => toggleImagePublish(img)} title="Toggle visibility">
                        {img.is_published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </Button>
                      <Button theme="light" variant="ghost" size="sm" onClick={() => setDeleteTarget(img)} title="Delete photo">
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Album Modal */}
      <Modal
        isOpen={albumModalOpen}
        onClose={() => !savingAlbum && setAlbumModalOpen(false)}
        title={albumForm.id ? 'Edit Album' : 'Create Album'}
        theme="light"
      >
        <form onSubmit={handleSaveAlbum} className="space-y-4" noValidate>
          {albumError && <ErrorBanner title="Validation error" message={albumError} theme="light" />}
          <Input
            theme="light"
            label="Album Title"
            required
            value={albumForm.title}
            onChange={(e) => {
              const title = e.target.value;
              setAlbumForm((p) => ({ ...p, title, slug: p.id ? p.slug : slugify(title) }));
            }}
          />
          <Input
            theme="light"
            label="Slug"
            required
            value={albumForm.slug}
            onChange={(e) => setAlbumForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
          />
          <Input
            theme="light"
            label="Description (optional)"
            value={albumForm.description}
            onChange={(e) => setAlbumForm((p) => ({ ...p, description: e.target.value }))}
          />
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={albumForm.is_published}
              onChange={(e) => setAlbumForm((p) => ({ ...p, is_published: e.target.checked }))}
            />
            Publish album publicly
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button theme="light" variant="secondary" onClick={() => setAlbumModalOpen(false)} disabled={savingAlbum}>
              Cancel
            </Button>
            <Button type="submit" theme="light" variant="primary" loading={savingAlbum}>
              Save Album
            </Button>
          </div>
        </form>
      </Modal>

      {/* Multi-upload Modal */}
      <Modal
        isOpen={uploadOpen}
        onClose={() => !uploading && setUploadOpen(false)}
        title={`Upload Photos to ${activeAlbum?.title || 'Album'}`}
        theme="light"
      >
        <form onSubmit={handleUploadMultiple} className="space-y-4" noValidate>
          {uploadError && <ErrorBanner title="Upload error" message={uploadError} theme="light" />}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Select Images (JPEG, PNG, WebP · max 5 MB each)
            </label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFilesSelected}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-admin-primary"
            />
            {files.length > 0 && <p className="mt-1 text-xs text-slate-500">{files.length} file(s) ready to upload.</p>}
          </div>
          <Input
            theme="light"
            label="Caption (applied to uploaded batch, optional)"
            value={captionPrefix}
            onChange={(e) => setCaptionPrefix(e.target.value)}
            placeholder="e.g., Hands-on Cloud Workshop"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button theme="light" variant="secondary" onClick={() => setUploadOpen(false)} disabled={uploading}>
              Cancel
            </Button>
            <Button type="submit" theme="light" variant="primary" loading={uploading}>
              Upload Now
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteImage}
        loading={deleting}
        theme="light"
        title="Delete Photograph?"
        message={`This will permanently delete "${deleteTarget?.title}" from Supabase Storage and the album.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
