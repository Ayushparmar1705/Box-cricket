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
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 size={13} />
          Approved
        </span>
      );
    }
    if (status === 'REJECTED' || status === 'DECLINED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
          <XCircle size={13} />
          Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
        <Clock size={13} className="animate-pulse" />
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
    <div className="w-full text-slate-800 space-y-6 pb-12">
      {/* Header Banner */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold tracking-wide uppercase">
              <FileCheck size={14} />
              Turf Owner Applications
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Turf Owner Requests
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm max-w-xl leading-relaxed">
              Review and manage incoming registrations from prospective turf owners, verify tax and KYC document images.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={fetchRequests}
              className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 text-slate-700 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh Data
            </button>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {apiError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs sm:text-sm font-medium flex items-center gap-3 shadow-xs">
          <AlertTriangle size={18} className="shrink-0" />
          <span>API Error: {apiError}</span>
        </div>
      )}

      {/* Analytics Counter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Total Requests</span>
            <FileText size={18} className="text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{requests.length}</div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Pending Approvals</span>
            <Clock size={18} className="text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600">
            {requests.filter(r => !r.status || r.status.toUpperCase() === 'PENDING').length}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Approved Owners</span>
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600">
            {requests.filter(r => r.status && ['APPROVED', 'ACCEPT'].includes(r.status.toUpperCase())).length}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Rejected Requests</span>
            <XCircle size={18} className="text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold text-rose-600">
            {requests.filter(r => r.status && ['REJECTED', 'DECLINED'].includes(r.status.toUpperCase())).length}
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email, GST..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${statusFilter === st
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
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
            <div className="py-16 text-center text-slate-400 text-xs font-semibold flex flex-col items-center justify-center gap-3">
              <RefreshCw size={24} className="animate-spin text-emerald-600" />
              <span>Fetching turf owner applications...</span>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs space-y-2">
              <Building2 size={32} className="mx-auto text-slate-300 mb-1" />
              <p className="text-slate-800 font-bold text-sm">No Owner Requests Found</p>
              <p className="text-slate-500 max-w-sm mx-auto">
                {searchTerm || statusFilter !== 'ALL'
                  ? 'No applications match your current search or filter criteria.'
                  : 'There are currently no owner applications submitted.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-5 py-4"># ID</th>
                  <th className="px-5 py-4">Business & Type</th>
                  <th className="px-5 py-4">Contact Info</th>
                  <th className="px-5 py-4">GST Number</th>
                  <th className="px-5 py-4">KYC Document Images</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((req, idx) => {
                  const reqId = req.id || req._id || idx + 1;
                  const panUrl = getDocUrl(req, 'PAN_CARD');
                  const adharUrl = getDocUrl(req, 'ADHAR_CARD');

                  return (
                    <tr key={reqId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-mono font-bold text-slate-500">
                        #{reqId}
                      </td>
                      <td className="px-5 py-4">
                        <div>
                          <p className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                            <Building2 size={14} className="text-emerald-600" />
                            {req.business_name}
                          </p>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                            {req.business_type || 'SOLO'}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 space-y-1">
                        <p className="text-slate-700 font-medium flex items-center gap-1.5">
                          <Mail size={12} className="text-slate-400" />
                          {req.contact_email}
                        </p>
                        <p className="text-slate-500 flex items-center gap-1.5">
                          <Phone size={12} className="text-slate-400" />
                          {req.contact_number}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-mono text-xs text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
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
                              className="px-2.5 py-1 rounded-lg bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-cyan-700 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <ImageIcon size={12} />
                              Aadhaar Card
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400">No Aadhaar</span>
                          )}

                          {/* PAN Badge / Image thumbnail button */}
                          {panUrl ? (
                            <button
                              type="button"
                              onClick={() => setPreviewImage({ url: getFileUrl(panUrl), title: `${req.business_name} - PAN Card` })}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <ImageIcon size={12} />
                              PAN Card
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400">No PAN</span>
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
                                  className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                                >
                                  <FileText size={11} />
                                  {doc.document_type || 'Document'}
                                </a>
                              ))}
                        </div>
                      </td>
                      <td className="px-5 py-4">{getStatusBadge(req.status)}</td>
                      <td className="px-5 py-4 text-right">
                        {req.status?.toUpperCase() === 'APPROVED' ? (
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl inline-flex items-center gap-1">
                            <CheckCircle2 size={12} />
                            Approved
                          </span>
                        ) : req.status?.toUpperCase() === 'REJECTED' || req.status?.toUpperCase() === 'DECLINED' ? (
                          <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1 rounded-xl inline-flex items-center gap-1">
                            <XCircle size={12} />
                            Rejected
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={approvingId === reqId || rejectingId === reqId}
                              onClick={() => handleApprove(reqId)}
                              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                            >
                              {approvingId === reqId ? (
                                <>
                                  <RefreshCw size={13} className="animate-spin" />
                                  <span>Approving...</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 size={13} />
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
                              className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition-all cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                            >
                              <XCircle size={13} />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl relative overflow-hidden text-slate-800 animate-in zoom-in-95 duration-200">
            <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500" />

            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <Building2 size={20} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {selectedRequest.business_name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Turf Owner Application Details
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 sm:p-7 space-y-6 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                    Business Type
                  </span>
                  <span className="text-xs font-bold text-slate-900 uppercase">
                    {selectedRequest.business_type || 'SOLO'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                    GST Number
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-900">
                    {selectedRequest.gstn_number || 'N/A'}
                  </span>
                </div>
              </div>

              {/* Contact Details */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Contact Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">Email Address</span>
                    <span className="text-xs font-semibold text-slate-900 break-all">
                      {selectedRequest.contact_email}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">Contact Phone</span>
                    <span className="text-xs font-semibold text-slate-900">
                      {selectedRequest.contact_number}
                    </span>
                  </div>
                </div>
              </div>

              {/* Uploaded Document Images */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Uploaded Document Images
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Aadhaar Card Preview */}
                  {(() => {
                    const adharUrl = getDocUrl(selectedRequest, 'ADHAR_CARD');
                    return (
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-cyan-700 flex items-center gap-1.5">
                            <ImageIcon size={14} />
                            Aadhaar Card
                          </span>
                          {adharUrl && (
                            <a
                              href={getFileUrl(adharUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-cyan-100/70 hover:bg-cyan-100 border border-cyan-200 text-cyan-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              Open <ExternalLink size={11} />
                            </a>
                          )}
                        </div>

                        {adharUrl ? (
                          <div className="rounded-xl overflow-hidden border border-slate-200 bg-white p-2 flex items-center justify-center min-h-[160px]">
                            <img
                              src={getFileUrl(adharUrl)}
                              alt="Aadhaar Card Document"
                              className="max-h-48 object-contain w-full rounded-lg cursor-pointer hover:scale-105 transition-transform"
                              onClick={() => setPreviewImage({ url: getFileUrl(adharUrl), title: `${selectedRequest.business_name} - Aadhaar Card` })}
                            />
                          </div>
                        ) : (
                          <div className="p-8 text-center text-slate-400 text-xs bg-slate-100 rounded-xl border border-slate-200">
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
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                            <ImageIcon size={14} />
                            PAN Card
                          </span>
                          {panUrl && (
                            <a
                              href={getFileUrl(panUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-emerald-100/70 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              Open <ExternalLink size={11} />
                            </a>
                          )}
                        </div>

                        {panUrl ? (
                          <div className="rounded-xl overflow-hidden border border-slate-200 bg-white p-2 flex items-center justify-center min-h-[160px]">
                            <img
                              src={getFileUrl(panUrl)}
                              alt="PAN Card Document"
                              className="max-h-48 object-contain w-full rounded-lg cursor-pointer hover:scale-105 transition-transform"
                              onClick={() => setPreviewImage({ url: getFileUrl(panUrl), title: `${selectedRequest.business_name} - PAN Card` })}
                            />
                          </div>
                        ) : (
                          <div className="p-8 text-center text-slate-400 text-xs bg-slate-100 rounded-xl border border-slate-200">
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
            <div className="p-5 border-t border-slate-200 bg-slate-50/80 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High Resolution Image Lightbox Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl shadow-2xl relative overflow-hidden text-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <ImageIcon size={16} className="text-emerald-600" />
                {previewImage.title}
              </h3>
              <div className="flex items-center gap-2">
                <a
                  href={previewImage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <ExternalLink size={13} />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden bg-slate-50 p-3 flex items-center justify-center max-h-[70vh] border border-slate-200">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="max-h-[65vh] object-contain rounded-xl shadow-xs w-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Reject Request Modal ── */}
      {rejectModalReq && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRejectModalReq(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <XCircle size={18} className="text-rose-600" />
                <span>Reject Owner Request</span>
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalReq(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <p className="text-xs text-slate-600">
                Provide a reason for rejecting <strong className="text-slate-900">{rejectModalReq.name}</strong>:
              </p>
              <textarea
                rows={3}
                required
                value={rejectRemark}
                onChange={(e) => setRejectRemark(e.target.value)}
                placeholder="e.g. Blurry Aadhaar card scan or invalid GSTIN number..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
              />
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModalReq(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rejectingId !== null}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {rejectingId !== null ? <RefreshCw size={13} className="animate-spin" /> : <XCircle size={13} />}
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
