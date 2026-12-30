const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const sessionKey = 'minisells-auth-session'

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

async function databaseRequest(path, { method = 'GET', body, token, prefer } = {}) {
  if (!supabaseConfigured) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.')
  }
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${token || supabaseAnonKey}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.message || result.msg || 'The database request could not be completed.')
  }
  return result
}

export async function fetchPublicProducts() {
  const params = new URLSearchParams({
    select: 'id,category,name,description,item_type,price,preview_url,created_at',
    order: 'created_at.desc',
    limit: '100',
  })
  return databaseRequest(`public_products?${params}`)
}

export async function createPendingProduct({ sellerId, category, name, description, itemType, price }, token) {
  return databaseRequest('products?select=id,name,status', {
    method: 'POST',
    token,
    prefer: 'return=representation',
    body: [{
      seller_id: sellerId,
      category,
      name,
      description,
      item_type: itemType,
      price: Number(price),
      status: 'pending',
    }],
  })
}

export async function uploadListingAssets({ productId, preview, digitalFile, itemType, token }) {
  const uploaded = {}
  if (preview) {
    uploaded.preview_url = await uploadObject('product-previews', productId, preview, token)
  }
  if (itemType === 'digital' && digitalFile) {
    uploaded.private_file_path = await uploadObject('product-files', productId, digitalFile, token)
  }
  if (Object.keys(uploaded).length > 0) {
    await databaseRequest(`products?id=eq.${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      token,
      prefer: 'return=minimal',
      body: uploaded,
    })
  }
}

async function uploadObject(bucket, productId, file, token) {
  const extensionByType = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'application/pdf': 'pdf',
  }
  const extension = extensionByType[file.type]
  if (!extension) throw new Error('Unsupported file type.')

  const path = `${productId}/${crypto.randomUUID()}.${extension}`
  const response = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${path}`, {
    method: 'POST',
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': file.type,
      'x-upsert': 'false',
    },
    body: file,
  })
  if (!response.ok) {
    const result = await response.json().catch(() => ({}))
    throw new Error(result.message || result.error || 'The file could not be uploaded.')
  }
  return bucket === 'product-previews'
    ? `${supabaseUrl}/storage/v1/object/public/${bucket}/${path}`
    : path
}

function getStoredSession() {
  try {
    const stored = window.sessionStorage.getItem(sessionKey)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

function storeSession(session) {
  if (!session) {
    window.sessionStorage.removeItem(sessionKey)
    return
  }
  window.sessionStorage.setItem(sessionKey, JSON.stringify(session))
}

async function request(path, { method = 'POST', body, token, query = '' } = {}) {
  if (!supabaseConfigured) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.')
  }

  const response = await fetch(`${supabaseUrl}/auth/v1/${path}${query}`, {
    method,
    headers: {
      apikey: supabaseAnonKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })

  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(result.msg || result.message || result.error_description || result.error || 'The authentication request could not be completed.')
    error.status = response.status
    throw error
  }
  return result
}

export async function registerWithEmail({ name, email, phone, password }) {
  const result = await request('signup', {
    body: {
      email,
      password,
      data: { full_name: name, mobile_number: phone },
    },
    query: `?redirect_to=${encodeURIComponent(`${window.location.origin}/?auth=verify`)}`,
  })
  if (result.access_token) storeSession(result)
  return result
}

export async function signInWithEmail({ email, password }) {
  const result = await request('token', {
    body: { email, password },
    query: '?grant_type=password',
  })
  if (result.access_token) storeSession(result)
  return result
}

export async function requestPasswordReset(email) {
  return request('recover', {
    body: { email },
    query: `?redirect_to=${encodeURIComponent(`${window.location.origin}/?auth=reset`)}`,
  })
}

export async function updatePassword(password, accessToken) {
  return request('user', {
    method: 'PUT',
    body: { password },
    token: accessToken,
  })
}

export async function verifyEmailToken(tokenHash, type = 'signup') {
  const result = await request('verify', { body: { token_hash: tokenHash, type } })
  if (result.access_token) storeSession(result)
  return result
}

export async function signOut() {
  const session = getStoredSession()
  try {
    if (session?.access_token) await request('logout', { token: session.access_token })
  } finally {
    storeSession(null)
  }
}

export async function restoreSession() {
  let session = getStoredSession()
  if (!session?.access_token) return null

  if (session.expires_at && session.expires_at * 1000 < Date.now() + 30_000) {
    if (!session.refresh_token) {
      storeSession(null)
      return null
    }
    session = await request('token', {
      body: { refresh_token: session.refresh_token },
      query: '?grant_type=refresh_token',
    })
    if (!session.access_token) {
      storeSession(null)
      return null
    }
    storeSession(session)
  }

  try {
    const user = await request('user', { method: 'GET', token: session.access_token })
    return { session, user }
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      storeSession(null)
      return null
    }
    throw error
  }
}

export function acceptSessionFromUrl() {
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const query = new URLSearchParams(window.location.search)
  const accessToken = hash.get('access_token')
  if (!accessToken) return null

  const expiresIn = Number(hash.get('expires_in') || 3600)
  const session = {
    access_token: accessToken,
    refresh_token: hash.get('refresh_token'),
    token_type: hash.get('token_type') || 'bearer',
    expires_at: Math.floor(Date.now() / 1000) + expiresIn,
  }
  storeSession(session)
  window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`)
  return { session, recovery: hash.get('type') === 'recovery' || query.get('auth') === 'reset' }
}

export function getAccessToken() {
  return getStoredSession()?.access_token || null
}
