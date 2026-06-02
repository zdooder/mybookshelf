import React, { useRef, useEffect, useState } from 'react';
import Quagga from 'quagga';

export default function BarcodeScanner({ onDetected, onError }) {
  const scannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (!scanning) return;

    const startScanning = async () => {
      try {
        // Check for camera permission
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });

        // Stop the stream, we'll let Quagga handle it
        stream.getTracks().forEach((track) => track.stop());

        Quagga.init(
          {
            inputStream: {
              name: 'Live',
              type: 'LiveStream',
              target: scannerRef.current,
              constraints: {
                facingMode: 'environment',
              },
            },
            decoder: {
              readers: ['ean_reader', 'ean_8_reader', 'upc_reader', 'upc_e_reader'],
              debug: {
                showCanvas: true,
                showPatches: false,
                showFoundPatches: false,
                showSkeleton: false,
                showLabels: false,
                showCorrectedImage: false,
              },
            },
          },
          (err) => {
            if (err) {
              console.error('Quagga initialization error:', err);
              onError?.(err);
              setScanning(false);
              return;
            }
            Quagga.start();
          }
        );

        // Handle detections
        Quagga.onDetected((data) => {
          const code = data.codeResult.code;
          if (code) {
            onDetected?.(code);
          }
        });

        return () => {
          Quagga.stop();
        };
      } catch (error) {
        console.error('Camera error:', error);
        onError?.(error);
        setScanning(false);
      }
    };

    const cleanup = startScanning();
    return () => {
      cleanup?.then((fn) => fn?.());
    };
  }, [scanning, onDetected, onError]);

  const toggleScanning = () => {
    if (scanning) {
      Quagga.stop();
      setScanning(false);
    } else {
      setScanning(true);
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '600px' }}>
      <div ref={scannerRef} style={{ width: '100%', position: 'relative' }} />
      <button
        onClick={toggleScanning}
        style={{
          marginTop: '10px',
          padding: '10px 20px',
          backgroundColor: scanning ? '#dc2626' : '#2563eb',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '16px',
        }}
      >
        {scanning ? 'Stop Scanning' : 'Start Scanning'}
      </button>
    </div>
  );
}
