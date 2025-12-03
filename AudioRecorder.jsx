import { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';

const AudioRecorder = ({ onRecordingComplete, duration = 3 }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [micPermission, setMicPermission] = useState(null); // null, 'granted', 'denied', 'prompt'
  const [micError, setMicError] = useState(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const chunksRef = useRef([]);

  // Cleanup function to properly release resources
  const cleanup = useCallback(() => {
    // Stop media recorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    // Stop all audio tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
      });
      streamRef.current = null;
    }

    // Clear timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Reset state
    setIsRecording(false);
    setTimeLeft(duration);
    chunksRef.current = [];
  }, [duration]);

  // Check microphone permission on mount
  useEffect(() => {
    const checkMicPermission = async () => {
      try {
        // Check if permissions API is available
        if (navigator.permissions && navigator.permissions.query) {
          const permission = await navigator.permissions.query({ name: 'microphone' });
          setMicPermission(permission.state);

          permission.addEventListener('change', () => {
            setMicPermission(permission.state);
          });
        } else {
          // Fallback: try to get user media briefly
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());
            setMicPermission('granted');
          } catch (error) {
            setMicPermission('denied');
            setMicError('Microphone access denied. Please allow microphone access in your browser settings.');
          }
        }
      } catch (error) {
        console.warn('Could not check microphone permission:', error);
        setMicPermission('prompt');
      }
    };

    checkMicPermission();

    return () => cleanup();
  }, [cleanup]);

  const startRecording = useCallback(async () => {
    try {
      // Clean up any existing recording first
      cleanup();

      // Get fresh microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      streamRef.current = stream;

      // Try to use WAV format if supported, otherwise WebM
      let mimeType = 'audio/webm;codecs=opus';
      if (MediaRecorder.isTypeSupported('audio/wav')) {
        mimeType = 'audio/wav';
      } else if (MediaRecorder.isTypeSupported('audio/wave')) {
        mimeType = 'audio/wave';
      }

      // Create media recorder
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        try {
          const blob = new Blob(chunksRef.current, { type: mimeType });
          onRecordingComplete(blob);
        } catch (error) {
          console.error('Error creating audio blob:', error);
        } finally {
          cleanup();
        }
      };

      mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event.error);
        cleanup();
      };

      // Start recording
      mediaRecorder.start(100); // Collect data every 100ms
      setIsRecording(true);

      // Start countdown timer
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            stopRecording();
            return duration;
          }
          return prev - 1;
        });
      }, 1000);

    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Error accessing microphone. Please check permissions and try again.');
      cleanup();
    }
  }, [duration, onRecordingComplete, cleanup]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    } else {
      // If not recording, just cleanup
      cleanup();
    }
  }, [isRecording, cleanup]);

  return (
    <div style={{ backgroundColor: '#111729', border: '1px solid #3A7AFE', borderRadius: '8px', padding: '16px' }}>
      <div className="flex flex-col items-center space-y-4">
        {/* Microphone Permission Status */}
        {micPermission && micPermission !== 'granted' && (
          <div style={{
            backgroundColor: micPermission === 'denied' ? '#FF4D4D' : '#FFA500',
            color: '#FFFFFF',
            padding: '8px 16px',
            borderRadius: '4px',
            fontSize: '14px',
            textAlign: 'center',
            width: '100%'
          }}>
            {micPermission === 'denied' ? (
              <>🎤 Microphone access denied. Please allow microphone access in your browser settings.</>
            ) : (
              <>🎤 Microphone permission required. Click "Allow" when prompted.</>
            )}
          </div>
        )}

        {micError && (
          <div style={{
            backgroundColor: '#FF4D4D',
            color: '#FFFFFF',
            padding: '8px 16px',
            borderRadius: '4px',
            fontSize: '14px',
            textAlign: 'center',
            width: '100%'
          }}>
            {micError}
          </div>
        )}

        <div className="text-center space-y-4">
          {isRecording ? (
            <div className="space-y-2">
              <div style={{ color: '#FF4D4D', fontWeight: 'bold', fontSize: '18px' }}>🔴 Recording...</div>
              <div style={{ fontSize: '24px', fontFamily: 'monospace', color: '#FFFFFF' }}>{timeLeft}s</div>
              <div className="flex space-x-1 justify-center">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      width: '8px',
                      height: '32px',
                      backgroundColor: '#FF4D4D',
                      animation: 'pulse 1s infinite',
                      animationDelay: `${i * 0.1}s`
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div style={{ color: '#FFFFFF' }}>
              {micPermission === 'granted'
                ? 'Click to start recording your voice'
                : 'Grant microphone permission to start recording'
              }
            </div>
          )}
        </div>

        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isRecording || micPermission === 'denied'}
          style={{
            backgroundColor: isRecording ? '#FF4D4D' : (micPermission === 'granted' ? '#3A7AFE' : '#666'),
            color: '#FFFFFF',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '6px',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: (isRecording || micPermission === 'denied') ? 'not-allowed' : 'pointer',
            opacity: (isRecording || micPermission === 'denied') ? 0.5 : 1
          }}
        >
          {isRecording ? 'Stop Recording' : 'Start Recording'}
        </button>
      </div>
    </div>
  );
};

export default AudioRecorder;