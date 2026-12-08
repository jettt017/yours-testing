import React, { useState, useEffect } from 'react';
import { SubmissionFormData, ValidationErrors, User } from '../types';
import { validateStep } from '../utils/validation';
import { ISubmissionRepository } from '../services/submissionRepository';
import { LogoLoader } from '../components/LogoLoader';
import { categoryService } from '../services/categoryService';
import { ConfirmModal } from '../components/ConfirmModal';

interface SubmitViewProps {
  repository: ISubmissionRepository;
  currentUser: User | null;
  onSuccess: (id: string, email: string) => void;
  onOpenAuth: (intent?: string) => void;
}

const STEPS = ['01 ABOUT', '02 ARTWORK', '03 CATEGORY', '04 SHARE', '05 REVIEW'];

export const SubmitView: React.FC<SubmitViewProps> = ({
  repository,
  currentUser,
  onSuccess,
  onOpenAuth,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [formData, setFormData] = useState<SubmissionFormData>({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    wa: '',
    inst: '',
    city: '',
    portfolio: '',
    bio: '',
    title: '',
    year: new Date().getFullYear().toString(),
    medium: '',
    desc: '',
    cat: '',
    link: '',
    collab_post: '',
    terms_accepted: false,
  });

  const [categories, setCategories] = useState<string[]>(() => categoryService.getCategories());
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    return categoryService.subscribe((updated) => {
      setCategories(updated);
    });
  }, []);

  useEffect(() => {
    if (currentUser) {
      setFormData((prev) => ({
        ...prev,
        name: prev.name || currentUser.name,
        email: prev.email || currentUser.email,
      }));
    }
  }, [currentUser]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isTermsOpen) {
        setIsTermsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTermsOpen]);

  if (!currentUser) {
    return (
      <main className="main-container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div className="glass-panel" style={{ padding: '48px 24px', maxWidth: '560px', margin: '0 auto' }}>
          <h2 className="font-headline" style={{ fontSize: '32px', margin: '0 0 12px', color: 'var(--cb)' }}>
            Sign in to submit
          </h2>
          <p style={{ color: 'var(--bk)', fontSize: '15px', marginBottom: '28px' }}>
            Please sign in to your creator account so you can submit your artwork and track its curation review automatically.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onOpenAuth('Sign in to submit your artwork.')}
          >
            [ SIGN IN / CREATE ACCOUNT ]
          </button>
        </div>
      </main>
    );
  }

  const handleInputChange = <K extends keyof SubmissionFormData>(
    field: K,
    value: SubmissionFormData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleNext = () => {
    const stepErrors = validateStep(currentStep, formData);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }

    setErrors({});
    setCurrentStep((prev) => Math.min(prev + 1, 4));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setErrors({});
    setCurrentStep((prev) => Math.max(prev - 1, 0));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep < 4) {
      handleNext();
      return;
    }

    // Final step submission
    setIsSubmitting(true);
    try {
      const { terms_accepted: _termsAccepted, collab_post, ...submissionPayload } = formData;
      const created = await repository.create({
        ...submissionPayload,
        collab_post: collab_post === 'with',
      });
      // Brief aesthetic pause to showcase the editorial logo loader animation
      await new Promise((resolve) => setTimeout(resolve, 1800));
      onSuccess(created.id, created.email);
    } catch (err) {
      console.error('Failed to submit artwork', err);
      setSubmitError('An error occurred while saving your submission. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="main-container">
      <h2 className="page-title">Submit your artwork</h2>
      <p className="page-subtitle">Fields marked * are required.</p>

      {/* Step Indicator (Desktop: 5 Columns) */}
      <div
        className="step-indicator-desktop"
        role="progressbar"
        aria-valuenow={currentStep + 1}
        aria-valuemin={1}
        aria-valuemax={5}
      >
        {STEPS.map((label, index) => {
          const isCurrent = index === currentStep;
          const isDone = index < currentStep;

          return (
            <div
              key={label}
              style={{
                borderTop: `2px solid ${isCurrent || isDone ? 'var(--cb)' : 'var(--ln)'}`,
                paddingTop: '10px',
                fontSize: '12px',
                fontWeight: isCurrent ? 700 : 500,
                color: isCurrent
                  ? 'var(--cb)'
                  : isDone
                  ? 'var(--bk)'
                  : 'var(--mt)',
                transition: 'all 0.2s ease',
              }}
            >
              {label}
            </div>
          );
        })}
      </div>

      {/* Step Indicator (Mobile: Sleek Progress Bar & Title) */}
      <div className="step-indicator-mobile" role="progressbar" aria-valuenow={currentStep + 1} aria-valuemin={1} aria-valuemax={5}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--cb)' }}>
            STEP {currentStep + 1} OF 5
          </span>
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--bk)' }}>
            {STEPS[currentStep]}
          </span>
        </div>
        <div style={{ width: '100%', height: '6px', borderRadius: '999px', background: 'var(--ln)', overflow: 'hidden' }}>
          <div
            style={{
              width: `${((currentStep + 1) / 5) * 100}%`,
              height: '100%',
              borderRadius: '999px',
              background: 'var(--cb)',
              transition: 'width 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </div>
      </div>

      {/* Single Form with State Kept Across Steps */}
      <form onSubmit={handleSubmit} noValidate className="glass-panel submit-form-panel">
        {/* Step 1: About */}
        {currentStep === 0 && (
          <div>
            <h3
              className="font-headline"
              style={{ fontSize: '24px', margin: '0 0 20px', color: 'var(--bk)' }}
            >
              About you
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '16px 20px',
              }}
            >
              <div>
                <label htmlFor="name" className="field-label">Full name *</label>
                <input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="e.g. Rani Wulandari"
                  className={errors.name ? 'is-invalid' : ''}
                />
                <div className="field-error">{errors.name}</div>
              </div>

              <div>
                <label htmlFor="email" className="field-label">Email *</label>
                <input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="you@mail.com"
                  className={errors.email ? 'is-invalid' : ''}
                />
                <div className="field-error">{errors.email}</div>
              </div>

              <div>
                <label htmlFor="wa" className="field-label">WhatsApp *</label>
                <input
                  id="wa"
                  type="tel"
                  value={formData.wa}
                  onChange={(e) => handleInputChange('wa', e.target.value)}
                  placeholder="+6281234567890"
                  className={errors.wa ? 'is-invalid' : ''}
                />
                <div className="field-error">{errors.wa}</div>
              </div>

              <div>
                <label htmlFor="inst" className="field-label">Institution</label>
                <input
                  id="inst"
                  type="text"
                  value={formData.inst}
                  onChange={(e) => handleInputChange('inst', e.target.value)}
                  placeholder="University, Studio, or Independent"
                />
                <div className="field-error" />
              </div>

              <div>
                <label htmlFor="city" className="field-label">City</label>
                <input
                  id="city"
                  type="text"
                  value={formData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  placeholder="e.g. Yogyakarta"
                />
                <div className="field-error" />
              </div>

              <div>
                <label htmlFor="portfolio" className="field-label">Instagram link *</label>
                <input
                  id="portfolio"
                  type="url"
                  value={formData.portfolio}
                  onChange={(e) => handleInputChange('portfolio', e.target.value)}
                  placeholder="https://instagram.com/username"
                  className={errors.portfolio ? 'is-invalid' : ''}
                />
                <div className="field-error">{errors.portfolio}</div>
              </div>
            </div>

            <div style={{ marginTop: '16px' }}>
              <label htmlFor="bio" className="field-label">Creator biodata *</label>
              <textarea
                id="bio"
                rows={5}
                value={formData.bio}
                onChange={(e) => handleInputChange('bio', e.target.value)}
                placeholder="Tell us about yourself, your artistic background, practice, and creative journey..."
                className={errors.bio ? 'is-invalid' : ''}
              />
              <div className="field-error">{errors.bio}</div>
            </div>
          </div>
        )}

        {/* Step 2: Artwork */}
        {currentStep === 1 && (
          <div>
            <h3
              className="font-headline"
              style={{ fontSize: '24px', margin: '0 0 20px', color: 'var(--bk)' }}
            >
              Your artwork
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '16px 20px',
                marginBottom: '16px',
              }}
            >
              <div>
                <label htmlFor="title" className="field-label">Title *</label>
                <input
                  id="title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder="Title of your piece"
                  className={errors.title ? 'is-invalid' : ''}
                />
                <div className="field-error">{errors.title}</div>
              </div>

              <div>
                <label htmlFor="year" className="field-label">Year</label>
                <input
                  id="year"
                  type="text"
                  value={formData.year}
                  onChange={(e) => handleInputChange('year', e.target.value)}
                  placeholder="2026"
                />
                <div className="field-error" />
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label htmlFor="medium" className="field-label">Medium</label>
              <input
                id="medium"
                type="text"
                value={formData.medium}
                onChange={(e) => handleInputChange('medium', e.target.value)}
                placeholder="Oil on canvas, 16mm film, generative audiovisual, etc."
              />
              <div className="field-error" />
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: '8px',
                  flexWrap: 'wrap',
                  marginBottom: '6px',
                }}
              >
                <label htmlFor="desc" className="field-label" style={{ marginBottom: 0 }}>
                  Concept / description *{' '}
                  <span style={{ fontWeight: 500, color: 'var(--mt)' }}>
                    (min. 100 characters)
                  </span>
                </label>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color:
                      formData.desc.trim().length >= 100
                        ? 'var(--cb)'
                        : errors.desc
                        ? 'var(--rd)'
                        : 'var(--mt)',
                  }}
                >
                  {formData.desc.trim().length} / 100 characters
                </span>
              </div>
              <textarea
                id="desc"
                rows={6}
                value={formData.desc}
                onChange={(e) => handleInputChange('desc', e.target.value)}
                placeholder="Describe your concept, context, process, and narrative (minimum 100 characters)..."
                className={errors.desc ? 'is-invalid' : ''}
              />
              <div className="field-error">{errors.desc}</div>
            </div>
          </div>
        )}

        {/* Step 3: Category */}
        {currentStep === 2 && (
          <div>
            <h3
              className="font-headline"
              style={{ fontSize: '24px', margin: '0 0 20px', color: 'var(--bk)' }}
            >
              Category
            </h3>
            <p style={{ margin: '0 0 16px', color: 'var(--mt)', fontSize: '14px' }}>
              Select the primary category that best defines this artwork:
            </p>

            <div className="category-grid-container">
              {categories.map((c) => {
                const isSelected = formData.cat === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      handleInputChange('cat', c);
                    }}
                    aria-pressed={isSelected}
                    style={{
                      border: isSelected ? '1px solid transparent' : '1px solid var(--panel-border)',
                      background: isSelected
                        ? 'linear-gradient(145deg, var(--cb-light), var(--cb))'
                        : 'var(--card-bg)',
                      backdropFilter: 'blur(12px)',
                      WebkitBackdropFilter: 'blur(12px)',
                      color: isSelected ? '#ffffff' : 'var(--bk)',
                      padding: '20px 16px',
                      borderRadius: '14px',
                      fontFamily: 'var(--font-body)',
                      fontWeight: 600,
                      fontSize: '15px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      minHeight: '80px',
                      display: 'flex',
                      alignItems: 'flex-end',
                      boxShadow: isSelected
                        ? '0 8px 20px rgba(0, 0, 114, 0.22), inset 0 0 0 1px rgba(255, 255, 255, 0.5)'
                        : '0 2px 8px rgba(0, 0, 0, 0.03)',
                      transition: 'transform 0.1s ease, box-shadow 0.15s ease',
                    }}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <div className="field-error" style={{ marginTop: '12px' }}>
              {errors.cat}
            </div>
          </div>
        )}

        {/* Step 4: Share */}
        {currentStep === 3 && (
          <div>
            <h3
              className="font-headline"
              style={{ fontSize: '24px', margin: '0 0 20px', color: 'var(--bk)' }}
            >
              Share your files
            </h3>
            <div>
              <label htmlFor="link" className="field-label">Google Drive URL *</label>
              <input
                id="link"
                type="url"
                value={formData.link}
                onChange={(e) => handleInputChange('link', e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                className={errors.link ? 'is-invalid' : ''}
              />
              <div className="field-error">{errors.link}</div>
            </div>

            <div
              style={{
                border: '1px dashed var(--cb)',
                padding: '16px 20px',
                borderRadius: '14px',
                backgroundColor: 'var(--tab-active-bg)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                marginTop: '16px',
                fontSize: '14px',
                lineHeight: 1.6,
              }}
            >
              <b style={{ color: 'var(--cb)', display: 'block', marginBottom: '4px' }}>
                Set sharing to "Anyone with the link can view."
              </b>
              Curators cannot open private files, and private links will be sent back for revision.
            </div>

            {/* Collaborative Post Option */}
            <div style={{ marginTop: '24px' }}>
              <label className="field-label" style={{ marginBottom: '8px' }}>
                yours community Instagram publication *
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '12px',
                }}
              >
                {[
                  {
                    value: 'with' as const,
                    title: 'With collaborative post',
                    desc: 'Publish on yours community Instagram with a collaborative post invite to your Instagram account.',
                  },
                  {
                    value: 'without' as const,
                    title: 'Without collaborative post',
                    desc: 'Publish on yours community Instagram as a standard curated post (credit mentioned in caption).',
                  },
                ].map((opt) => {
                  const isSelected = formData.collab_post === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleInputChange('collab_post', opt.value)}
                      aria-pressed={isSelected}
                      style={{
                        border: isSelected
                          ? '1.5px solid var(--cb)'
                          : errors.collab_post
                          ? '1px solid var(--rd)'
                          : '1px solid var(--ln)',
                        background: isSelected ? 'var(--tab-active-bg)' : 'var(--card-bg)',
                        backdropFilter: 'blur(12px)',
                        WebkitBackdropFilter: 'blur(12px)',
                        color: 'var(--bk)',
                        padding: '16px',
                        borderRadius: '14px',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        transition: 'border-color 0.15s ease, background-color 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span
                          style={{
                            width: '16px',
                            height: '16px',
                            borderRadius: '50%',
                            border: `2px solid ${isSelected ? 'var(--cb)' : 'var(--mt)'}`,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {isSelected && (
                            <span
                              style={{
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                background: 'var(--cb)',
                              }}
                            />
                          )}
                        </span>
                        <span style={{ fontWeight: 700, fontSize: '14px', color: isSelected ? 'var(--cb)' : 'var(--bk)' }}>
                          {opt.title}
                        </span>
                      </div>
                      <span style={{ fontSize: '12.5px', lineHeight: 1.5, color: 'var(--mt)', paddingLeft: '26px' }}>
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="field-error">{errors.collab_post}</div>
            </div>

            {/* Terms & Conditions Checkbox */}
            <div style={{ marginTop: '16px' }}>
              <label
                htmlFor="terms_accepted"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '14px 16px',
                  borderRadius: '14px',
                  border: errors.terms_accepted
                    ? '1px solid var(--rd)'
                    : '1px solid var(--ln)',
                  background: 'var(--card-bg)',
                  cursor: 'pointer',
                  fontSize: '13.5px',
                  lineHeight: 1.55,
                  color: 'var(--bk)',
                }}
              >
                <input
                  id="terms_accepted"
                  type="checkbox"
                  checked={formData.terms_accepted}
                  onChange={(e) => handleInputChange('terms_accepted', e.target.checked)}
                  style={{
                    width: '18px',
                    height: '18px',
                    marginTop: '2px',
                    accentColor: 'var(--cb)',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                />
                <span>
                  I confirm that this artwork is my original work and agree to the{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsTermsOpen(true);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--cb)',
                      fontWeight: 700,
                      textDecoration: 'underline',
                      cursor: 'pointer',
                      font: 'inherit',
                    }}
                  >
                    Terms &amp; Conditions
                  </button>{' '}
                  for curation and publication on yours community. *
                </span>
              </label>
              <div className="field-error">{errors.terms_accepted}</div>
            </div>
          </div>
        )}

        {/* Step 5: Review */}
        {currentStep === 4 && (
          <div>
            <h3
              className="font-headline"
              style={{ fontSize: '24px', margin: '0 0 20px', color: 'var(--bk)' }}
            >
              Review your submission
            </h3>

            <div className="table-container" style={{ margin: '16px 0' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  background: 'transparent',
                }}
              >
                <tbody>
                  {[
                    ['Name', formData.name],
                    ['Email', formData.email],
                    ['WhatsApp', formData.wa],
                    ['Institution', formData.inst],
                    ['City', formData.city],
                    ['Instagram Link', formData.portfolio],
                    ['Creator Biodata', formData.bio],
                    ['Title', formData.title],
                    ['Year', formData.year],
                    ['Medium', formData.medium],
                    ['Description', formData.desc],
                    ['Category', formData.cat],
                    ['Drive URL', formData.link],
                    [
                      'Collaborative Post',
                      formData.collab_post === 'with'
                        ? 'With collaborative post (yours community Instagram)'
                        : formData.collab_post === 'without'
                        ? 'Without collaborative post'
                        : '—',
                    ],
                  ].map(([label, val]) => (
                    <tr key={label} style={{ borderBottom: '1px solid var(--ln)' }}>
                      <td
                        style={{
                          padding: '12px 10px',
                          color: 'var(--mt)',
                          fontWeight: 700,
                          width: '32%',
                          verticalAlign: 'top',
                        }}
                      >
                        {label}
                      </td>
                      <td
                        style={{
                          padding: '12px 10px',
                          color: 'var(--bk)',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                          verticalAlign: 'top',
                        }}
                      >
                        {val ? String(val) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '32px',
            gap: '12px',
          }}
        >
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleBack}
            disabled={currentStep === 0}
            style={{
              opacity: currentStep === 0 ? 0.35 : 1,
              cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            [ ← BACK ]
          </button>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? 'Submitting...'
              : currentStep === 4
              ? '[ SEND ARTWORK ↗ ]'
              : '[ NEXT → ]'}
          </button>
        </div>
      </form>

      {/* Editorial Logo Loader Overlay */}
      {isSubmitting && (
        <LogoLoader
          fullScreen
          label="Mendaftarkan karya seni Anda ke kurator..."
        />
      )}

      {/* Custom Error Alert Dialog */}
      <ConfirmModal
        isOpen={!!submitError}
        title="Submission Error"
        message={submitError || ''}
        type="alert"
        confirmLabel="OK"
        onConfirm={() => setSubmitError(null)}
      />

      {/* Terms & Conditions Modal */}
      {isTermsOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10005,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(20, 22, 31, 0.5)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            padding: '16px',
            animation: 'modalBackdropFade 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="terms-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsTermsOpen(false);
            }
          }}
        >
          <div
            className="glass-panel"
            style={{
              width: 'min(560px, 100%)',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              padding: '28px',
              borderRadius: '24px',
              position: 'relative',
              boxShadow: '0 24px 64px rgba(0, 0, 70, 0.25)',
              animation: 'modalDialogPop 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '16px',
              }}
            >
              <h3
                id="terms-modal-title"
                className="font-headline"
                style={{ margin: 0, fontSize: '24px', color: 'var(--cb)' }}
              >
                Terms &amp; Conditions
              </h3>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setIsTermsOpen(false)}
                aria-label="Close Terms & Conditions"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div
              style={{
                overflowY: 'auto',
                paddingRight: '4px',
                fontSize: '14px',
                lineHeight: 1.65,
                color: 'var(--bk)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <p style={{ margin: 0, color: 'var(--mt)' }}>
                By submitting your artwork to <strong>yours community</strong>, you acknowledge and agree to the following terms:
              </p>
              <div>
                <strong style={{ color: 'var(--bk)' }}>1. Originality &amp; Intellectual Property</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--mt)' }}>
                  You confirm that the submitted artwork, concept description, and supporting materials are your original creation or that you hold full rights and permissions to submit them. Copyright remains entirely yours.
                </p>
              </div>
              <div>
                <strong style={{ color: 'var(--bk)' }}>2. Editorial Curation &amp; Publication</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--mt)' }}>
                  Submission does not guarantee publication. Our curators review every entry and may approve, request revisions, or decline works at their editorial discretion. Once approved, you grant yours community a non-exclusive right to showcase the work on our platform and social channels with full creator attribution.
                </p>
              </div>
              <div>
                <strong style={{ color: 'var(--bk)' }}>3. Instagram Collaborative Post</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--mt)' }}>
                  If you choose <em>With collaborative post</em>, make sure the Instagram account link you submitted is active and allows collaboration invites. Choosing <em>Without collaborative post</em> means your work will still be credited in the post caption.
                </p>
              </div>
              <div>
                <strong style={{ color: 'var(--bk)' }}>4. File Access &amp; Communication</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--mt)' }}>
                  Your Google Drive link must remain accessible (&ldquo;Anyone with the link can view&rdquo;) throughout the curation process. Curators may contact you via the email or WhatsApp number provided if revisions or clarifications are needed.
                </p>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                gap: '10px',
                marginTop: '20px',
                paddingTop: '16px',
                borderTop: '1px solid var(--ln)',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  handleInputChange('terms_accepted', true);
                  setIsTermsOpen(false);
                }}
              >
                [ I AGREE &amp; CLOSE ]
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsTermsOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
