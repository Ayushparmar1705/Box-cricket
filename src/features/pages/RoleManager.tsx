import React, { useEffect, useState } from 'react';
import { Shield, Plus, Trash2, UserPlus, Users, Search, RefreshCw, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchAllRolesApi,
  createRoleApi,
  deleteRoleApi,
  assignRoleToUserApi,
  removeRoleFromUserApi,
  fetchUserRolesApi,
  type RoleModel,
  type UserRoleMapping,
} from '../services/roleService';

const RoleManager: React.FC = () => {
  const [roles, setRoles] = useState<RoleModel[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Create Role State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);

  // Assign Role State
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRoleId, setAssignRoleId] = useState('');
  const [isSubmittingAssign, setIsSubmittingAssign] = useState(false);

  // User Roles Lookup
  const [searchUserId, setSearchUserId] = useState('');
  const [userRoles, setUserRoles] = useState<UserRoleMapping[]>([]);
  const [isSearchingUserRoles, setIsSearchingUserRoles] = useState(false);
  const [searchedUser, setSearchedUser] = useState<string | null>(null);

  // Fetch all roles on mount
  const loadRoles = async () => {
    setIsLoading(true);
    try {
      const data = await fetchAllRolesApi();
      setRoles(data || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load roles');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  // Handle Create Role
  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return toast.error('Role name is required');

    setIsSubmittingRole(true);
    try {
      await createRoleApi(newRoleName.trim().toUpperCase(), newRoleDesc.trim());
      toast.success(`Role '${newRoleName.toUpperCase()}' created successfully`);
      setNewRoleName('');
      setNewRoleDesc('');
      setIsCreateModalOpen(false);
      loadRoles();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create role');
    } finally {
      setIsSubmittingRole(false);
    }
  };

  // Handle Delete Role
  const handleDeleteRole = async (roleId: string, roleName: string) => {
    if (!window.confirm(`Are you sure you want to delete role '${roleName}'?`)) return;
    try {
      await deleteRoleApi(roleId);
      toast.success(`Role '${roleName}' deleted`);
      loadRoles();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete role');
    }
  };

  // Handle Assign Role
  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignUserId.trim()) return toast.error('User ID is required');
    if (!assignRoleId) return toast.error('Please select a role');

    setIsSubmittingAssign(true);
    try {
      await assignRoleToUserApi(Number(assignUserId.trim()), assignRoleId);
      toast.success('Role assigned to user successfully');
      setIsAssignModalOpen(false);
      setAssignUserId('');
      setAssignRoleId('');

      // Refresh user roles if currently viewing this user
      if (searchUserId === assignUserId) {
        handleSearchUserRoles();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to assign role');
    } finally {
      setIsSubmittingAssign(false);
    }
  };

  // Search User Roles
  const handleSearchUserRoles = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchUserId.trim()) return toast.error('Enter a User ID to search');

    setIsSearchingUserRoles(true);
    try {
      const data = await fetchUserRolesApi(Number(searchUserId.trim()));
      setUserRoles(data || []);
      setSearchedUser(searchUserId);
    } catch (err: any) {
      toast.error(err.message || 'No roles found for this user');
      setUserRoles([]);
      setSearchedUser(null);
    } finally {
      setIsSearchingUserRoles(false);
    }
  };

  // Remove Role from User
  const handleRemoveRole = async (userId: number, roleId: string, roleName: string) => {
    if (!window.confirm(`Remove role '${roleName}' from User #${userId}?`)) return;
    try {
      await removeRoleFromUserApi(userId, roleId);
      toast.success(`Role '${roleName}' removed`);
      handleSearchUserRoles();
    } catch (err: any) {
      toast.error(err.message || 'Failed to remove role');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in text-slate-800">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
            <Shield className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Role & Permission Management</h1>
            <p className="text-xs text-slate-500">Manage available system roles and user assignments</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadRoles}
            className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors border border-slate-200 cursor-pointer"
            title="Refresh Roles"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => setIsAssignModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 text-emerald-700 font-semibold text-xs border border-emerald-200 transition-all shadow-xs cursor-pointer"
          >
            <UserPlus size={16} />
            Assign Role
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-xs cursor-pointer"
          >
            <Plus size={16} />
            New Role
          </button>
        </div>
      </div>

      {/* Main Grid: Roles Cards & User Role Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Roles List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Defined Roles ({roles.length})
            </h2>
          </div>

          {isLoading ? (
            <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-emerald-600" />
              <p className="text-xs">Loading roles...</p>
            </div>
          ) : roles.length === 0 ? (
            <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <Shield className="w-10 h-10 mx-auto mb-2 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700">No roles found</p>
              <p className="text-xs text-slate-500 mt-1">Create your first role using the 'New Role' button above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {roles.map((r) => (
                <div
                  key={r.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-5 hover:border-emerald-500/40 hover:shadow-md transition-all group relative overflow-hidden shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center font-bold text-xs">
                        <CheckCircle2 size={16} />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                          {r.name}
                        </h3>
                        <span className="text-[10px] font-mono text-slate-400">ID: {String(r.id || '').substring(0, 8)}...</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteRole(String(r.id), r.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete Role"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-slate-600 leading-relaxed min-h-[32px]">
                    {r.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Assigned dynamically</span>
                    <span>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'System'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: User Roles Search & Management */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Inspect User Assignments
          </h2>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-sm">
            <form onSubmit={handleSearchUserRoles} className="space-y-3">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Users size={14} className="text-emerald-600" />
                Find Roles by User ID
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Enter User ID (e.g. 1)"
                  value={searchUserId}
                  onChange={(e) => setSearchUserId(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={isSearchingUserRoles}
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Search size={14} />
                  Find
                </button>
              </div>
            </form>

            {searchedUser && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Roles for User #{searchedUser}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                    {userRoles.length} Assigned
                  </span>
                </div>

                {userRoles.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center bg-slate-50 rounded-xl border border-slate-200">
                    No roles assigned to this user yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {userRoles.map((ur) => (
                      <div
                        key={ur.id.roleId}
                        className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200/80"
                      >
                        <div>
                          <p className="text-xs font-bold text-emerald-700">{ur.role?.name}</p>
                          <p className="text-[10px] text-slate-500 truncate max-w-[170px]">
                            {ur.role?.description || 'Assigned role'}
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemoveRole(ur.id.userId, String(ur.id.roleId), ur.role?.name || '')}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Revoke Role"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal 1: Create Role */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl space-y-5 text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-600" />
                Create New Role
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm p-1 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Role Name *</label>
                <input
                  type="text"
                  placeholder="e.g. SUPER_ADMIN, OWNER, STAFF, PLAYER"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe permissions or purpose of this role"
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRole}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-xs"
                >
                  {isSubmittingRole ? 'Creating...' : 'Create Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Assign Role */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl space-y-5 text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-600" />
                Assign Role to User
              </h3>
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm p-1 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAssignRole} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">User ID *</label>
                <input
                  type="number"
                  placeholder="Enter User ID (e.g. 1)"
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Select Role *</label>
                <select
                  value={assignRoleId}
                  onChange={(e) => setAssignRoleId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white cursor-pointer"
                >
                  <option value="">-- Choose a Role --</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.description || 'No description'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAssign}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-xs"
                >
                  {isSubmittingAssign ? 'Assigning...' : 'Assign Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoleManager;
