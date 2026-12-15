import { useState, useEffect } from 'react';
import { 
  UploadCloud, 
  Search, 
  Download, 
  Eye, 
  MoreVertical,
  ArrowUpDown,
  FileText,
  Clock,
  CheckCircle,
  FileIcon,
  HardDrive,
  Loader2,
  Trash2
} from 'lucide-react';
import { getAllOrders, deleteFileFromStorage, hideOrderFromRepository } from '../firebaseService';

const AdminUploads = () => {
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const fetchUploads = async () => {
    setLoading(true);
    try {
      const result = await getAllOrders();
      // Filter out orders marked as hidden in repository
      const visibleUploads = result.orders.filter(order => !order.hiddenInRepository);
      setUploads(visibleUploads);
    } catch (error) {
      console.error("Error fetching uploads: ", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (file) => {
    if (!window.confirm(`Are you sure you want to delete the image for "${file.fileName}"? The file will be deleted from storage, and this record will be hidden from the repository, but the order details will remain in the system.`)) {
      return;
    }

    setDeletingId(file.docId);
    try {
      // 1. Delete the file from Firebase Storage if it exists
      if (file.filePath) {
        try {
          await deleteFileFromStorage(file.filePath);
        } catch (storageErr) {
          console.error("Storage deletion failed, continuing with hiding record:", storageErr);
        }
      }

      // 2. Hide the Firestore record from the repository
      await hideOrderFromRepository(file.userId, file.docId);
      
      alert('Image deleted and record hidden from repository successfully!');
      // Update local state to remove the file from the list
      setUploads(prev => prev.filter(item => item.docId !== file.docId));
    } catch (error) {
      console.error("Error during hiding record:", error);
      alert(`Error updating record: ${error.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    fetchUploads();
  }, []);

  const getStatusConfig = (status) => {
    switch (status) {
      case 'Pending': return { color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20', icon: Clock };
      case 'Approved': return { color: 'text-green-500', bg: 'bg-green-500/10', border: 'border-green-500/20', icon: CheckCircle };
      case 'In Review': return { color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20', icon: UploadCloud };
      case 'Processing': return { color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/20', icon: HardDrive };
      default: return { color: 'text-gray-500', bg: 'bg-gray-500/10', border: 'border-gray-500/20', icon: Clock };
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Just now';
    if (date instanceof Date) {
      return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    }
    return 'Just now';
  };

  const getFileSize = (size) => {
    if (!size) return 'Unknown';
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  };

  const totalStorage = uploads.reduce((acc, curr) => acc + (curr.fileSize || 0), 0);

  return (
    <div className="space-y-12">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black text-primary tracking-tight">Upload Repository</h1>
          <p className="text-lg text-gray-500 font-medium tracking-tight">Access and manage all user-uploaded print documents.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center space-x-2 bg-white px-6 py-4 rounded-2xl border border-gray-100 shadow-sm">
            <HardDrive className="w-5 h-5 text-gray-400" />
            <span className="font-black text-primary text-sm uppercase tracking-widest border-r border-gray-100 pr-4">Total Storage</span>
            <span className="font-black text-secondary text-sm px-2">
              {getFileSize(totalStorage)}
            </span>
          </div>
          <button 
            onClick={fetchUploads}
            className="flex items-center space-x-3 px-6 py-4 bg-white border border-gray-200 rounded-2xl font-black text-gray-600 hover:border-secondary hover:text-primary transition-all shadow-sm"
          >
            <Loader2 className="w-5 h-5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Uploads Table Container */}
      <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden relative group">
        <div className="p-8 border-b border-gray-50 bg-white sticky top-0 z-20 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="relative group max-w-md w-full">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-300 group-focus-within:text-secondary transition-colors" />
            <input 
              type="text" 
              placeholder="Search by file name or ID..." 
              className="w-full pl-16 pr-6 py-5 bg-gray-50 border border-transparent rounded-2xl font-bold text-primary focus:outline-none focus:ring-4 focus:ring-secondary/10 focus:border-secondary transition-all shadow-sm"
            />
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-400 font-bold uppercase tracking-widest">
            <span>Showing {uploads.length} files</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <Loader2 className="w-12 h-12 text-secondary animate-spin" />
              <p className="text-xl font-black text-primary animate-pulse">Loading files...</p>
            </div>
          ) : uploads.length === 0 ? (
            <div className="py-20 text-center">
              <p className="text-2xl font-black text-gray-300">No files uploaded yet</p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">
                    <div className="flex items-center space-x-2 cursor-pointer hover:text-primary transition-colors group/head">
                      <span>File Name</span>
                      <ArrowUpDown className="w-3 h-3 group-hover/head:scale-110" />
                    </div>
                  </th>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">Uploader</th>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Type</th>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Size</th>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap text-center">Order Status</th>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {uploads.map((file) => {
                  const config = getStatusConfig(file.status);
                  const StatusIcon = config.icon;
                  const fileExtension = file.fileName?.split('.').pop()?.toUpperCase() || 'FILE';

                  return (
                    <tr key={file.docId} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-8 py-8 max-w-[300px]">
                        <div className="flex items-center space-x-4">
                          <div className="bg-primary/5 p-3 rounded-xl border border-primary/5 text-primary group-hover:bg-secondary/10 group-hover:border-secondary transition-all duration-300 group-hover:scale-110">
                            <FileIcon className="w-6 h-6" />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-black text-primary truncate group-hover:text-secondary transition-colors" title={file.fileName}>
                              {file.fileName || 'Document'}
                            </span>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{file.orderId}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-8">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-gray-700">{file.userName || 'Unknown'}</span>
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{formatDate(file.createdAt)}</span>
                        </div>
                      </td>
                      <td className="px-8 py-8">
                        <div className="flex justify-center">
                          <span className="px-3 py-1 bg-primary text-secondary text-[10px] font-black uppercase tracking-widest rounded-lg border border-primary-light">
                            {fileExtension}
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-8 text-center">
                        <span className="text-sm font-black text-gray-500 tracking-wider">{getFileSize(file.fileSize)}</span>
                      </td>
                      <td className="px-8 py-8">
                        <div className="flex justify-center">
                          <div className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border shadow-sm ${config.bg} ${config.color} ${config.border}`}>
                            <StatusIcon className="w-4 h-4" />
                            <span>{file.status}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-8 text-right">
                        <div className="flex items-center justify-end space-x-3">
                          {file.fileURL && (
                            <>
                              <a 
                                href={file.fileURL} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="p-3 bg-gray-50 text-gray-400 rounded-xl hover:bg-secondary hover:text-primary transition-all duration-300 shadow-sm"
                              >
                                <Eye className="w-5 h-5" />
                              </a>
                              <a 
                                href={file.fileURL} 
                                download={file.fileName}
                                className="p-3 bg-gray-50 text-gray-400 rounded-xl hover:bg-primary hover:text-white transition-all duration-300 shadow-sm"
                              >
                                <Download className="w-5 h-5" />
                              </a>
                              <button 
                                onClick={() => handleDelete(file)}
                                disabled={deletingId === file.docId}
                                className={`p-3 rounded-xl transition-all duration-300 shadow-sm ${
                                  deletingId === file.docId 
                                    ? 'bg-gray-100 text-gray-300 cursor-not-allowed' 
                                    : 'bg-red-50 text-red-400 hover:bg-red-500 hover:text-white'
                                }`}
                                title="Delete from Storage"
                              >
                                {deletingId === file.docId ? (
                                  <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-5 h-5" />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminUploads;
