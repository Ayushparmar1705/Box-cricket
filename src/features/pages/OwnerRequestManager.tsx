import React, { useEffect, useState } from 'react';
import {
  FileText,
  Building2,
  Mail,
  Phone,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  RefreshCw,
  FileCheck,
  AlertTriangle,
  X,
  ExternalLink,
  Image as ImageIcon
} from 'lucide-react';
import toast from 'react-hot-toast';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';
import {
  getOwnerRequestsApi,
  approveOwnerRequestApi,
  rejectOwnerRequestApi
} from '../services/ProfileService';

export interface OwnerDocument {
  id?: number;
  user_id?: number;
  owner_request_id?: number;
  document_type: string; // e.g. "ADHAR_CARD", "PAN_CARD"
  document_url: string;
  uploaded_at?: string | null;
}

export interface OwnerRequestItem {
  id?: number | string;
  _id?: number | string;
  userId?: number | string;
  user_id?: number | string;
  business_name: string;
  business_type: string;
  gstn_number?: string;
  contact_email: string;
  contact_number: string;
  pan_file?: string;
  adhar_file?: string;
  pan_card?: string;
  adhar_card?: string;
  status?: string;
  documents?: OwnerDocument[];
  createdAt?: string;
  created_at?: string;
  [key: string]: any;
}

