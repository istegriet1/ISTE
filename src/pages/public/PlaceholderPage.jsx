import { Link } from 'react-router-dom';
import { Layers, ArrowLeft } from 'lucide-react';
import { Badge, Card, ConfigNotice } from '../../components/common/index.js';

export default function PlaceholderPage({ title, description, phase = 'Upcoming phase' }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <Card theme="dark" padding="p-8 sm:p-10">
        <Badge theme="dark" tone="info">
          <Layers className="h-3.5 w-3.5" />
          {phase}
        </Badge>
        <h1 className="mt-4 text-3xl font-bold text-white">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-public-muted">
          {description}
        </p>

        <div className="mt-6">
          <ConfigNotice theme="dark" />
        </div>

        <div className="mt-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg border border-public-border px-4 py-2 text-sm font-medium text-public-muted transition hover:border-public-accent/50 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </Card>
    </div>
  );
}
