import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Alert, AlertDescription } from '../components/ui/alert';
import FileUpload from '../components/FileUpload';
import SubmitButton from '../components/SubmitButton';
import { encryptFile } from '../api';

const Encrypt = () => {
  const [username, setUsername] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const handleFileSelect = (file) => {
    setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a file to encrypt');
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const encryptedFile = await encryptFile(username, selectedFile);

      // Create download link
      const url = URL.createObjectURL(encryptedFile);
      const a = document.createElement('a');
      a.href = url;
      a.download = encryptedFile.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setMessage('File encrypted and downloaded successfully!');
      setSelectedFile(null);
      setUsername('');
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
              <h1 className="text-3xl font-bold text-[#FFFFFF]">🔒 File Encryption</h1>
              <p className="text-[#FFFFFF] mt-2">
                Encrypt your files for secure storage
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="username" className="block text-sm font-medium mb-2 text-[#FFFFFF]">
                  Username
                </label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  required
                  style={{ backgroundColor: '#0A0F24', color: '#FFFFFF', border: '1px solid #3A7AFE' }}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-[#FFFFFF]">
                  File to Encrypt
                </label>
                <FileUpload
                  onFileSelect={handleFileSelect}
                  placeholder="Choose file to encrypt..."
                />
              </div>

              <SubmitButton loading={loading} className="w-full" style={{ backgroundColor: '#3A7AFE', color: '#FFFFFF' }}>
                Encrypt File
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
  );
};

export default Encrypt;