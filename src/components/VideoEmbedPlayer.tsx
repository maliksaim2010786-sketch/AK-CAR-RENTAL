import React from 'react';

export interface ParsedVideoSource {
  kind: 'youtube' | 'vimeo' | 'direct';
  src: string;
}

export function parseVideoUrl(rawUrl: string): ParsedVideoSource | null {
  const url = rawUrl.trim();
  if (!url) return null;

  // YouTube
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/i
  );
  if (ytMatch?.[1]) {
    return {
      kind: 'youtube',
      src: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}`,
    };
  }

  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d{5,})/i);
  if (vimeoMatch?.[1]) {
    return {
      kind: 'vimeo',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  if (
    url.startsWith('https://') ||
    url.startsWith('http://') ||
    url.startsWith('/assets/') ||
    url.startsWith('/src/assets/') ||
    url.startsWith('data:video/')
  ) {
    return { kind: 'direct', src: url };
  }

  return null;
}

interface VideoEmbedPlayerProps {
  videoUrl: string;
  posterImage?: string;
  title?: string;
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
  backgroundMode?: boolean;
  className?: string;
}

export const VideoEmbedPlayer: React.FC<VideoEmbedPlayerProps> = ({
  videoUrl,
  posterImage,
  title = 'Showcase Video',
  autoplay = false,
  muted = true,
  loop = true,
  backgroundMode = false,
  className = '',
}) => {
  const parsed = parseVideoUrl(videoUrl);
  if (!parsed) return null;

  if (parsed.kind === 'youtube') {
    const params = new URLSearchParams({
      rel: '0',
      modestbranding: '1',
      autoplay: autoplay || backgroundMode ? '1' : '0',
      mute: muted || backgroundMode ? '1' : '0',
      loop: loop ? '1' : '0',
      controls: backgroundMode ? '0' : '1',
    });
    return (
      <iframe
        src={`${parsed.src}?${params.toString()}`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen={!backgroundMode}
        className={`w-full h-full border-0 ${backgroundMode ? 'pointer-events-none scale-125' : ''} ${className}`}
      />
    );
  }

  if (parsed.kind === 'vimeo') {
    const params = new URLSearchParams({
      autoplay: autoplay || backgroundMode ? '1' : '0',
      muted: muted || backgroundMode ? '1' : '0',
      loop: loop ? '1' : '0',
      background: backgroundMode ? '1' : '0',
    });
    return (
      <iframe
        src={`${parsed.src}?${params.toString()}`}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen={!backgroundMode}
        className={`w-full h-full border-0 ${backgroundMode ? 'pointer-events-none scale-125' : ''} ${className}`}
      />
    );
  }

  return (
    <video
      src={parsed.src}
      poster={posterImage || undefined}
      autoPlay={autoplay || backgroundMode}
      muted={muted || backgroundMode}
      loop={loop}
      controls={!backgroundMode}
      playsInline
      className={`w-full h-full object-cover ${className}`}
    />
  );
};
