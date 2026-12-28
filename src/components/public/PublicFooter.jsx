import { Link } from 'react-router-dom';
import { Cpu, Mail, MapPin, Globe, Share2, MessageSquare } from 'lucide-react';

const socialLinks = [
  { label: 'Instagram (Placeholder)', href: '#', icon: Share2 },
  { label: 'LinkedIn (Placeholder)', href: '#', icon: Globe },
  { label: 'Community (Placeholder)', href: '#', icon: MessageSquare },
];

export default function PublicFooter() {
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
            Indian Society for Technical Education, Gokaraju Rangaraju Institute of Engineering and Technology Chapter. Learn. Innovate. Grow.
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            {socialLinks.map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  title={social.label}
                  onClick={(e) => e.preventDefault()}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-public-border bg-public-surface/60 text-public-muted transition hover:border-public-accent/50 hover:text-public-accent"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              );
            })}
          </div>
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
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
              <span>GRIET Campus, Bachupally, Hyderabad, Telangana (Placeholder)</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
              <span>iste-contact@placeholder.edu</span>
            </li>
          </ul>
          <p className="mt-4 text-xs text-public-muted/70">
            Social links and contact info will load from Website Settings once connected to Supabase.
          </p>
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
