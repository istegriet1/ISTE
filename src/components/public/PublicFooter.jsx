import { Link } from 'react-router-dom';
import { Cpu, Mail, MapPin, Globe, Share2, Github, Youtube } from 'lucide-react';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';

export default function PublicFooter() {
  const { chapterInfo, socialLinks } = useSiteSettings();

  const activeSocials = [
    { key: 'instagram', label: 'Instagram', href: socialLinks.instagram, icon: Share2 },
    { key: 'linkedin', label: 'LinkedIn', href: socialLinks.linkedin, icon: Globe },
    { key: 'github', label: 'GitHub', href: socialLinks.github, icon: Github },
    { key: 'youtube', label: 'YouTube', href: socialLinks.youtube, icon: Youtube },
  ].filter((item) => Boolean(item.href));

  return (
    <footer className="border-t border-public-border bg-public-bg/95 text-public-muted">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2.5 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-public-accent/40 bg-public-primary/20 text-public-accent">
              <Cpu className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-sm font-bold tracking-wide">ISTE</p>
              <p className="text-[11px] text-public-muted">GRIET Chapter</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed">
            {chapterInfo.name}. {chapterInfo.tagline}
          </p>
          {activeSocials.length > 0 && (
            <div className="mt-5 flex items-center gap-2.5">
              {activeSocials.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.key}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    title={social.label}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-public-border bg-public-surface/60 text-public-muted transition hover:border-public-accent/50 hover:text-public-accent"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-white">Navigation</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/" className="transition hover:text-public-accent">Home</Link></li>
            <li><Link to="/about" className="transition hover:text-public-accent">About ISTE</Link></li>
            <li><Link to="/events" className="transition hover:text-public-accent">Events &amp; Workshops</Link></li>
            <li><Link to="/team" className="transition hover:text-public-accent">Team</Link></li>
            <li><Link to="/gallery" className="transition hover:text-public-accent">Gallery</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-white">Community</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/achievements" className="transition hover:text-public-accent">Achievements</Link></li>
            <li><Link to="/announcements" className="transition hover:text-public-accent">Announcements</Link></li>
            <li><Link to="/certificates" className="transition hover:text-public-accent">Certificates</Link></li>
            <li><Link to="/membership" className="transition hover:text-public-accent">Membership</Link></li>
            <li><Link to="/admin/login" className="transition hover:text-public-accent">Admin CMS</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-white">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm">
            {chapterInfo.address && (
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
                <span>{chapterInfo.address}</span>
              </li>
            )}
            {chapterInfo.email && (
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
                <a href={`mailto:${chapterInfo.email}`} className="transition hover:text-public-accent">
                  {chapterInfo.email}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-public-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-public-muted/80 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} ISTE GRIET Chapter. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link to="/privacy-policy" className="transition hover:text-public-accent">
              Privacy Policy
            </Link>
            <Link to="/contact" className="transition hover:text-public-accent">
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
