import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';

export function HomePage() {
  return (
    <PageContainer>
      <EmptyState
        title="Mis juegos de mesa"
        description="Muy pronto podrás guardar tus juegos y registrar tus partidas aquí."
      />
    </PageContainer>
  );
}
