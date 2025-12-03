// API functions for EchoLock Voice Authentication

const API_BASE_URL = 'http://localhost:5000';

// Helper function to convert audio blob to base64
async function audioBlobToBase64(audioBlob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(audioBlob);
  });
}

// Enroll user with voice
export async function enrollUser(username, audioBlob) {
  try {
    const audioBase64 = await audioBlobToBase64(audioBlob);

    const response = await fetch(`${API_BASE_URL}/enroll`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username,
        audio: audioBase64
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Enrollment failed');
    }

    return result;
  } catch (error) {
    throw new Error('Failed to enroll user: ' + error.message);
  }
}

// Verify voice
export async function verifyVoice(username, audioBlob) {
  try {
    const audioBase64 = await audioBlobToBase64(audioBlob);

    const response = await fetch(`${API_BASE_URL}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username,
        audio: audioBase64
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Verification failed');
    }

    return result;
  } catch (error) {
    throw new Error('Failed to verify voice: ' + error.message);
  }
}

// Encrypt file (client-side encryption for demo)
export async function encryptFile(username, file) {
  return new Promise(async (resolve, reject) => {
    setTimeout(async () => {
      try {
        // Read the file content
        const fileContent = await file.arrayBuffer();
        const contentBytes = new Uint8Array(fileContent);

        // Simple encryption: XOR with a key derived from username
        const key = username.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 256;
        const encryptedBytes = contentBytes.map(byte => byte ^ key);

        // Create encrypted file with metadata header
        const header = `ENCRYPTED:${file.name}:${file.size}:${Date.now()}\n`;
        const headerBytes = new TextEncoder().encode(header);
        const encryptedBlob = new Blob([headerBytes, encryptedBytes], { type: 'application/octet-stream' });
        const encryptedFile = new File([encryptedBlob], `${file.name}.enc`, { type: 'application/octet-stream' });

        // Store file metadata in localStorage for display
        const fileData = {
          originalName: file.name,
          size: file.size,
          encryptedAt: new Date().toISOString(),
          username: username
        };
        localStorage.setItem(`${file.name}.enc`, JSON.stringify(fileData));

        resolve(encryptedFile);
      } catch (error) {
        reject(new Error('Failed to encrypt file: ' + error.message));
      }
    }, 1500);
  });
}

// Unlock file (client-side decryption - in production, this should be server-side)
export async function unlockFile(username, audioBlob, encryptedFile) {
  return new Promise(async (resolve, reject) => {
    setTimeout(async () => {
      try {
        // Read encrypted file
        const encryptedContent = await encryptedFile.arrayBuffer();
        const encryptedBytes = new Uint8Array(encryptedContent);

        // Parse header
        const headerEndIndex = encryptedBytes.findIndex(byte => byte === 10); // \n
        if (headerEndIndex === -1) {
          reject(new Error('Invalid encrypted file format'));
          return;
        }

        const header = new TextDecoder().decode(encryptedBytes.slice(0, headerEndIndex));
        if (!header.startsWith('ENCRYPTED:')) {
          reject(new Error('Invalid encrypted file'));
          return;
        }

        const headerParts = header.split(':');
        const originalName = headerParts[1];
        const originalSize = parseInt(headerParts[2]);

        // Extract encrypted data
        const encryptedData = encryptedBytes.slice(headerEndIndex + 1);

        // Decrypt using same key as encryption
        const key = username.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 256;
        const decryptedBytes = encryptedData.map(byte => byte ^ key);

        // Create decrypted file
        const decryptedBlob = new Blob([decryptedBytes], { type: getMimeType(originalName) });
        const decryptedFile = new File([decryptedBlob], originalName, { type: getMimeType(originalName) });

        // Remove from localStorage after successful unlock
        localStorage.removeItem(encryptedFile.name);

        resolve(decryptedFile);
      } catch (error) {
        reject(new Error('Failed to decrypt file: ' + error.message));
      }
    }, 1000);
  });
}

// Helper function to get MIME type from filename
function getMimeType(filename) {
  const ext = filename.split('.').pop().toLowerCase();
  const mimeTypes = {
    'txt': 'text/plain',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'pdf': 'application/pdf',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'gif': 'image/gif',
    'mp3': 'audio/mpeg',
    'wav': 'audio/wav'
  };
  return mimeTypes[ext] || 'application/octet-stream';
}