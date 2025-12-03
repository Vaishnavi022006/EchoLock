import { useState, useRef } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';

const FileUpload = ({ onFileSelect, accept = "*", placeholder = "Choose file..." }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      onFileSelect(file);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Card className="p-4">
      <div className="space-y-4">
        <Input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          className="hidden"
        />

        <Button
          onClick={handleClick}
          variant="outline"
          className="w-full"
        >
          📁 {selectedFile ? selectedFile.name : placeholder}
        </Button>

        {selectedFile && (
          <div className="text-sm text-gray-600 space-y-1">
            <div><strong>Name:</strong> {selectedFile.name}</div>
            <div><strong>Size:</strong> {formatFileSize(selectedFile.size)}</div>
            <div><strong>Type:</strong> {selectedFile.type || 'Unknown'}</div>
          </div>
        )}
      </div>
    </Card>
  );
};

export default FileUpload;