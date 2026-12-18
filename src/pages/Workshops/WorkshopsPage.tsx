import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { workshopsService } from '../../services/workshopsService';
import type { WorkshopRecord } from '../../types/community';
import { WorkshopCard } from '../../components/Cards/WorkshopCard';
import {
  RegistrationModal,
  type RegistrationOption,
  type RegistrationSubmitPayload,
} from '../../components/Shared/RegistrationModal';
import { ErrorState, LoadingState } from '../../components/Shared/StatusStates';
import '../Shared/ProgramListing.css';

function isPastDeadline(deadline?: string): boolean {
  if (!deadline) return false;
  const today = new Date().toISOString().slice(0, 10);
  return deadline < today;
}

export function WorkshopsPage() {
  const { user } = useAuth();

  const [workshops, setWorkshops] = useState<WorkshopRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [initialWorkshopId, setInitialWorkshopId] = useState<string | undefined>(
    undefined
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const res = await workshopsService.listPublishedWorkshops();
    if (!res.ok) {
      setLoadError(res.error ?? 'Failed to load workshops.');
    } else {
      setWorkshops(res.items);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    return subscribeSyncTopics(
      ['workshops', 'all'],
      () => {
        void load();
      },
      ['workshops']
    );
  }, [load]);

  const openWorkshopOptions = useMemo<RegistrationOption[]>(
    () =>
      workshops
        .filter(
          (w) =>
            w.registrationStatus === 'open' &&
            !isPastDeadline(w.registrationDeadline)
        )
        .map((w) => ({
          id: w.id,
          title: w.title,
          dateLabel: w.workshopDate,
          registrationFee: w.registrationFee,
          paymentQrUrl: w.paymentQrUrl,
        })),
    [workshops]
  );

  const defaultValues = useMemo(
    () =>
      user
        ? {
          fullName: user.fullName,
          phoneNumber: user.phone,
          email: user.email,
          rollNumber: user.studentId,
        }
        : undefined,
    [user]
  );

  const openRegistrationModal = (workshop?: WorkshopRecord) => {
    setInitialWorkshopId(workshop?.id);
    setModalOpen(true);
  };

  const handleSubmitRegistration = async (
    payload: RegistrationSubmitPayload
  ) => {
    const res = await workshopsService.registerForWorkshop({
      workshopId: payload.targetId,
      workshopTitle: payload.targetTitle,
      userId: user?.id,
      values: payload.values,
    });
    return {
      ok: res.ok,
      source: res.data?.source,
      error: res.error,
    };
  };

  return (
    <div className="ndsc-program-page">
      <header className="ndsc-program-header">
        <div className="ndsc-container">
          <div className="ndsc-program-header__inner">
            <h1 className="ndsc-program-header__title">WORKSHOPS</h1>
          </div>
        </div>
      </header>

      <div className="ndsc-program-body">
        <div className="ndsc-container">
          {loading ? (
            <LoadingState label="Loading workshops..." />
          ) : loadError ? (
            <ErrorState description={loadError} />
          ) : workshops.length === 0 ? (
            <div className="ndsc-coming-soon">
              <h2 className="ndsc-coming-soon__heading">COMING SOON !</h2>
            </div>
          ) : (
            <div className="ndsc-grid ndsc-grid--3">
              {workshops.map((ws) => (
                <WorkshopCard
                  key={ws.id}
                  workshop={ws}
                  onRegisterClick={(item) => openRegistrationModal(item)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <RegistrationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        kind="workshop"
        options={openWorkshopOptions}
        initialTargetId={initialWorkshopId}
        defaultValues={defaultValues}
        onSubmitRegistration={handleSubmitRegistration}
      />
    </div>
  );
}
