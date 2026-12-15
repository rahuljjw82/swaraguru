import React, { useState } from 'react';
import { CUSTOM_SKETCHES, PERSONAL_MEMORIES } from '../music/gallery';
import { Sparkles, Camera, Palette, Check, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface RockstarGalleryProps {
  studentName: string;
  activeAvatarSrc: string;
  onSelectAvatar: (src: string) => void;
}

type LightboxItem = {
  src: string;
  title: string;
  caption: string;
  isSketchFilter?: boolean;
};

export const RockstarGallery: React.FC<RockstarGalleryProps> = ({
  studentName,
  activeAvatarSrc,
  onSelectAvatar,
}) => {
  const [sketchFilterOn, setSketchFilterOn] = useState(false);
  const [lightboxList, setLightboxList] = useState<LightboxItem[]>([]);
  const [lightboxIdx, setLightboxIdx] = useState<number>(-1);

  const openSketchLightbox = (index: number) => {
    setLightboxList(
      CUSTOM_SKETCHES.map((s) => ({
        src: s.src,
        title: s.title,
        caption: s.caption,
        isSketchFilter: false,
      }))
    );
    setLightboxIdx(index);
  };

  const openMemoryLightbox = (index: number) => {
    setLightboxList(
      PERSONAL_MEMORIES.map((m) => ({
        src: m.src,
        title: m.title,
        caption: m.caption,
        isSketchFilter: sketchFilterOn,
      }))
    );
    setLightboxIdx(index);
  };

  const activeLightbox = lightboxIdx >= 0 ? lightboxList[lightboxIdx] : null;

  return (
    <section className="studio-card rockstar-gallery-card">
      {/* Part 1: 5 Custom Hand-Drawn Musician Sketches */}
      <div className="section-top-bar">
        <div>
          <span className="coach-badge">
            <Sparkles size={14} /> {studentName.toUpperCase()}&apos;S CUSTOM MUSICIAN SKETCHES
          </span>
          <h3 className="sub-heading" style={{ marginTop: 4 }}>
            Your 5-Piece Rockstar Sketch Collection
          </h3>
          <p className="section-sub">
            Click any sketch to view full-screen or set it as your studio profile badge!
          </p>
        </div>
      </div>

      <div className="sketches-showcase-grid">
        {CUSTOM_SKETCHES.map((sk, idx) => {
          const isSelected = activeAvatarSrc === sk.src;
          return (
            <div key={sk.id} className={`sketch-card ${isSelected ? 'selected' : ''}`}>
              <div className="sketch-card-img-wrap" onClick={() => openSketchLightbox(idx)}>
                <img src={sk.src} alt={sk.title} className="sketch-card-img" loading="lazy" />
                <span className="sketch-card-badge">{sk.badge}</span>
              </div>
              <div className="sketch-card-body">
                <div className="sketch-card-title">{sk.title}</div>
                <p className="sketch-card-cap">{sk.caption}</p>
                <button
                  className={`btn-sm ${isSelected ? 'btn-emerald' : 'btn-ghost'}`}
                  style={{ width: '100%', marginTop: 'auto' }}
                  onClick={() => onSelectAvatar(sk.src)}
                >
                  {isSelected ? (
                    <>
                      <Check size={14} /> Active Profile Badge
                    </>
                  ) : (
                    <span>Use as Profile Badge</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Part 2: Complete 13-Photo Personal Motivation Wall */}
      <div className="memory-wall-header">
        <div>
          <h3 className="sub-heading">
            My Journey &amp; Inspiration Wall ({PERSONAL_MEMORIES.length} Moments)
          </h3>
          <p className="section-sub">
            Toggle between Artistic Pencil-Sketch style and Vibrant Original Photos anytime!
          </p>
        </div>

        <div className="seg-group" role="group" aria-label="Photo display style">
          <button
            className={`seg-btn ${sketchFilterOn ? 'active' : ''}`}
            onClick={() => setSketchFilterOn(true)}
          >
            <Palette size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Pencil Sketch Look
          </button>
          <button
            className={`seg-btn ${!sketchFilterOn ? 'active' : ''}`}
            onClick={() => setSketchFilterOn(false)}
          >
            <Camera size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Original Color
          </button>
        </div>
      </div>

      <div className="memory-wall-grid">
        {PERSONAL_MEMORIES.map((mem, idx) => (
          <div
            key={mem.id}
            className="memory-polaroid-card"
            onClick={() => openMemoryLightbox(idx)}
          >
            <div className="memory-img-frame">
              <img
                src={mem.src}
                alt={mem.title}
                className={`memory-img ${sketchFilterOn ? 'pencil-sketch-filter' : ''}`}
                loading="lazy"
              />
              <span className="memory-tag">{mem.tag}</span>
            </div>
            <div className="memory-meta">
              <div className="memory-title">{mem.title}</div>
              <div className="memory-cap">{mem.caption}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {activeLightbox && (
        <div
          className="modal-backdrop"
          onClick={() => setLightboxIdx(-1)}
          role="dialog"
          aria-modal="true"
          aria-label={activeLightbox.title}
        >
          <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              className="lightbox-close"
              onClick={() => setLightboxIdx(-1)}
              aria-label="Close preview"
            >
              <X size={20} />
            </button>

            <div className="lightbox-img-stage">
              <button
                className="lightbox-nav prev"
                onClick={() =>
                  setLightboxIdx((i) => (i - 1 + lightboxList.length) % lightboxList.length)
                }
                aria-label="Previous image"
              >
                <ChevronLeft size={22} />
              </button>

              <img
                src={activeLightbox.src}
                alt={activeLightbox.title}
                className={`lightbox-img ${activeLightbox.isSketchFilter ? 'pencil-sketch-filter' : ''}`}
              />

              <button
                className="lightbox-nav next"
                onClick={() => setLightboxIdx((i) => (i + 1) % lightboxList.length)}
                aria-label="Next image"
              >
                <ChevronRight size={22} />
              </button>
            </div>

            <div className="lightbox-caption-bar">
              <div>
                <strong>{activeLightbox.title}</strong>
                <p>{activeLightbox.caption}</p>
              </div>
              <span className="meta-chip">
                {lightboxIdx + 1} / {lightboxList.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
