'use client';

import React, { useState } from 'react';

interface YoutubeViewerProps {
  url: string;
  title: string;
  onClose: () => void;
}

/**
 * Fullscreen Video Viewer supporting both YouTube embeds and local HTML5 videos (/fallback/sample.mp4).
 */
export default function YoutubeViewer({ url, title, onClose }: YoutubeViewerProps) {
  const [useLocalVideo, setUseLocalVideo] = useState(false);
  const [hasError, setHasError] = useState(false);

  const isYouTube = (url.includes('youtube.com') || url.includes('youtu.be')) && !useLocalVideo;
  const baseUrl = url.split('?')[0];
  const embedUrl = `${baseUrl}?controls=1&rel=0&fs=1&modestbranding=0&iv_load_policy=3&autoplay=1`;

  const videoSource = useLocalVideo || !url ? '/fallback/sample.mp4' : url;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black font-sans">
      {/* ── Top Bar ── */}
      <div className="flex items-center justify-between px-5 py-3 bg-black/80 backdrop-blur border-b border-white/10 flex-shrink-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-white font-bold text-sm truncate leading-none">{title}</p>
            <p className="text-white/40 text-[11px] mt-0.5 font-mono">
              {useLocalVideo ? 'Offline Local Video Player' : 'Video Lecture'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!useLocalVideo && (
            <button
              onClick={() => setUseLocalVideo(true)}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition cursor-pointer"
            >
              Play Local Video
            </button>
          )}
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-red-600/80 text-white flex items-center justify-center transition cursor-pointer"
            title="Close viewer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── Player Body ── */}
      <div className="flex-1 relative bg-black flex items-center justify-center">
        {isYouTube ? (
          <iframe
            src={embedUrl}
            title={title}
            className="absolute inset-0 w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
            loading="eager"
            onError={() => setUseLocalVideo(true)}
          />
        ) : (
          <div className="w-full h-full max-w-5xl max-h-[85vh] p-4 flex flex-col items-center justify-center">
            <video
              src={videoSource}
              controls
              autoPlay
              className="w-full h-full rounded-2xl shadow-2xl bg-black border border-white/10 object-contain"
              onError={() => setHasError(true)}
            >
              Your browser does not support HTML5 video playback.
            </video>
            {hasError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 p-6 text-center">
                <div className="w-14 h-14 rounded-2xl bg-red-900/40 border border-red-500/30 flex items-center justify-center mb-3">
                  <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
                  </svg>
                </div>
                <p className="text-white font-bold text-base">Offline Video File Required</p>
                <p className="text-white/60 text-xs mt-1 max-w-md">
                  To view videos completely offline, place your MP4 video file at{' '}
                  <code className="bg-white/10 px-1.5 py-0.5 rounded text-blue-300">public/fallback/sample.mp4</code>.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
