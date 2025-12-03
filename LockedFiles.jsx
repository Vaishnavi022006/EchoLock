import { useState, useEffect } from 'react';
import { Button } from './ui/button';

const LockedFiles = ({ onUnlockRequest }) => {
  const [lockedFiles, setLockedFiles] = useState([]);

  // Load locked files from localStorage (in production, this would come from backend)
  useEffect(() => {
    const loadLockedFiles = () => {
      const files = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.endsWith('.enc')) {
          const fileData = JSON.parse(localStorage.getItem(key));
          files.push({
            name: key,
            originalName: fileData.originalName,
            size: fileData.size,
            encryptedAt: fileData.encryptedAt
          });
        }
      }
      setLockedFiles(files);
    };

    loadLockedFiles();

    // Listen for storage changes
    const handleStorageChange = () => loadLockedFiles();
    window.addEventListener('storage', handleStorageChange);

    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleUnlock = (fileName) => {
    onUnlockRequest(fileName);
  };

  if (lockedFiles.length === 0) {
    return (
      <div style={{ backgroundColor: '#111729', border: '1px solid #3A7AFE', borderRadius: '8px', padding: '20px', marginBottom: '20px' }}>
        <h2 style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: 'bold', marginBottom: '16px' }}>
          🔒 Locked Files
        </h2>
        <p style={{ color: '#FFFFFF', opacity: 0.7 }}>No locked files found. Encrypt some files first!</p>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#111729', border: '1px solid #3A7AFE', borderRadius: '8px', padding: '20px', marginBottom: '20px' }}>
      <h2 style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: 'bold', marginBottom: '16px' }}>
        🔒 Locked Files ({lockedFiles.length})
      </h2>

      <div style={{ display: 'grid', gap: '12px' }}>
        {lockedFiles.map((file, index) => (
          <div
            key={index}
            style={{
              backgroundColor: '#0A0F24',
              border: '1px solid #3A7AFE',
              borderRadius: '6px',
              padding: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: '16px' }}>
                📁 {file.originalName}
              </div>
              <div style={{ color: '#FFFFFF', opacity: 0.7, fontSize: '14px' }}>
                {(file.size / 1024).toFixed(1)} KB • Encrypted {new Date(file.encryptedAt).toLocaleDateString()}
              </div>
            </div>

            <button
              onClick={() => handleUnlock(file.name)}
              style={{
                backgroundColor: '#3A7AFE',
                color: '#FFFFFF',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '4px',
                fontSize: '14px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              🔓 Unlock
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LockedFiles;