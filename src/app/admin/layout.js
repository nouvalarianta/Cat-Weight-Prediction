import Providers from '@/components/Providers';

export const metadata = {
  title: 'Admin — CatWeight AI',
  description: 'Admin dashboard for managing CatWeight AI predictions.',
};

export default function AdminLayout({ children }) {
  return <Providers>{children}</Providers>;
}