const OwnerRequestManager: React.FC = () => {
  const [requests, setRequests] = useState<OwnerRequestItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedRequest, setSelectedRequest] = useState<OwnerRequestItem | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<number | string | null>(null);
  const [rejectingId, setRejectingId] = useState<number | string | null>(null);
  const [rejectModalReq, setRejectModalReq] = useState<{ id: number | string; name: string } | null>(null);
  const [rejectRemark, setRejectRemark] = useState<string>('');

  const handleApprove = async (id: number | string) => {
    try {
      setApprovingId(id);
      const res = await approveOwnerRequestApi(id);
      if (res.success || res.status === 200 || res.status === '200') {
        toast.success(res.message || 'Owner request approved successfully!');
        setRequests(prev => prev.map(r => (String(r.id || r._id) === String(id) ? { ...r, status: 'APPROVED' } : r)));
      } else {
        toast.error(res.message || 'Failed to approve request');
      }
    } catch (err: any) {
      console.error('Error approving owner request:', err);
      toast.error('Failed to approve request');
    } finally {
      setApprovingId(null);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalReq) return;

    const id = rejectModalReq.id;
    try {
      setRejectingId(id);
      const res = await rejectOwnerRequestApi(id, rejectRemark.trim() || 'Rejected by Super Admin');
      if (res.success || res.status === 200 || res.status === '200') {
        toast.success(res.message || 'Owner request rejected');
        setRequests(prev =>
          prev.map(r =>
            String(r.id || r._id) === String(id)
              ? { ...r, status: 'REJECTED', admin_remark: rejectRemark.trim() }
              : r
          )
        );
        setRejectModalReq(null);
        setRejectRemark('');
      } else {
        toast.error(res.message || 'Failed to reject request');
      }
    } catch (err: any) {
      console.error('Error rejecting owner request:', err);
      toast.error('Failed to reject request');
    } finally {
      setRejectingId(null);
    }
  };

  const fetchRequests = async () => {
    setLoading(true);
    setApiError(null);
    try {
      const response = await getOwnerRequestsApi();
      console.log('Owner requests API response:', response);

      let dataList: OwnerRequestItem[] = [];
      if (Array.isArray(response)) {
        dataList = response;
      } else if (response && Array.isArray(response.data)) {
        dataList = response.data;
      } else if (response && Array.isArray(response.result)) {
        dataList = response.result;
      } else if (response && Array.isArray(response.requests)) {
        dataList = response.requests;
      } else if (response && response.success && response.data) {
        dataList = Array.isArray(response.data) ? response.data : [response.data];
      }

      setRequests(dataList);
    } catch (err: any) {
      console.error('Failed to load owner requests:', err);
      setApiError(err?.message || 'Failed to fetch owner requests');
      toast.error('Failed to load turf owner requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const filteredRequests = requests.filter((req) => {
    const matchesSearch =
      (req.business_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (req.contact_email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (req.contact_number || '').includes(searchTerm) ||
      (req.gstn_number || '').toLowerCase().includes(searchTerm.toLowerCase());

    const status = (req.status || 'PENDING').toUpperCase();
    const matchesStatus = statusFilter === 'ALL' || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (statusStr?: string) => {
    const status = (statusStr || 'PENDING').toUpperCase();
    if (status === 'APPROVED' || status === 'ACCEPT') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25">
          <CheckCircle2 size={12} />
          Approved
        </span>
      );
    }
    if (status === 'REJECTED' || status === 'DECLINED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[#F87171]/10 text-[#F87171] border border-[#F87171]/25">
          <XCircle size={12} />
          Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[#FBBF24]/10 text-[#FBBF24] border border-[#FBBF24]/25">
        <Clock size={12} />
        Pending
      </span>
    );
  };

  const getFileUrl = (filePath?: string): string => {
    return filePath || '';
  };

  const getDocUrl = (req: OwnerRequestItem, docType: 'PAN_CARD' | 'ADHAR_CARD'): string | null => {
    if (Array.isArray(req.documents) && req.documents.length > 0) {
      const found = req.documents.find((d) => d.document_type?.toUpperCase() === docType);
      if (found?.document_url) return found.document_url;
    }
    if (docType === 'PAN_CARD') return req.pan_file || req.pan_card || null;
    if (docType === 'ADHAR_CARD') return req.adhar_file || req.adhar_card || null;
    return null;
  };

    return (
      <div className="w-full text-[#D4D4D8] space-y-6 pb-10">
        {/* Header Card */}
        <div className="rounded-[12px] bg-[#141416] border border-[#27272A] p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)] text-[#A78BFA] text-[12px] font-medium">
                <FileCheck size={13} />
                <span>Turf Owner Applications</span>
              </div>
              <h1 className="text-[26px] sm:text-[28px] font-semibold text-[#FAFAFA] tracking-[-0.02em] leading-tight">
                Turf Owner Requests
              </h1>
              <p className="text-[#A1A1AA] text-[14px] max-w-xl">
                Review incoming registrations from prospective turf owners and verify tax and KYC document images.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={fetchRequests}
                className="h-10 flex items-center gap-2 bg-[#27272A] hover:bg-[#323236] text-[#FAFAFA] px-4 rounded-[8px] border border-[#3F3F46] text-[14px] font-medium transition-colors duration-[180ms] cursor-pointer"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                <span>Refresh Data</span>
              </button>
            </div>
          </div>
        </div>

      {/* Error Alert */}
      {apiError && (
        <div className="p-4 bg-[#F87171]/10 border border-[#F87171]/25 rounded-[12px] text-[#F87171] text-[14px] font-medium flex items-center gap-3">
          <AlertTriangle size={18} className="shrink-0" />
          <span>API Error: {apiError}</span>
        </div>
      )}

      {/* Analytics Counter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[#141416] border border-[#27272A] rounded-[12px] p-5 sm:p-6">
          <div className="flex items-center justify-between text-[#A1A1AA] text-[13px] font-medium mb-2">
            <span>Total Requests</span>
            <FileText size={17} className="text-[#A78BFA]" />
          </div>
          <div className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#FAFAFA]">{requests.length}</div>
        </div>

        <div className="bg-[#141416] border border-[#27272A] rounded-[12px] p-5 sm:p-6">
          <div className="flex items-center justify-between text-[#A1A1AA] text-[13px] font-medium mb-2">
            <span>Pending Approvals</span>
            <Clock size={17} className="text-[#FBBF24]" />
          </div>
          <div className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#FBBF24]">
            {requests.filter(r => !r.status || r.status.toUpperCase() === 'PENDING').length}
          </div>
        </div>

        <div className="bg-[#141416] border border-[#27272A] rounded-[12px] p-5 sm:p-6">
          <div className="flex items-center justify-between text-[#A1A1AA] text-[13px] font-medium mb-2">
            <span>Approved Owners</span>
            <CheckCircle2 size={17} className="text-[#34D399]" />
          </div>
          <div className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#34D399]">
            {requests.filter(r => r.status && ['APPROVED', 'ACCEPT'].includes(r.status.toUpperCase())).length}
          </div>
        </div>

        <div className="bg-[#141416] border border-[#27272A] rounded-[12px] p-5 sm:p-6">
          <div className="flex items-center justify-between text-[#A1A1AA] text-[13px] font-medium mb-2">
            <span>Rejected Requests</span>
            <XCircle size={17} className="text-[#F87171]" />
          </div>
          <div className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#F87171]">
            {requests.filter(r => r.status && ['REJECTED', 'DECLINED'].includes(r.status.toUpperCase())).length}
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-[#141416] border border-[#27272A] rounded-[12px] overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-5 border-b border-[#27272A] bg-[#18181B] flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#909099]" />
            <input
              type="text"
              placeholder="Search by name, email, GST..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-[40px] pl-9 pr-3.5 bg-[#141416] border border-[#27272A] hover:border-[#3F3F46] rounded-[8px] text-[14px] text-[#D4D4D8] placeholder-[#909099] focus:outline-none focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20 transition-all duration-[180ms]"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`h-9 px-3.5 rounded-[8px] text-[13px] font-medium transition-colors duration-[180ms] cursor-pointer ${statusFilter === st
                  ? 'bg-[#7C3AED] text-white'
                  : 'bg-[#141416] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326] border border-[#27272A]'
                  }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-16 text-center text-[#909099] text-[14px] flex flex-col items-center justify-center gap-3">
              <CommonLoadingBar />
              <span>Fetching turf owner applications...</span>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="py-16 text-center text-[#909099] text-[14px] space-y-2">
              <Building2 size={32} className="mx-auto text-[#62626B] mb-1" />
              <p className="text-[#FAFAFA] font-medium text-[15px]">No Owner Requests Found</p>
              <p className="text-[#A1A1AA] text-[13px] max-w-sm mx-auto">
                {searchTerm || statusFilter !== 'ALL'
                  ? 'No applications match your current search or filter criteria.'
                  : 'There are currently no owner applications submitted.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-[14px]">
              <thead className="bg-[#18181B] text-[#A1A1AA] text-[12px] font-medium uppercase tracking-wider border-b border-[#27272A]">
                <tr>
                  <th className="px-5 py-3.5"># ID</th>
                  <th className="px-5 py-3.5">Business & Type</th>
                  <th className="px-5 py-3.5">Contact Info</th>
                  <th className="px-5 py-3.5">GST Number</th>
                  <th className="px-5 py-3.5">KYC Document Images</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]">
                {filteredRequests.map((req, idx) => {
                  const reqId = req.id || req._id || idx + 1;
                  const panUrl = getDocUrl(req, 'PAN_CARD');
                  const adharUrl = getDocUrl(req, 'ADHAR_CARD');

                  return (
                    <tr key={reqId} className="hover:bg-[#1C1C1F] transition-colors duration-[150ms]">
                      <td className="px-5 py-4 font-mono text-[13px] text-[#909099]">
                        #{reqId}
                      </td>
                      <td className="px-5 py-4">
                        <div>
                          <p className="font-medium text-[#FAFAFA] text-[14px] flex items-center gap-1.5">
                            <Building2 size={14} className="text-[#A78BFA]" />
                            {req.business_name}
                          </p>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-[6px] bg-[#18181B] border border-[#27272A] text-[11px] font-medium text-[#A1A1AA] uppercase">
                            {req.business_type || 'SOLO'}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 space-y-1 text-[13px]">
                        <p className="text-[#D4D4D8] flex items-center gap-1.5">
                          <Mail size={13} className="text-[#909099]" />
                          {req.contact_email}
                        </p>
                        <p className="text-[#A1A1AA] flex items-center gap-1.5">
                          <Phone size={13} className="text-[#909099]" />
                          {req.contact_number}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-mono text-[12px] text-[#E4E4E7] bg-[#18181B] px-2.5 py-1 rounded-[6px] border border-[#27272A]">
                          {req.gstn_number || 'N/A'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Aadhaar Badge / Image thumbnail button */}
                          {adharUrl ? (
                            <button
                              type="button"
                              onClick={() => setPreviewImage({ url: getFileUrl(adharUrl), title: `${req.business_name} - Aadhaar Card` })}
                              className="px-2.5 py-1 rounded-[6px] bg-[#60A5FA]/10 hover:bg-[#60A5FA]/20 border border-[#60A5FA]/25 text-[#60A5FA] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <ImageIcon size={12} />
                              Aadhaar Card
                            </button>
                          ) : (
                            <span className="text-[12px] text-[#62626B]">No Aadhaar</span>
                          )}

                          {/* PAN Badge / Image thumbnail button */}
                          {panUrl ? (
                            <button
                              type="button"
                              onClick={() => setPreviewImage({ url: getFileUrl(panUrl), title: `${req.business_name} - PAN Card` })}
                              className="px-2.5 py-1 rounded-[6px] bg-[rgba(139,92,246,0.12)] hover:bg-[rgba(139,92,246,0.2)] border border-[rgba(139,92,246,0.25)] text-[#A78BFA] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <ImageIcon size={12} />
                              PAN Card
                            </button>
                          ) : (
                            <span className="text-[12px] text-[#62626B]">No PAN</span>
                          )}

                          {/* Any extra custom documents returned in array */}
                          {Array.isArray(req.documents) &&
                            req.documents
                              .filter((d) => !['PAN_CARD', 'ADHAR_CARD'].includes(d.document_type?.toUpperCase()))
                              .map((doc, dIdx) => (
                                <a
                                  key={dIdx}
                                  href={getFileUrl(doc.document_url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 rounded-[6px] bg-[#FBBF24]/10 hover:bg-[#FBBF24]/20 border border-[#FBBF24]/25 text-[#FBBF24] text-[12px] font-medium inline-flex items-center gap-1 transition-colors"
                                >
                                  <FileText size={12} />
                                  {doc.document_type || 'Document'}
                                </a>
                              ))}
                        </div>
                      </td>
                      <td className="px-5 py-4">{getStatusBadge(req.status)}</td>
                      <td className="px-5 py-4 text-right">
                        {req.status?.toUpperCase() === 'APPROVED' ? (
                          <span className="text-[12px] font-medium text-[#34D399] bg-[#34D399]/10 border border-[#34D399]/25 px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                            <CheckCircle2 size={12} />
                            Approved
                          </span>
                        ) : req.status?.toUpperCase() === 'REJECTED' || req.status?.toUpperCase() === 'DECLINED' ? (
                          <span className="text-[12px] font-medium text-[#F87171] bg-[#F87171]/10 border border-[#F87171]/25 px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                            <XCircle size={12} />
                            Rejected
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={approvingId === reqId || rejectingId === reqId}
                              onClick={() => handleApprove(reqId)}
                              className="h-9 px-3.5 rounded-[8px] bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-medium text-[13px] transition-colors duration-[180ms] cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                            >
                              {approvingId === reqId ? (
                                <>
                                  <RefreshCw size={13} className="animate-spin" />
                                  <span>Approving...</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 size={14} />
                                  <span>Approve</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={approvingId === reqId || rejectingId === reqId}
                              onClick={() => {
                                setRejectModalReq({ id: reqId, name: req.business_name });
                                setRejectRemark('');
                              }}
                              className="h-9 px-3.5 rounded-[8px] bg-[#F87171]/10 hover:bg-[#F87171]/20 text-[#F87171] border border-[#F87171]/25 font-medium text-[13px] transition-colors duration-[180ms] cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                            >
                              <XCircle size={14} />
                              <span>Reject</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Details View Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px] animate-in fade-in duration-150">
          <div className="bg-[#18181B] border border-[#303034] rounded-[14px] w-full max-w-2xl shadow-2xl shadow-black/70 relative overflow-hidden text-[#D4D4D8] animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#27272A] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[10px] bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)] flex items-center justify-center text-[#A78BFA]">
                  <Building2 size={18} />
                </div>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#FAFAFA]">
                    {selectedRequest.business_name}
                  </h3>
                  <p className="text-[12px] text-[#909099]">
                    Turf Owner Application Details
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326] rounded-[8px] transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4 bg-[#141416] p-4 rounded-[12px] border border-[#27272A]">
                <div>
                  <span className="text-[12px] font-medium text-[#909099] block mb-1">
                    Business Type
                  </span>
                  <span className="text-[14px] font-medium text-[#FAFAFA] uppercase">
                    {selectedRequest.business_type || 'SOLO'}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] font-medium text-[#909099] block mb-1">
                    GST Number
                  </span>
                  <span className="text-[14px] font-mono font-medium text-[#FAFAFA]">
                    {selectedRequest.gstn_number || 'N/A'}
                  </span>
                </div>
              </div>

              {/* Contact Details */}
              <div className="space-y-3">
                <h4 className="text-[12px] font-medium text-[#A1A1AA] uppercase tracking-wider">
                  Contact Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 bg-[#141416] rounded-[10px] border border-[#27272A]">
                    <span className="text-[12px] text-[#909099] block">Email Address</span>
                    <span className="text-[14px] font-medium text-[#FAFAFA] break-all">
                      {selectedRequest.contact_email}
                    </span>
                  </div>
                  <div className="p-3.5 bg-[#141416] rounded-[10px] border border-[#27272A]">
                    <span className="text-[12px] text-[#909099] block">Contact Phone</span>
                    <span className="text-[14px] font-medium text-[#FAFAFA]">
                      {selectedRequest.contact_number}
                    </span>
                  </div>
                </div>
              </div>

              {/* Uploaded Document Images */}
              <div className="space-y-4">
                <h4 className="text-[12px] font-medium text-[#A1A1AA] uppercase tracking-wider">
                  Uploaded Document Images
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Aadhaar Card Preview */}
                  {(() => {
                    const adharUrl = getDocUrl(selectedRequest, 'ADHAR_CARD');
                    return (
                      <div className="p-4 bg-[#141416] rounded-[12px] border border-[#27272A] space-y-3 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="text-[13px] font-medium text-[#60A5FA] flex items-center gap-1.5">
                            <ImageIcon size={14} />
                            Aadhaar Card
                          </span>
                          {adharUrl && (
                            <a
                              href={getFileUrl(adharUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-[6px] bg-[#60A5FA]/10 hover:bg-[#60A5FA]/20 border border-[#60A5FA]/25 text-[#60A5FA] text-[12px] font-medium inline-flex items-center gap-1 transition-colors"
                            >
                              Open <ExternalLink size={11} />
                            </a>
                          )}
                        </div>

                        {adharUrl ? (
                          <div className="rounded-[8px] overflow-hidden border border-[#27272A] bg-[#09090B] p-2 flex items-center justify-center min-h-[160px]">
                            <img
                              src={getFileUrl(adharUrl)}
                              alt="Aadhaar Card Document"
                              className="max-h-48 object-contain w-full rounded cursor-pointer hover:opacity-90 transition-opacity"
                              onClick={() => setPreviewImage({ url: getFileUrl(adharUrl), title: `${selectedRequest.business_name} - Aadhaar Card` })}
                            />
                          </div>
                        ) : (
                          <div className="p-8 text-center text-[#62626B] text-[13px] bg-[#18181B] rounded-[8px] border border-[#27272A]">
                            No Aadhaar card image uploaded
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* PAN Card Preview */}
                  {(() => {
                    const panUrl = getDocUrl(selectedRequest, 'PAN_CARD');
                    return (
                      <div className="p-4 bg-[#141416] rounded-[12px] border border-[#27272A] space-y-3 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="text-[13px] font-medium text-[#A78BFA] flex items-center gap-1.5">
                            <ImageIcon size={14} />
                            PAN Card
                          </span>
                          {panUrl && (
                            <a
                              href={getFileUrl(panUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-[6px] bg-[rgba(139,92,246,0.12)] hover:bg-[rgba(139,92,246,0.2)] border border-[rgba(139,92,246,0.25)] text-[#A78BFA] text-[12px] font-medium inline-flex items-center gap-1 transition-colors"
                            >
                              Open <ExternalLink size={11} />
                            </a>
                          )}
                        </div>

                        {panUrl ? (
                          <div className="rounded-[8px] overflow-hidden border border-[#27272A] bg-[#09090B] p-2 flex items-center justify-center min-h-[160px]">
                            <img
                              src={getFileUrl(panUrl)}
                              alt="PAN Card Document"
                              className="max-h-48 object-contain w-full rounded cursor-pointer hover:opacity-90 transition-opacity"
                              onClick={() => setPreviewImage({ url: getFileUrl(panUrl), title: `${selectedRequest.business_name} - PAN Card` })}
                            />
                          </div>
                        ) : (
                          <div className="p-8 text-center text-[#62626B] text-[13px] bg-[#18181B] rounded-[8px] border border-[#27272A]">
                            No PAN card image uploaded
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-[#27272A] flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="h-10 px-4 rounded-[8px] bg-[#27272A] hover:bg-[#323236] border border-[#3F3F46] text-[#FAFAFA] font-medium text-[14px] transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High Resolution Image Lightbox Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-[2px] animate-in fade-in duration-150">
          <div className="bg-[#18181B] border border-[#303034] rounded-[14px] w-full max-w-3xl shadow-2xl shadow-black/80 relative overflow-hidden text-[#D4D4D8] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
              <h3 className="text-[15px] font-medium text-[#FAFAFA] flex items-center gap-2">
                <ImageIcon size={16} className="text-[#A78BFA]" />
                {previewImage.title}
              </h3>
              <div className="flex items-center gap-2">
                <a
                  href={previewImage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 bg-[#27272A] hover:bg-[#323236] border border-[#3F3F46] text-[#FAFAFA] rounded-[8px] flex items-center gap-1 transition-colors"
                >
                  <ExternalLink size={14} />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326] rounded-[8px] transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="rounded-[10px] overflow-hidden bg-[#09090B] p-3 flex items-center justify-center max-h-[70vh] border border-[#27272A]">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="max-h-[65vh] object-contain rounded w-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Reject Request Modal ── */}
      {rejectModalReq && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setRejectModalReq(null)}
        >
          <div
            className="bg-[#18181B] border border-[#303034] rounded-[14px] w-full max-w-md p-6 shadow-2xl shadow-black/70 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
              <h3 className="text-[16px] font-semibold text-[#FAFAFA] flex items-center gap-2">
                <XCircle size={18} className="text-[#F87171]" />
                <span>Reject Owner Request</span>
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalReq(null)}
                className="p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326] rounded-[8px] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <p className="text-[13px] text-[#A1A1AA]">
                Provide a reason for rejecting <strong className="text-[#FAFAFA] font-medium">{rejectModalReq.name}</strong>:
              </p>
              <textarea
                rows={3}
                required
                value={rejectRemark}
                onChange={(e) => setRejectRemark(e.target.value)}
                placeholder="e.g. Blurry Aadhaar card scan or invalid GSTIN number..."
                className="w-full px-3.5 py-2.5 rounded-[8px] bg-[#141416] border border-[#27272A] hover:border-[#3F3F46] text-[14px] text-[#D4D4D8] placeholder-[#909099] focus:outline-none focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20"
              />
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#27272A]">
                <button
                  type="button"
                  onClick={() => setRejectModalReq(null)}
                  className="h-10 px-4 rounded-[8px] text-[14px] font-medium text-[#FAFAFA] bg-[#27272A] hover:bg-[#323236] border border-[#3F3F46] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rejectingId !== null}
                  className="h-10 px-4 rounded-[8px] text-[14px] font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {rejectingId !== null ? <RefreshCw size={14} className="animate-spin" /> : <XCircle size={14} />}
                  <span>Confirm Reject</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerRequestManager;
