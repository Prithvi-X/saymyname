'use client';

import React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isChunkError =
    error?.name === 'ChunkLoadError' ||
    error?.message?.includes('Loading chunk') ||
    error?.message?.includes('ChunkLoadError');

  const handleAction = () => {
    if (isChunkError) {
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    } else {
      reset();
    }
  };

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          backgroundColor: '#070B16',
          color: '#F1F5FB',
          fontFamily: "'Instrument Sans', -apple-system, BlinkMacSystemFont, sans-serif",
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: '1.5rem',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            maxWidth: '520px',
            width: '100%',
            backgroundColor: '#0D172A',
            border: '1px solid #2B4266',
            borderRadius: '12px',
            padding: '2rem',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              paddingBottom: '1.25rem',
              borderBottom: '1px solid #2B4266',
              marginBottom: '1.25rem',
            }}
          >
            <svg
              width="40"
              height="40"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path d="M6 6H20V13H13V35H20V42H6V6Z" fill="#1677F2" />
              <path d="M42 6H28V13H35V35H28V42H42V6Z" fill="#35C8F4" />
              <rect x="20" y="20" width="8" height="8" fill="#EB37A8" />
            </svg>
            <div>
              <p style={{ margin: 0, fontSize: '0.8125rem', fontWeight: 500, color: '#6BB5FF' }}>
                {isChunkError ? 'Application update available' : 'System notice'}
              </p>
              <h1
                style={{
                  fontSize: '1.35rem',
                  fontWeight: 600,
                  margin: '0.2rem 0 0 0',
                  color: '#F1F5FB',
                }}
              >
                {isChunkError ? 'Reload to update' : 'Temporary application interruption'}
              </h1>
            </div>
          </div>

          <p
            style={{
              fontSize: '0.9375rem',
              color: '#B6C3D6',
              lineHeight: 1.55,
              margin: '0 0 1.5rem 0',
            }}
          >
            {isChunkError
              ? 'A newer release of SayMyName has been deployed. Reload the page to synchronize cleanly.'
              : 'The application encountered an unexpected interruption. Reload or retry to restore this view.'}
          </p>

          <button
            type="button"
            onClick={handleAction}
            style={{
              minHeight: '44px',
              padding: '0.75rem 1.25rem',
              borderRadius: '8px',
              backgroundColor: '#1263CC',
              color: '#FFFFFF',
              fontSize: '0.9375rem',
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
            }}
          >
            {isChunkError ? 'Reload Page' : 'Try Again'}
          </button>
        </div>
      </body>
    </html>
  );
}
