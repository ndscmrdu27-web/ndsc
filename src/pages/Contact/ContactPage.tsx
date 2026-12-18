import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { contactService } from '../../services/contactService';
import { PageHeader } from '../../components/Shared/PageHeader';
import { SectionContainer } from '../../components/Shared/SectionContainer';
import { Card } from '../../components/Cards/Card';
import { Button } from '../../components/Buttons/Button';
import { Modal } from '../../components/Shared/Modal';

export function ContactPage() {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !mobile.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, mobile number, email address, and message.');
      return;
    }

    setSubmitting(true);
    const res = await contactService.submitContactMessage({
      fullName: name,
      mobile,
      email,
      message,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Failed to send your message. Please try again.');
      return;
    }

    setName('');
    setMobile('');
    setEmail('');
    setMessage('');
    setPopupOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Contact"
        description="Reach out to Nova DataScience Community for event questions, faculty coordination, or workshop inquiries."
      />

      <SectionContainer>
        <div className="ndsc-grid ndsc-grid--2">
          <Card interactive={false}>
            <h2 className="ndsc-card__title" style={{ fontSize: '1.15rem' }}>
              Send a Message
            </h2>

            {error && (
              <div className="ndsc-alert ndsc-alert--error" role="alert">
                {error}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              noValidate
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <label className="ndsc-field">
                <span className="ndsc-field__label">Full Name</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Mobile Number</span>
                <input
                  type="tel"
                  className="ndsc-input"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="Enter your mobile number"
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Email Address</span>
                <input
                  type="email"
                  className="ndsc-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  required
                />
              </label>

              <label className="ndsc-field">
                <span className="ndsc-field__label">Message</span>
                <textarea
                  rows={4}
                  className="ndsc-textarea"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your inquiry or complaint here"
                  required
                />
              </label>

              <div>
                <Button
                  type="submit"
                  variant="primary"
                  icon={<Send size={15} />}
                  disabled={submitting}
                >
                  {submitting ? 'Sending...' : 'Send Inquiry'}
                </Button>
              </div>
            </form>
          </Card>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <Card interactive={false}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-accent)' }}>
                <Mail size={19} />
                <h3 className="ndsc-card__title">Community Email</h3>
              </div>
              <p className="ndsc-card__body">
                <a
                  href="mailto:ndscmrdu27@gmail.com"
                  style={{ color: 'inherit', textDecoration: 'underline' }}
                >
                  ndscmrdu27@gmail.com
                </a>
              </p>
            </Card>

            <Card interactive={false}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-accent)' }}>
                <Phone size={19} />
                <h3 className="ndsc-card__title">Contact Number</h3>
              </div>
              <p className="ndsc-card__body">
                <a
                  href="tel:+919182061957"
                  style={{ color: 'inherit', textDecoration: 'underline' }}
                >
                  +91 9182061957
                </a>
              </p>
            </Card>

            <Card interactive={false}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-accent)' }}>
                <MapPin size={19} />
                <h3 className="ndsc-card__title">Department</h3>
              </div>
              <p className="ndsc-card__body">
                Department of CSE - Data Science
              </p>
            </Card>
          </div>
        </div>
      </SectionContainer>

      <Modal
        open={popupOpen}
        onClose={() => setPopupOpen(false)}
        title="Sent !"
        footer={
          <Button variant="white" onClick={() => setPopupOpen(false)}>
            OK
          </Button>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-accent)' }}>
            <CheckCircle2 size={22} />
            <h4 style={{ fontSize: '1.15rem', color: 'var(--text-primary)' }}>
              Sent !<br></br> our members will reach you soon
            </h4>
          </div>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            For immediate action contact :{' '}
            <a
              href="tel:+919182061957"
              style={{ color: 'var(--text-accent)', fontWeight: 600, textDecoration: 'underline' }}
            >
              +91 9182061957
            </a><br></br>
            <a>Shiva Shankar (Community President)</a>
          </p>
        </div>
      </Modal>
    </>
  );
}
