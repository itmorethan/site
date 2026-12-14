import { useMutation } from '@tanstack/vue-query'
import * as api from '@/features/profile/api'
import { useSession } from '@/features/auth/useSession'

export function useUpdateProfile() {
  const { setPerson } = useSession()
  return useMutation({
    mutationFn: (payload: api.ProfilePayload) => api.updateProfile(payload),
    onSuccess: (updated) => {
      setPerson(updated)
    },
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: api.PasswordChangePayload) => api.changePassword(payload),
  })
}

export function useDeleteAccount() {
  const { clearSession } = useSession()
  return useMutation({
    mutationFn: () => api.deleteAccount(),
    onSuccess: () => {
      clearSession()
    },
  })
}
