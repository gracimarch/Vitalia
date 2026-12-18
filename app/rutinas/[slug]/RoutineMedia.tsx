'use client';

import { useRef, useState } from 'react';

type RoutineImageProps = {
  src: string;
  alt: string;
  className?: string;
};

export function RoutineImage({ src, alt, className }: RoutineImageProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <img
      src={src}
      alt={alt}
      className={`${className ?? ''}${loaded ? ' is-loaded' : ''}`}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(true)}
    />
  );
}

type RoutineVideoPreviewProps = {
  src: string;
  className?: string;
};

export function RoutineVideoPreview({ src, className }: RoutineVideoPreviewProps) {
  const [loaded, setLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <video
      ref={videoRef}
      className={`${className ?? ''}${loaded ? ' is-loaded' : ''}`}
      src={`${src}#t=0.1`}
      preload="metadata"
      muted
      playsInline
      tabIndex={-1}
      onLoadedMetadata={() => {
        const video = videoRef.current;
        if (video && video.currentTime < 0.1) {
          try {
            video.currentTime = 0.1;
          } catch {
            // ignore seek errors
          }
        }
      }}
      onSeeked={() => setLoaded(true)}
      onLoadedData={() => setLoaded(true)}
      onError={() => setLoaded(true)}
    />
  );
}
