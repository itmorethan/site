import { ref } from 'vue'
import * as auth from '@/features/auth/api'
import { queryClient } from '@/app/queryClient'
import type { Person } from '@/shared/api/types'
import { useNotifications } from '@/shared/composables/useNotifications'

const person = ref<Person | null>(null)
let loaded: Promise<void> | null = null

/** The signed-in person. The tokens are kept by the server in HttpOnly cookies. */
export function useSession() {
  async function load(): Promise<void> {
    loaded ??= auth
      .getMe()
      .then((me) => {
        person.value = me
      })
      .catch(() => {
        person.value = null
      })
    return loaded
  }

  async function register(name: string, email: string, password: string): Promise<void> {
    await auth.register(name, email, password)
    await login(email, password)
  }

  async function login(email: string, password: string): Promise<void> {
    const me = await auth.login(email, password)
    queryClient.clear()
    person.value = me
    loaded = Promise.resolve()
  }

  function setPerson(me: Person): void {
    person.value = me
    loaded = Promise.resolve()
  }

  function clearSession(): void {
    person.value = null
    loaded = Promise.resolve()
    queryClient.clear()
    useNotifications().clear()
  }

  async function logout(): Promise<void> {
    try {
      await auth.logout()
    } catch {
      // Clear local session state even if the backend session is already invalidated.
    } finally {
      clearSession()
    }
  }

  return { person, load, register, login, logout, setPerson, clearSession }
}
