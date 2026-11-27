export interface ParsedVideoSource {
  kind: 'direct' | 'youtube' | 'vimeo' | 'invalid';
  src: string;
}

export function parseVideoSource(rawUrl?: string): ParsedVideoSource {
  const url = (rawUrl || '').trim();
  if (!url) return { kind: 'invalid', src: '' };

  if (url.startsWith('/') && !url.startsWith('//')) {
    return { kind: 'direct', src: url };
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { kind: 'invalid', src: '' };
    }

    const host = parsed.hostname.toLowerCase();

    // YouTube watch, short, shorts, or embed URLs
    if (host.includes('youtube.com') || host === 'youtu.be') {
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = parsed.pathname.slice(1).split('/')[0];
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.slice('/embed/'.length).split('/')[0];
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.slice('/shorts/'.length).split('/')[0];
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          kind: 'youtube',
          src: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
        };
      }
    }

    // Vimeo URLs
    if (host === 'vimeo.com' || host.endsWith('.vimeo.com')) {
      const match = parsed.pathname.match(/\/(?:video\/)?(\d{5,15})/);
      if (match) {
        return {
          kind: 'vimeo',
          src: `https://player.vimeo.com/video/${match[1]}`,
        };
      }
    }

    return { kind: 'direct', src: parsed.href };
  } catch {
    return { kind: 'invalid', src: '' };
  }
}

export function isVideoAssetUrl(url?: string, mimeType?: string): boolean {
  if (mimeType && mimeType.startsWith('video/')) return true;
  if (!url) return false;
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}
