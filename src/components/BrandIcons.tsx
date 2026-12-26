import React from 'react';
import type { PlatformId } from '../types';

export function NexusLogoMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="nexus-mark-grad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="50%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#d946ef" />
        </linearGradient>
      </defs>
      <path
        d="M9 10L20 20M31 10L20 20M9 30L20 20M31 30L20 20M9 10V30M31 10V30M20 7V33"
        stroke="url(#nexus-mark-grad)"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.88"
      />
      <circle cx="9" cy="10" r="3" fill="#22d3ee" />
      <circle cx="9" cy="30" r="3" fill="#38bdf8" />
      <circle cx="20" cy="7" r="2.6" fill="#60a5fa" />
      <circle cx="20" cy="20" r="3.8" fill="url(#nexus-mark-grad)" />
      <circle cx="20" cy="33" r="2.6" fill="#a855f7" />
      <circle cx="31" cy="10" r="3" fill="#c084fc" />
      <circle cx="31" cy="30" r="3" fill="#e879f9" />
    </svg>
  );
}

export function PlatformIcon({
  platform,
  className = 'w-4 h-4',
}: {
  platform: PlatformId;
  className?: string;
}) {
  switch (platform) {
    case 'Instagram':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="ig-g" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="48%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="url(#ig-g)" />
          <circle cx="12" cy="12" r="4.2" stroke="white" strokeWidth="1.9" />
          <circle cx="17.3" cy="6.8" r="1.2" fill="white" />
        </svg>
      );
    case 'TikTok':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#111827" stroke="#334155" strokeWidth="1.2" />
          <path
            d="M14.4 6.5c.7 1.4 1.8 2.2 3.3 2.4v2.3a5.8 5.8 0 0 1-3.3-1v4.4a4.2 4.2 0 1 1-4.2-4.2c.3 0 .6 0 .9.1v2.3a1.9 1.9 0 1 0 1.3 1.8V6.5h2z"
            fill="#22d3ee"
            transform="translate(-0.5 -0.4)"
          />
          <path
            d="M14.4 6.5c.7 1.4 1.8 2.2 3.3 2.4v2.3a5.8 5.8 0 0 1-3.3-1v4.4a4.2 4.2 0 1 1-4.2-4.2c.3 0 .6 0 .9.1v2.3a1.9 1.9 0 1 0 1.3 1.8V6.5h2z"
            fill="#f43f5e"
            transform="translate(0.5 0.4)"
            opacity="0.85"
          />
          <path
            d="M14.4 6.5c.7 1.4 1.8 2.2 3.3 2.4v2.3a5.8 5.8 0 0 1-3.3-1v4.4a4.2 4.2 0 1 1-4.2-4.2c.3 0 .6 0 .9.1v2.3a1.9 1.9 0 1 0 1.3 1.8V6.5h2z"
            fill="#ffffff"
          />
        </svg>
      );
    case 'YouTube':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="4.5" width="20" height="15" rx="4" fill="#ef4444" />
          <path d="M10 9.2L15.4 12L10 14.8V9.2Z" fill="white" />
        </svg>
      );
    case 'Telegram':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#0ea5e9" />
          <path d="M16.9 7.8L14.9 16.7c-.15.65-.54.8-1.1.5l-3.05-2.25-1.47 1.42c-.16.16-.3.3-.62.3l.22-3.12 5.68-5.13c.25-.22-.05-.34-.38-.12L7.15 12.7l-3.02-.94c-.66-.2-.67-.66.14-.98l11.8-4.55c.54-.2 1.02.13.83 1.57z" fill="white" />
        </svg>
      );
    case 'Twitter/X':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
          <path
            d="M16.9 6.5h2.1l-4.6 5.2 5.4 6.8h-4.2l-3.3-4.3-3.7 4.3H6.5l4.9-5.6-5.2-6.4h4.3l3 3.9 3.4-3.9zm-.7 10.8h1.2L9.8 7.6H8.5l7.7 9.7z"
            fill="#f8fafc"
          />
        </svg>
      );
    case 'Facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#2563eb" />
          <path
            d="M13.3 19v-6.2h2.1l.32-2.4h-2.42V8.86c0-.7.2-1.18 1.2-1.18h1.3V5.53c-.22-.03-1-.1-1.9-.1-1.88 0-3.16 1.15-3.16 3.25v1.72H8.6v2.4h2.14V19h2.56z"
            fill="white"
          />
        </svg>
      );
    case 'Spotify':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#16a34a" />
          <path d="M7.5 9.8c3.1-.9 6.9-.7 9.7.9" stroke="#052e16" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M8.3 12.7c2.5-.7 5.6-.5 7.9.8" stroke="#052e16" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M9.1 15.5c1.9-.5 4.2-.3 6 .7" stroke="#052e16" strokeWidth="1.35" strokeLinecap="round" />
        </svg>
      );
    case 'Twitch':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M5 3.5L3.5 7v11.5h4.2V21l2.8-2.5h3.2L20.5 12V3.5H5z" fill="#9333ea" />
          <rect x="11" y="7.5" width="1.8" height="4.8" rx="0.6" fill="white" />
          <rect x="15" y="7.5" width="1.8" height="4.8" rx="0.6" fill="white" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="#38bdf8" strokeWidth="1.8" />
          <path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" stroke="#38bdf8" strokeWidth="1.5" />
        </svg>
      );
  }
}
