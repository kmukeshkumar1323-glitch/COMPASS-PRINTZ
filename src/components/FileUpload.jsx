import { Upload, X, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { useState } from 'react';

const MAX_FILE_SIZE_MB = 25;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const FileUpload = ({ onFileSelect }) => {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  const selectFile = (selectedFile) => {
    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setFile(null);
      setError(`File is too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.`);
      return;
    }
    setError('');
    setFile(selectedFile);
    onFileSelect(selectedFile);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      selectFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      selectFile(e.target.files[0]);
    }
    e.target.value = '';
  };

  const removeFile = () => {
    setFile(null);
    setError('');
    onFileSelect(null);
  };

  return (
    <div className="w-full">
      {!file ? (
        <div
          className={`relative border-2 border-dashed rounded-[2rem] p-12 flex flex-col items-center justify-center transition-all duration-500 ${
            dragActive ? "border-secondary bg-secondary/5 scale-[1.02]" : "border-gray-200 bg-gray-50 hover:border-secondary/50"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            type="file"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={handleChange}
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
          />
          <div className="bg-secondary p-5 rounded-2xl mb-6 shadow-xl shadow-secondary/20">
            <Upload className="w-10 h-10 text-primary" />
          </div>
          <h3 className="text-2xl font-black text-primary mb-2 tracking-tight">Drag & Drop your file</h3>
          <p className="text-gray-400 font-bold uppercase tracking-widest text-xs mb-6">or click to browse from computer</p>
          <div className="px-6 py-2 bg-white rounded-full border border-gray-100 text-xs font-black text-gray-400 uppercase tracking-widest shadow-sm">
            PDF, DOCX, PNG, JPG (Max {MAX_FILE_SIZE_MB}MB)
          </div>
        </div>
      ) : (
        <div className="border-2 border-primary-light bg-primary p-6 rounded-[2rem] flex items-center justify-between shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-navy-gradient opacity-50 z-0" />
          <div className="flex items-center space-x-6 relative z-10">
            <div className="bg-secondary p-4 rounded-2xl shadow-lg shadow-secondary/20">
              <FileText className="w-8 h-8 text-primary" />
            </div>
            <div>
              <p className="text-lg font-black text-white truncate max-w-[250px]">
                {file.name}
              </p>
              <p className="text-sm font-bold text-secondary uppercase tracking-widest">
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4 relative z-10">
            <div className="bg-green-500/10 p-2 rounded-full">
              <CheckCircle className="w-6 h-6 text-green-400" />
            </div>
            <button
              onClick={removeFile}
              className="p-3 bg-white/5 hover:bg-red-500 hover:text-white rounded-xl text-gray-400 transition-all duration-300 group-hover:rotate-90"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 font-bold text-sm text-center flex items-center justify-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
