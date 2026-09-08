import { createClient } from '@supabase/supabase-js'

const supabaseUrl     = import.meta.env.VITE_SUPABASE_URL     ?? ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''

// Exported because register() has to call /auth/v1/signup with a plain
// fetch -- see the comment on register() in useAuth.js for why.
export const SUPABASE_URL = supabaseUrl
export const SUPABASE_ANON_KEY = supabaseAnonKey

// Detect placeholder / unconfigured values
export const SUPABASE_CONFIGURED =
  !!supabaseUrl &&
  !!supabaseAnonKey &&
  !supabaseUrl.includes('your-project')

// Always create the client so imports never throw.
// When not configured, disable session persistence so Navigator LockManager
// never fights over "sb-placeholder-auth-token" (useAuth routes to mock auth).
export const supabase = createClient(
  SUPABASE_CONFIGURED ? supabaseUrl : 'https://placeholder.supabase.co',
  SUPABASE_CONFIGURED ? supabaseAnonKey : 'placeholder-anon-key',
  SUPABASE_CONFIGURED
    ? undefined
    : {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
          storageKey: 'acra-sb-placeholder',
        },
      },
)
