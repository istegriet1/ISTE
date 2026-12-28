import { Outlet } from 'react-router-dom';
import PublicNavbar from '../components/public/PublicNavbar.jsx';
import PublicFooter from '../components/public/PublicFooter.jsx';

export default function PublicLayout() {
  return (
    <div className="public-grid-bg flex min-h-screen flex-col text-slate-100">
      <PublicNavbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}
