import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Mail,
  MessageSquare,
  Phone,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscribeSyncTopics } from '../../lib/syncBus';
import {
  contactService,
  type ContactMessageRecord,
} from '../../services/contactService';
import { Button } from '../../components/Buttons/Button';
import { Card } from '../../components/Cards/Card';
import { EmptyState, LoadingState } from '../../components/Shared/StatusStates';

function formatTimestamp(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function AdminContactPage() {
  const { isBackendConfigured, missingConfigMessage } = useAuth();

  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [filter, setFilter] = useState<'all' | 'new' | 'resolved'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadMessages = useCallback(async () => {
    if (!isBackendConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const res = await contactService.listContactMessages();
    if (!res.ok) {
      setError(res.error ?? 'Failed to load contact messages.');
    } else {
      setMessages(res.items);
    }
    setLoading(false);
  }, [isBackendConfigured]);

  useEffect(() => {
    void loadMessages();
    return subscribeSyncTopics(
      ['all'],
      () => {
        void loadMessages();
      },
      ['contact_messages']
    );
  }, [loadMessages]);

  const counts = useMemo(() => {
    const newCount = messages.filter((m) => m.status === 'new').length;
    const resolvedCount = messages.length - newCount;
    return {
      total: messages.length,
      newCount,
      resolvedCount,
    };
  }, [messages]);

  const filteredMessages = useMemo(() => {
    if (filter === 'all') return messages;
    return messages.filter((m) => m.status === filter);
  }, [messages, filter]);

  const handleToggleStatus = async (item: ContactMessageRecord) => {
    setError('');
    setFeedback('');
    const res = await contactService.toggleMessageStatus(item.id, item.status);
    if (!res.ok) {
      setError(res.error ?? 'Failed to update status.');
      return;
    }
    setFeedback(res.message ?? 'Message status updated.');
    await loadMessages();
  };

  const handleDelete = async (id: string) => {
    setError('');
    setFeedback('');
    const res = await contactService.deleteContactMessage(id);
    if (!res.ok) {
      setError(res.error ?? 'Failed to delete message.');
      return;
    }
    setFeedback(res.message ?? 'Message deleted.');
    await loadMessages();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--admin-text-primary)' }}>
          Contact &amp; Complaints
        </h1>
        <p style={{ color: 'var(--admin-text-secondary)', marginTop: '0.25rem', maxWidth: 680 }}>
          Messages and complaints submitted from the public Contact page are recorded here with student contact details.
        </p>
      </div>

      {!isBackendConfigured && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage}
        </div>
      )}

      <div className="ndsc-grid ndsc-grid--3">
        <Card interactive={false}>
          <span className="ndsc-badge">Total</span>
          <h2 className="ndsc-card__title">{counts.total} Submissions</h2>
          <p className="ndsc-card__body">All inquiries and complaints received.</p>
        </Card>
        <Card interactive={false}>
          <span className="ndsc-badge">Pending</span>
          <h2 className="ndsc-card__title">{counts.newCount} New</h2>
          <p className="ndsc-card__body">Awaiting follow-up from NDSC team.</p>
        </Card>
        <Card interactive={false}>
          <span className="ndsc-badge">Completed</span>
          <h2 className="ndsc-card__title">{counts.resolvedCount} Resolved</h2>
          <p className="ndsc-card__body">Marked resolved by an administrator.</p>
        </Card>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <Button
          size="sm"
          variant={filter === 'all' ? 'primary' : 'secondary'}
          onClick={() => setFilter('all')}
        >
          All ({counts.total})
        </Button>
        <Button
          size="sm"
          variant={filter === 'new' ? 'primary' : 'secondary'}
          onClick={() => setFilter('new')}
        >
          New ({counts.newCount})
        </Button>
        <Button
          size="sm"
          variant={filter === 'resolved' ? 'primary' : 'secondary'}
          onClick={() => setFilter('resolved')}
        >
          Resolved ({counts.resolvedCount})
        </Button>
      </div>

      {error && <div className="ndsc-alert ndsc-alert--error">{error}</div>}
      {feedback && <div className="ndsc-alert ndsc-alert--success">{feedback}</div>}

      {loading ? (
        <LoadingState label="Loading contact messages..." />
      ) : filteredMessages.length === 0 ? (
        <EmptyState
          icon={<MessageSquare size={22} />}
          title={
            filter === 'all'
              ? 'No contact messages yet'
              : `No ${filter} contact messages`
          }
          description="When a student sends a message or raises a complaint on the Contact page, their details will appear here automatically."
        />
      ) : (
        <div className="ndsc-admin-table-wrap">
          <table className="ndsc-admin-table">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Mobile</th>
                <th>Email</th>
                <th>Message / Complaint</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMessages.map((item) => (
                <tr key={item.id}>
                  <td>{item.fullName}</td>
                  <td>
                    <a
                      href={`tel:${item.mobile}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        color: 'inherit',
                        textDecoration: 'underline',
                      }}
                    >
                      <Phone size={13} aria-hidden="true" />
                      <span>{item.mobile}</span>
                    </a>
                  </td>
                  <td>
                    <a
                      href={`mailto:${item.email}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        color: 'inherit',
                        textDecoration: 'underline',
                      }}
                    >
                      <Mail size={13} aria-hidden="true" />
                      <span>{item.email}</span>
                    </a>
                  </td>
                  <td style={{ maxWidth: 340, whiteSpace: 'pre-wrap' }}>
                    {item.message}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {formatTimestamp(item.createdAt)}
                  </td>
                  <td>
                    <span className="ndsc-badge">
                      {item.status === 'resolved' ? 'Resolved' : 'New'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={
                          item.status === 'new' ? (
                            <CheckCircle2 size={13} />
                          ) : (
                            <RotateCcw size={13} />
                          )
                        }
                        onClick={() => void handleToggleStatus(item)}
                      >
                        {item.status === 'new' ? 'Mark Resolved' : 'Reopen'}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Trash2 size={13} />}
                        onClick={() => void handleDelete(item.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
