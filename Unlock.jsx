import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Alert, AlertDescription } from '../components/ui/alert';
import AudioRecorder from '../components/AudioRecorder';
import FileUpload from '../components/FileUpload';
import SubmitButton from '../components/SubmitButton';
import { unlockFile, verifyVoice } from '../api';

const Unlock = ({ selectedFileName }) => {
  const [formData, setFormData] = useState({
    username: ''
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [verificationResult, setVerificationResult] = useState(null);

  // Auto-select file if passed from locked files
  useEffect(() => {
    if (selectedFileName) {
      // Create a file object from localStorage data
      const fileData = JSON.parse(localStorage.getItem(selectedFileName));
      if (fileData) {
        // Create a dummy file object for display
        const dummyFile = new File([], selectedFileName, { type: 'application/octet-stream' });
        setSelectedFile(dummyFile);
      }
    }
  }, [selectedFileName]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileSelect = (file) => {
    setSelectedFile(file);
  };

  const handleRecordingComplete = (blob) => {
    setAudioBlob(blob);
  };

  const handleVerify = async () => {
    if (!audioBlob) {
      setError('Please record your voice first');
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);
    setVerificationResult(null);

    try {
      const result = await verifyVoice(formData.username, audioBlob);
      setVerificationResult(result);
      if (result.success) {
        setMessage('Voice Verified Successfully!');
      } else {
        setError('Voice does NOT match. Access Denied.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUnlock = async () => {
    if (!selectedFile) {
      setError('Please select an encrypted file');
      return;
    }

    if (!verificationResult || !verificationResult.success) {
      setError('Please verify your voice first');
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const decryptedFile = await unlockFile(
        formData.username,
        audioBlob,
        selectedFile
      );

      // Create download link
      const url = URL.createObjectURL(decryptedFile);
      const a = document.createElement('a');
      a.href = url;
      a.download = decryptedFile.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setMessage('File unlocked and downloaded successfully!');
      setSelectedFile(null);
      setAudioBlob(null);
      setFormData({ username: '' });
      setVerificationResult(null);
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
              <h1 className="text-3xl font-bold text-[#FFFFFF]">🔓 File Unlock</h1>
              <p className="text-[#FFFFFF] mt-2">
                Verify your voice to unlock encrypted files
              </p>
            </div>
            <div className="space-y-6">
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
                <label className="block text-sm font-medium mb-2 text-[#FFFFFF]">
                  Encrypted File
                </label>
                <FileUpload
                  onFileSelect={handleFileSelect}
                  accept=".enc"
                  placeholder="Choose encrypted file (.enc)..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-[#FFFFFF]">
                  Voice Recording
                </label>
                <AudioRecorder
                  onRecordingComplete={handleRecordingComplete}
                  duration={3}
                />
                {audioBlob && (
                  <p className="text-sm mt-2" style={{ color: '#4DFF88' }}>
                    ✓ Voice data ready ({(audioBlob.size / 1024).toFixed(1)} KB)
                  </p>
                )}
              </div>

              <div className="flex space-x-4">
                <Button
                  type="button"
                  onClick={handleVerify}
                  disabled={!audioBlob || loading}
                  className="flex-1"
                  style={{ backgroundColor: '#3A7AFE', color: '#FFFFFF' }}
                >
                  🔍 Verify Voice
                </Button>
                <Button
                  type="button"
                  onClick={handleUnlock}
                  disabled={!verificationResult?.success || !selectedFile || loading}
                  className="flex-1"
                  style={{ backgroundColor: verificationResult?.success ? '#00E6A6' : '#666', color: '#FFFFFF' }}
                >
                  🔓 Unlock File
                </Button>
              </div>

              {verificationResult && (
                <div className="p-4 rounded text-center" style={{
                  backgroundColor: verificationResult.success ? '#4DFF88' : '#FF4D4D',
                  color: verificationResult.success ? '#0A0F24' : '#FFFFFF'
                }}>
                  {verificationResult.success ? 'Voice Verified Successfully!' : 'Voice similarity too low. Access Denied.'}
                  {verificationResult.similarityScore !== undefined && (
                    <div className="text-sm mt-1">
                      Similarity: {(verificationResult.similarityScore * 100).toFixed(1)}% (required: 50%+)
                    </div>
                  )}
                  {verificationResult.message && (
                    <div className="text-xs mt-1 opacity-80">
                      {verificationResult.message}
                    </div>
                  )}
                </div>
              )}

              {message && !verificationResult && (
                <div className="p-4 rounded" style={{ backgroundColor: '#4DFF88', color: '#0A0F24' }}>
                  {message}
                </div>
              )}

              {error && (
                <div className="p-4 rounded" style={{ backgroundColor: '#FF4D4D', color: '#FFFFFF' }}>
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

export default Unlock;