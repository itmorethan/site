import { ref } from 'vue'
import * as auth from '@/api/auth'
import type { Person } from '@/api/types'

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

  async function login(email: string, password: string): Promise<void> {
    person.value = await auth.login(email, password)
    loaded = Promise.resolve()
  }

  async function logout(): Promise<void> {
    try {
      await auth.logout()
    } finally {
      person.value = null
    }
  }

  return { person, load, login, logout }
}
