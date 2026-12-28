import React, { useEffect, useState } from 'react';
import { Shield, Plus, Trash2, UserPlus, Users, Search, RefreshCw, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';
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

  const [createRoleError, setCreateRoleError] = useState('');
  const [assignErrors, setAssignErrors] = useState<{ userId?: string; roleId?: string }>({});

  // Handle Create Role
  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) {
      setCreateRoleError('Role name is required');
      return;
    }
    setCreateRoleError('');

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
    const nextErrors: { userId?: string; roleId?: string } = {};
    if (!assignUserId.trim()) nextErrors.userId = 'User ID is required';
    if (!assignRoleId) nextErrors.roleId = 'Please select a role';
    if (nextErrors.userId || nextErrors.roleId) {
      setAssignErrors(nextErrors);
      return;
    }
    setAssignErrors({});

    setIsSubmittingAssign(true);
    try {
      const selectedRole = roles.find((r) => String(r.id) === String(assignRoleId));
      const roleName = selectedRole?.name || assignRoleId;
      await assignRoleToUserApi(Number(assignUserId.trim()), roleName);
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
  const handleRemoveRole = async (userId: number, _roleId: string, roleName: string) => {
    if (!window.confirm(`Remove role '${roleName}' from User #${userId}?`)) return;
    try {
      await removeRoleFromUserApi(userId, roleName);
      toast.success(`Role '${roleName}' removed`);
      handleSearchUserRoles();
    } catch (err: any) {
      toast.error(err.message || 'Failed to remove role');
    }
  };

  return (
    <div className="space-y-6 text-[#D4D4D8] pb-10">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#141416] p-6 rounded-[12px] border border-[#27272A]">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[10px] bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)] text-[#A78BFA] flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[26px] font-semibold text-[#FAFAFA] tracking-[-0.02em] leading-tight">
              Role & Permission Management
            </h1>
            <p className="text-[14px] text-[#A1A1AA] mt-0.5">
              Single-role access control — each user holds one active system role
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadRoles}
            className="h-10 w-10 flex items-center justify-center rounded-[8px] bg-[#18181B] hover:bg-[#232326] text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors duration-[180ms] border border-[#27272A] hover:border-[#3F3F46] cursor-pointer"
            title="Refresh Roles"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin text-[#A78BFA]' : ''} />
          </button>
          <button
            onClick={() => setIsAssignModalOpen(true)}
            className="h-10 flex items-center gap-2 px-4 rounded-[8px] bg-[#27272A] hover:bg-[#323236] text-[#FAFAFA] font-medium text-[14px] border border-[#3F3F46] transition-colors duration-[180ms] cursor-pointer"
          >
            <UserPlus size={16} />
            Set User Role
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="h-10 flex items-center gap-2 px-4 rounded-[8px] bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-medium text-[14px] transition-colors duration-[180ms] cursor-pointer"
          >
            <Plus size={16} />
            New Role
          </button>
        </div>
      </div>

      {/* Main Grid: Roles Cards & User Role Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Roles List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-medium uppercase tracking-wider text-[#909099]">
              Defined Roles ({roles.length})
            </h2>
          </div>

          {isLoading ? (
            <div className="p-12 text-center text-[#909099] bg-[#141416] rounded-[12px] border border-[#27272A] space-y-3">
              <CommonLoadingBar />
              <p className="text-[13px]">Loading roles...</p>
            </div>
          ) : roles.length === 0 ? (
            <div className="p-12 text-center text-[#909099] bg-[#141416] rounded-[12px] border border-[#27272A]">
              <Shield className="w-9 h-9 mx-auto mb-2 text-[#62626B]" />
              <p className="text-[15px] font-medium text-[#FAFAFA]">No roles found</p>
              <p className="text-[13px] text-[#A1A1AA] mt-1">Create your first role using the 'New Role' button above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {roles.map((r) => (
                <div
                  key={r.id}
                  className="bg-[#141416] border border-[#27272A] rounded-[12px] p-5 hover:border-[#3F3F46] transition-colors duration-[180ms] group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-[8px] bg-[rgba(139,92,246,0.12)] text-[#A78BFA] border border-[rgba(139,92,246,0.25)] flex items-center justify-center">
                        <CheckCircle2 size={16} />
                      </div>
                      <div>
                        <h3 className="text-[15px] font-medium text-[#FAFAFA] group-hover:text-[#A78BFA] transition-colors">
                          {r.name}
                        </h3>
                        <span className="text-[11px] font-mono text-[#909099]">ID: {String(r.id || '').substring(0, 8)}...</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteRole(String(r.id), r.name)}
                      className="p-1.5 rounded-[8px] text-[#A1A1AA] hover:text-[#F87171] hover:bg-[#F87171]/10 transition-colors cursor-pointer"
                      title="Delete Role"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <p className="mt-3 text-[13px] text-[#A1A1AA] leading-relaxed min-h-[36px]">
                    {r.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 pt-3 border-t border-[#202023] flex items-center justify-between text-[12px] text-[#909099]">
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
          <h2 className="text-[13px] font-medium uppercase tracking-wider text-[#909099]">
            Inspect User Assignments
          </h2>

          <div className="bg-[#141416] border border-[#27272A] rounded-[12px] p-6 space-y-4">
            <form onSubmit={handleSearchUserRoles} className="space-y-3">
              <label className="text-[13px] font-medium text-[#E4E4E7] flex items-center gap-1.5">
                <Users size={15} className="text-[#A78BFA]" />
                Find Roles by User ID
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Enter User ID (e.g. 1)"
                  value={searchUserId}
                  onChange={(e) => setSearchUserId(e.target.value)}
                  className="flex-1 h-[40px] bg-[#18181B] border border-[#27272A] hover:border-[#3F3F46] rounded-[8px] px-3.5 text-[14px] text-[#D4D4D8] placeholder-[#909099] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/20 focus:border-[#A78BFA]"
                />
                <button
                  type="submit"
                  disabled={isSearchingUserRoles}
                  className="h-[40px] px-4 bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-medium text-[14px] rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Search size={15} />
                  Find
                </button>
              </div>
            </form>

            {searchedUser && (
              <div className="pt-4 border-t border-[#27272A] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[#FAFAFA]">
                    Roles for User #{searchedUser}
                  </span>
                  <span className="text-[12px] px-2.5 py-0.5 rounded-full bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25 font-medium">
                    {userRoles.length} Assigned
                  </span>
                </div>

                {userRoles.length === 0 ? (
                  <p className="text-[13px] text-[#909099] py-4 text-center bg-[#18181B] rounded-[8px] border border-[#27272A]">
                    No roles assigned to this user yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {userRoles.map((ur) => (
                      <div
                        key={ur.id.roleId}
                        className="flex items-center justify-between bg-[#18181B] p-3 rounded-[8px] border border-[#27272A]"
                      >
                        <div>
                          <p className="text-[13px] font-medium text-[#A78BFA]">{ur.role?.name}</p>
                          <p className="text-[12px] text-[#909099] truncate max-w-[170px]">
                            {ur.role?.description || 'Assigned role'}
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemoveRole(ur.id.userId, String(ur.id.roleId), ur.role?.name || '')}
                          className="p-1.5 rounded-[8px] text-[#A1A1AA] hover:text-[#F87171] hover:bg-[#F87171]/10 transition-colors cursor-pointer"
                          title="Revoke Role"
                        >
                          <Trash2 size={14} />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px] animate-fade-in">
          <div className="w-full max-w-md bg-[#18181B] border border-[#303034] rounded-[14px] p-6 shadow-2xl shadow-black/70 space-y-5 text-[#D4D4D8]">
            <div className="flex items-center justify-between pb-3 border-b border-[#27272A]">
              <h3 className="text-[16px] font-semibold text-[#FAFAFA] flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#A78BFA]" />
                Create New Role
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-[#A1A1AA] hover:text-[#FAFAFA] text-sm p-1.5 hover:bg-[#232326] rounded-[8px] transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRole} noValidate className="space-y-4">
              <div className="space-y-2">
                <label className="text-[13px] font-medium text-[#E4E4E7] block">Role Name *</label>
                <input
                  type="text"
                  placeholder="e.g. SUPER_ADMIN, OWNER, STAFF, PLAYER"
                  value={newRoleName}
                  onChange={(e) => {
                    setNewRoleName(e.target.value);
                    if (createRoleError) setCreateRoleError('');
                  }}
                  className={`w-full h-[42px] bg-[#141416] border rounded-[8px] px-3.5 text-[14px] text-[#D4D4D8] placeholder-[#909099] focus:outline-none focus:ring-2 ${
                    createRoleError
                      ? 'border-[#F87171] focus:ring-[#F87171]/20 focus:border-[#F87171]'
                      : 'border-[#27272A] hover:border-[#3F3F46] focus:ring-[#8B5CF6]/20 focus:border-[#A78BFA]'
                  }`}
                />
                {createRoleError && <p className="text-[11px] font-medium text-[#F87171]">{createRoleError}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-[13px] font-medium text-[#E4E4E7] block">Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe permissions or purpose of this role"
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  className="w-full bg-[#141416] border border-[#27272A] hover:border-[#3F3F46] rounded-[8px] px-3.5 py-2.5 text-[14px] text-[#D4D4D8] placeholder-[#909099] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/20 focus:border-[#A78BFA] resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#27272A]">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="h-10 px-4 rounded-[8px] text-[14px] font-medium text-[#FAFAFA] bg-[#27272A] hover:bg-[#323236] border border-[#3F3F46] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRole}
                  className="h-10 px-4 rounded-[8px] text-[14px] font-medium bg-[#7C3AED] hover:bg-[#6D28D9] text-white transition-colors cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px] animate-fade-in">
          <div className="w-full max-w-md bg-[#18181B] border border-[#303034] rounded-[14px] p-6 shadow-2xl shadow-black/70 space-y-5 text-[#D4D4D8]">
            <div className="flex items-center justify-between pb-3 border-b border-[#27272A]">
              <h3 className="text-[16px] font-semibold text-[#FAFAFA] flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#A78BFA]" />
                Set User Role (Single Role)
              </h3>
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="text-[#A1A1AA] hover:text-[#FAFAFA] text-sm p-1.5 hover:bg-[#232326] rounded-[8px] transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAssignRole} noValidate className="space-y-4">
              <div className="space-y-2">
                <label className="text-[13px] font-medium text-[#E4E4E7] block">User ID *</label>
                <input
                  type="number"
                  placeholder="Enter User ID (e.g. 1)"
                  value={assignUserId}
                  onChange={(e) => {
                    setAssignUserId(e.target.value);
                    if (assignErrors.userId) setAssignErrors((prev) => ({ ...prev, userId: undefined }));
                  }}
                  className={`w-full h-[42px] bg-[#141416] border rounded-[8px] px-3.5 text-[14px] text-[#D4D4D8] placeholder-[#909099] focus:outline-none focus:ring-2 ${
                    assignErrors.userId
                      ? 'border-[#F87171] focus:ring-[#F87171]/20 focus:border-[#F87171]'
                      : 'border-[#27272A] hover:border-[#3F3F46] focus:ring-[#8B5CF6]/20 focus:border-[#A78BFA]'
                  }`}
                />
                {assignErrors.userId && <p className="text-[11px] font-medium text-[#F87171]">{assignErrors.userId}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-[13px] font-medium text-[#E4E4E7] block">Select Role *</label>
                <select
                  value={assignRoleId}
                  onChange={(e) => {
                    setAssignRoleId(e.target.value);
                    if (assignErrors.roleId) setAssignErrors((prev) => ({ ...prev, roleId: undefined }));
                  }}
                  className={`w-full h-[42px] bg-[#141416] border rounded-[8px] px-3.5 text-[14px] text-[#D4D4D8] focus:outline-none focus:ring-2 cursor-pointer ${
                    assignErrors.roleId
                      ? 'border-[#F87171] focus:ring-[#F87171]/20 focus:border-[#F87171]'
                      : 'border-[#27272A] hover:border-[#3F3F46] focus:ring-[#8B5CF6]/20 focus:border-[#A78BFA]'
                  }`}
                >
                  <option value="" className="bg-[#1C1C1F] text-[#909099]">-- Choose a Role --</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id} className="bg-[#1C1C1F] text-[#FAFAFA]">
                      {r.name} ({r.description || 'No description'})
                    </option>
                  ))}
                </select>
                {assignErrors.roleId && <p className="text-[11px] font-medium text-[#F87171]">{assignErrors.roleId}</p>}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#27272A]">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="h-10 px-4 rounded-[8px] text-[14px] font-medium text-[#FAFAFA] bg-[#27272A] hover:bg-[#323236] border border-[#3F3F46] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAssign}
                  className="h-10 px-4 rounded-[8px] text-[14px] font-medium bg-[#7C3AED] hover:bg-[#6D28D9] text-white transition-colors cursor-pointer"
                >
                  {isSubmittingAssign ? 'Updating...' : 'Set Role'}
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
