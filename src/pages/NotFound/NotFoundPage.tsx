import { Compass } from 'lucide-react';
import { SectionContainer } from '../../components/Shared/SectionContainer';
import { EmptyState } from '../../components/Shared/StatusStates';
import { Button } from '../../components/Buttons/Button';

export function NotFoundPage() {
  return (
    <SectionContainer narrow>
      <EmptyState
        icon={<Compass size={22} />}
        title="404 — Page Not Found"
        description="The requested page could not be found."
        action={
          <Button to="/" variant="primary">
            Back to Home
          </Button>
        }
      />
    </SectionContainer>
  );
}
