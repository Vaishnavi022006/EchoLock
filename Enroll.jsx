import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Alert, AlertDescription } from '../components/ui/alert';
import AudioRecorder from '../components/AudioRecorder';
import SubmitButton from '../components/SubmitButton';
import { enrollUser } from '../api';

const Enroll = () => {
  const [formData, setFormData] = useState({
    username: '',
    duration: 3
  });
  const [audioBlob, setAudioBlob] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleRecordingComplete = (blob) => {
    setAudioBlob(blob);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!audioBlob) {
      setError('Please record your voice first');
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const result = await enrollUser(formData.username, audioBlob);
      setMessage(result.message);
      setAudioBlob(null);
      setFormData({ username: '', duration: 3 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen py-8" style={{ backgroundColor: '#0A0F24' }}>
      <div className="container mx-auto px-4 max-w-2xl">
        <div style={{ backgroundColor: '#111729', border: '1px solid #3A7AFE' }} className="rounded-lg">
          <div className="p-6">
            <div className="text-center mb-6">
              <h1 className="text-3xl font-bold text-[#FFFFFF]">🎤 Voice Enrollment</h1>
              <p className="text-[#FFFFFF] mt-2">
                Record your voice to create a secure biometric profile
              </p>
            </div>
            <div>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="username" className="block text-sm font-medium mb-2 text-[#FFFFFF]">
                    Username
                  </label>
                  <Input
                    id="username"
                    name="username"
                    type="text"
                    value={formData.username}
                    onChange={handleInputChange}
                    placeholder="Enter your username"
                    required
                    style={{ backgroundColor: '#0A0F24', color: '#FFFFFF', border: '1px solid #3A7AFE' }}
                  />
                </div>

                <div>
                  <label htmlFor="duration" className="block text-sm font-medium mb-2 text-[#FFFFFF]">
                    Recording Duration (seconds)
                  </label>
                  <Input
                    id="duration"
                    name="duration"
                    type="number"
                    min="1"
                    max="10"
                    value={formData.duration}
                    onChange={handleInputChange}
                    required
                    style={{ backgroundColor: '#0A0F24', color: '#FFFFFF', border: '1px solid #3A7AFE' }}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-[#FFFFFF]">
                    Voice Recording
                  </label>
                  <AudioRecorder
                    onRecordingComplete={handleRecordingComplete}
                    duration={parseInt(formData.duration)}
                  />
                  {audioBlob && (
                    <p className="text-sm mt-2" style={{ color: '#4DFF88' }}>
                      ✓ Recording captured ({(audioBlob.size / 1024).toFixed(1)} KB)
                    </p>
                  )}
                </div>

                <SubmitButton loading={loading} className="w-full" style={{ backgroundColor: '#3A7AFE', color: '#FFFFFF' }}>
                  Record & Enroll
                </SubmitButton>
              </form>

              {message && (
                <div className="mt-4 p-4 rounded" style={{ backgroundColor: '#4DFF88', color: '#0A0F24' }}>
                  {message}
                </div>
              )}

              {error && (
                <div className="mt-4 p-4 rounded" style={{ backgroundColor: '#FF4D4D', color: '#FFFFFF' }}>
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Enroll;