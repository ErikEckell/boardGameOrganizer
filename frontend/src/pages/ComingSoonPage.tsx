import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';

interface ComingSoonPageProps {
  title: string;
  description: string;
}

/** Temporary page for sections that are not built yet. */
export function ComingSoonPage({ title, description }: ComingSoonPageProps) {
  return (
    <PageContainer title={title}>
      <EmptyState title="Estamos preparando esta sección" description={description} />
    </PageContainer>
  );
}
