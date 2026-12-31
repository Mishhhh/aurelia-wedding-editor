import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import type { GalleryItem } from '../../types/schema';

export interface GallerySectionProps {
  items: GalleryItem[];
  themeStyle?: CSSProperties;
}

export function GallerySection({ items, themeStyle }: GallerySectionProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const validItems = items.filter((item) => item && item.url?.trim());

  const closeModal = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev !== null) {
        const trigger = triggerRefs.current[prev];
        window.requestAnimationFrame(() => trigger?.focus());
      }
      return null;
    });
  }, []);

  const showPrev = useCallback(() => {
    if (validItems.length === 0) return;
    setActiveIndex((prev) =>
      prev === null ? 0 : (prev - 1 + validItems.length) % validItems.length,
    );
  }, [validItems.length]);

  const showNext = useCallback(() => {
    if (validItems.length === 0) return;
    setActiveIndex((prev) =>
      prev === null ? 0 : (prev + 1) % validItems.length,
    );
  }, [validItems.length]);

  useEffect(() => {
    if (activeIndex === null) return undefined;
    window.requestAnimationFrame(() => closeBtnRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        showPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        showNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, closeModal, showPrev, showNext]);

  // Keep activeIndex valid if gallery items are deleted in the editor
  useEffect(() => {
    if (activeIndex !== null && activeIndex >= validItems.length) {
      setActiveIndex(validItems.length > 0 ? validItems.length - 1 : null);
    }
  }, [activeIndex, validItems.length]);

  if (validItems.length === 0) return null;

  const activeItem = activeIndex !== null ? validItems[activeIndex] : null;

  const lightboxNode =
    activeItem && activeIndex !== null ? (
      <div
        className="inv-lightbox"
        role="dialog"
        aria-modal="true"
        aria-label={activeItem.caption || 'Gallery photo preview'}
        style={themeStyle}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}
      >
        <button
          ref={closeBtnRef}
          type="button"
          className="inv-lightbox-close"
          onClick={closeModal}
          aria-label="Close gallery preview"
        >
          <X size={20} aria-hidden="true" />
        </button>

        <div className="inv-lightbox-stage">
          {validItems.length > 1 && (
            <button
              type="button"
              className="inv-lightbox-nav"
              onClick={showPrev}
              aria-label="Previous photo"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
          )}

          <img
            src={activeItem.url}
            alt={activeItem.caption || `Gallery photo ${activeIndex + 1}`}
            className="inv-lightbox-img"
          />

          {validItems.length > 1 && (
            <button
              type="button"
              className="inv-lightbox-nav"
              onClick={showNext}
              aria-label="Next photo"
            >
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="inv-lightbox-meta">
          {activeItem.caption?.trim() && (
            <p className="inv-lightbox-caption">{activeItem.caption}</p>
          )}
          <p className="inv-lightbox-counter">
            {activeIndex + 1} / {validItems.length}
          </p>
        </div>
      </div>
    ) : null;

  return (
    <section className="inv-section" aria-label="Photo Gallery">
      <div className="inv-section-header">
        <p className="inv-eyebrow">Captured Moments</p>
        <h2 className="inv-section-title">Celebration Gallery</h2>
        <div className="inv-divider" aria-hidden="true">
          <span className="inv-divider-diamond" />
        </div>
      </div>

      <div className="inv-gallery-grid">
        {validItems.map((item, idx) => (
          <button
            key={item.id || `${item.url}-${idx}`}
            ref={(el) => {
              triggerRefs.current[idx] = el;
            }}
            type="button"
            className="inv-gallery-item"
            onClick={() => setActiveIndex(idx)}
            aria-label={`Open photo: ${item.caption || `Photo ${idx + 1}`}`}
          >
            <img
              src={item.url}
              alt={item.caption || `Gallery photo ${idx + 1}`}
              loading="lazy"
              className="inv-gallery-img"
            />
            <span className="inv-gallery-overlay">
              <span className="inv-gallery-caption">
                {item.caption || `Moment ${idx + 1}`}
              </span>
              <Maximize2 size={14} className="inv-gallery-zoom-icon" aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>

      {lightboxNode &&
        (typeof document !== 'undefined'
          ? createPortal(lightboxNode, document.body)
          : lightboxNode)}
    </section>
  );
}

export default GallerySection;
