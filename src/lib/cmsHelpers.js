import { supabase } from './supabase.js';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function validateFile(file, { allowedTypes = ALLOWED_IMAGE_TYPES, maxMb = 5 } = {}) {
  if (!file) return 'No file selected.';
  if (!allowedTypes.includes(file.type)) {
    const labels = allowedTypes.map((t) => t.split('/')[1].toUpperCase()).join(', ');
    return `Invalid file type. Allowed formats: ${labels}.`;
  }
  const maxBytes = maxMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return `File is too large. Maximum size is ${maxMb} MB.`;
  }
  return null;
}

export async function uploadToBucket(bucket, path, file) {
  if (!supabase) throw new Error('Supabase client is not configured.');
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: true,
    contentType: file.type,
  });
  if (error) throw error;
  return path;
}

export function getPublicFileUrl(bucket, path) {
  if (!supabase || !path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data?.publicUrl || null;
}

export function toDatetimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function fromDatetimeLocalValue(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function escapeCsvCell(value) {
  let str = String(value ?? '');
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export async function logAuditAction(adminProfile, action, entityType, entityId = null, metadata = {}) {
  if (!supabase || !adminProfile?.id) return;
  try {
    await supabase.from('audit_logs').insert({
      actor_id: adminProfile.id,
      actor_email: adminProfile.email,
      action,
      entity_type: entityType,
      entity_id: entityId ? String(entityId) : null,
      metadata,
    });
  } catch {
    // Non-fatal: primary CMS action already succeeded
  }
}
