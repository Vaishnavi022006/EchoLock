import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Enroll from './pages/Enroll';
import Encrypt from './pages/Encrypt';
import Unlock from './pages/Unlock';
import LockedFiles from './components/LockedFiles';
import { Card, CardContent } from './components/ui/card';
import { Button } from './components/ui/button';
import { useState } from 'react';

function App() {
  const [unlockFileName, setUnlockFileName] = useState(null);

  const handleUnlockRequest = (fileName) => {
    setUnlockFileName(fileName);
  };

  return (
    <Router>
      <div className="min-h-screen" style={{ backgroundColor: '#0A0F24' }}>
        <nav className="bg-[#111729] shadow-sm border-b border-[#3A7AFE]/20">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-[#FFFFFF]">
                🔐 EchoLock – Secure Voice Authentication
              </h1>
              <div className="flex space-x-4">
                <Link to="/enroll">
                  <Button variant="outline">Enroll</Button>
                </Link>
                <Link to="/encrypt">
                  <Button variant="outline">Encrypt</Button>
                </Link>
                <Link to="/unlock">
                  <Button variant="outline">Unlock</Button>
                </Link>
              </div>
            </div>
          </div>
        </nav>

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/enroll" element={<Enroll />} />
          <Route path="/encrypt" element={<Encrypt />} />
          <Route path="/unlock" element={<Unlock selectedFileName={unlockFileName} />} />
        </Routes>

        {/* Locked Files Section */}
        <div className="container mx-auto px-4 py-8">
          <LockedFiles onUnlockRequest={handleUnlockRequest} />
        </div>
      </div>
    </Router>
  );
}

function Home() {
  return (
    <div className="min-h-screen py-16" style={{ backgroundColor: '#0A0F24' }}>
      <div className="container mx-auto px-4 max-w-4xl">
        <div style={{ backgroundColor: '#111729', border: '1px solid #3A7AFE' }} className="rounded-lg">
          <div className="p-8">
            <div className="text-center space-y-6">
              <h1 className="text-4xl font-bold text-[#FFFFFF]">
                Welcome to EchoLock
              </h1>
              <p className="text-xl text-[#FFFFFF] max-w-2xl mx-auto">
                Secure your files with advanced voice biometrics.
                Enroll your voice once and unlock files with voice authentication only.
              </p>

              <div className="grid md:grid-cols-3 gap-6 mt-12">
                <div className="text-center space-y-4">
                  <div className="text-6xl">🎤</div>
                  <h3 className="text-xl font-semibold text-[#FFFFFF]">Voice Enrollment</h3>
                  <p className="text-[#FFFFFF]">
                    Record your voice for secure biometric authentication.
                  </p>
                  <Link to="/enroll">
                    <Button style={{ backgroundColor: '#3A7AFE', color: '#FFFFFF' }}>Get Started</Button>
                  </Link>
                </div>

                <div className="text-center space-y-4">
                  <div className="text-6xl">🔒</div>
                  <h3 className="text-xl font-semibold text-[#FFFFFF]">File Encryption</h3>
                  <p className="text-[#FFFFFF]">
                    Encrypt your sensitive files using voice authentication.
                  </p>
                  <Link to="/encrypt">
                    <Button style={{ backgroundColor: '#3A7AFE', color: '#FFFFFF' }}>Encrypt Files</Button>
                  </Link>
                </div>

                <div className="text-center space-y-4">
                  <div className="text-6xl">🔓</div>
                  <h3 className="text-xl font-semibold text-[#FFFFFF]">Voice Unlock</h3>
                  <p className="text-[#FFFFFF]">
                    Unlock encrypted files by verifying your voice only.
                  </p>
                  <Link to="/unlock">
                    <Button style={{ backgroundColor: '#3A7AFE', color: '#FFFFFF' }}>Unlock Files</Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
