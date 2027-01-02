const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const sessionKey = 'minisells-auth-session'
const sessionRefreshPromises = new Map()

function notifySessionExpired() {
  window.dispatchEvent(new Event('minisells:session-expired'))
}

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

async function databaseRequest(path, { method = 'GET', body, token, prefer, range } = {}) {
  if (!supabaseConfigured) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.')
  }
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method,
    ...(method === 'GET' ? { cache: 'no-store' } : {}),
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${token || supabaseAnonKey}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(prefer ? { Prefer: prefer } : {}),
      ...(range ? { Range: range, 'Range-Unit': 'items' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.message || result.msg || 'The database request could not be completed.')
  }
  return result
}

async function fetchAllRows(path, options = {}) {
  const pageSize = 1000
  const rows = []
  for (let offset = 0; ; offset += pageSize) {
    const page = await databaseRequest(path, {
      ...options,
      range: `${offset}-${offset + pageSize - 1}`,
    })
    rows.push(...page)
    if (page.length < pageSize) return rows
  }
}

export async function fetchPublicProducts() {
  const params = new URLSearchParams({
    select: 'id,category,name,description,item_type,price,preview_url,created_at',
    order: 'created_at.desc',
  })
  return fetchAllRows(`public_products?${params}`)
}

export async function fetchSellerProducts(sellerId, token) {
  const params = new URLSearchParams({
    select: 'id,category,name,item_type,price,preview_url,status,created_at',
    seller_id: `eq.${sellerId}`,
    order: 'created_at.desc',
  })
  return fetchAllRows(`products?${params}`, { token })
}

export async function fetchAdminProducts(token) {
  const params = new URLSearchParams({
    select: 'id,seller_id,category,name,description,item_type,price,preview_url,status,created_at',
    order: 'created_at.desc',
  })
  return fetchAllRows(`products?${params}`, { token })
}

export async function fetchAdminProfiles(token) {
  return fetchAllRows('rpc/admin_list_accounts', {
    method: 'POST',
    token,
    body: {},
  })
}

export async function updateAdminAccount(userId, role, isBanned, token) {
  return databaseRequest('rpc/admin_update_account', {
    method: 'POST',
    token,
    body: {
      p_user_id: userId,
      p_role: role,
      p_is_banned: isBanned,
    },
  })
}

export async function fetchAdminOrders(token) {
  const params = new URLSearchParams({
    select: 'id,buyer_id,seller_id,total_amount,order_status,payment_status,shipping_name,shipping_phone,shipping_address,shipping_district,shipping_city,shipping_postal_code,created_at',
    order: 'created_at.desc',
  })
  return fetchAllRows(`orders?${params}`, { token })
}

export async function fetchAdminOrderItems(token) {
  const params = new URLSearchParams({
    select: 'order_id,product_name,quantity,unit_price',
  })
  return fetchAllRows(`order_items?${params}`, { token })
}

export async function updateAdminProductStatus(productId, status, token) {
  const params = new URLSearchParams({ id: `eq.${productId}` })
  const updated = await databaseRequest(`products?${params}`, {
    method: 'PATCH',
    token,
    prefer: 'return=representation',
    body: { status },
  })
  if (updated.length === 0) throw new Error('This listing could not be updated. Refresh the dashboard and try again.')
}

export async function deleteSellerProduct(productId, token) {
  const params = new URLSearchParams({ id: `eq.${productId}` })
  await databaseRequest(`products?${params}`, { method: 'DELETE', token, prefer: 'return=minimal' })
}

export async function fetchSellerOrders(token) {
  const params = new URLSearchParams({
    select: 'id,total_amount,order_status,delivery_stage,estimated_delivery_at,created_at,shipping_name,shipping_phone,shipping_address,shipping_district,shipping_city,shipping_postal_code,shipping_latitude,shipping_longitude,shipping_location_accuracy',
    order: 'created_at.desc',
  })
  return databaseRequest(`seller_order_requests?${params}`, { token })
}

export async function fetchSellerOrderItems(token) {
  const params = new URLSearchParams({
    select: 'order_id,product_name,quantity,unit_price,preview_url',
  })
  return databaseRequest(`seller_order_items?${params}`, { token })
}

export async function fetchBuyerOrders(buyerId, token) {
  const params = new URLSearchParams({
    select: 'id,total_amount,order_status,delivery_stage,estimated_delivery_at,payment_status,payment_method,shipping_name,shipping_phone,shipping_address,shipping_district,shipping_city,shipping_postal_code,shipping_latitude,shipping_longitude,shipping_location_accuracy,created_at',
    buyer_id: `eq.${buyerId}`,
    order: 'created_at.desc',
  })
  return databaseRequest(`orders?${params}`, { token })
}

export async function cancelBuyerOrderRequest(orderId, token) {
  return databaseRequest('rpc/cancel_buyer_order_request', {
    method: 'POST',
    token,
    body: { p_order_id: orderId },
  })
}

export async function deleteBuyerOrderRequest(orderId, token) {
  return databaseRequest('rpc/delete_buyer_order_request', {
    method: 'POST',
    token,
    body: { p_order_id: orderId },
  })
}

export async function completeBuyerOrderRequest(orderId, token) {
  return databaseRequest('rpc/complete_buyer_order_request', {
    method: 'POST',
    token,
    body: { p_order_id: orderId },
  })
}

export async function fetchCurrentProfile(userId, token) {
  const params = new URLSearchParams({
    select: 'id,role,full_name,mobile_number,is_banned',
    id: `eq.${userId}`,
  })
  const [profile] = await databaseRequest(`profiles?${params}`, { token })
  return profile || null
}

export async function fetchOrderTracking(token, orderIds = []) {
  const params = new URLSearchParams({
    select: 'order_id,driver_id,latitude,longitude,started_latitude,started_longitude,started_at,status,estimated_delivery_at,updated_at',
    order: 'updated_at.desc',
  })
  if (orderIds.length > 0) params.set('order_id', `in.(${orderIds.join(',')})`)
  return databaseRequest(`delivery_tracking?${params}`, { token })
}

export async function fetchBuyerOrderItems(token, orderIds) {
  if (orderIds.length === 0) return []
  const params = new URLSearchParams({
    select: 'order_id,product_name,quantity,unit_price,preview_url',
    order_id: `in.(${orderIds.join(',')})`,
  })
  return databaseRequest(`buyer_order_items?${params}`, { token })
}

export async function fetchBuyerOrderReviews(token, orderIds) {
  if (orderIds.length === 0) return []
  const params = new URLSearchParams({
    select: 'order_id,rating',
    order_id: `in.(${orderIds.join(',')})`,
  })
  return databaseRequest(`order_reviews?${params}`, { token })
}

export async function fetchBuyerPlatformReviews(token, orderIds) {
  if (orderIds.length === 0) return []
  const params = new URLSearchParams({
    select: 'order_id,rating',
    order_id: `in.(${orderIds.join(',')})`,
  })
  return databaseRequest(`platform_reviews?${params}`, { token })
}

export async function fetchPlatformRatingSummary() {
  const [summary] = await databaseRequest('platform_rating_summary?select=average_rating,rating_count')
  if (!summary) throw new Error('The platform rating summary could not be loaded.')
  return summary
}

export async function submitBuyerOrderReview(orderId, rating, token) {
  return databaseRequest('rpc/submit_order_review', {
    method: 'POST',
    token,
    body: { p_order_id: orderId, p_rating: rating },
  })
}

export async function submitPlatformReview(orderId, rating, token) {
  return databaseRequest('rpc/submit_platform_review', {
    method: 'POST',
    token,
    body: { p_order_id: orderId, p_rating: rating },
  })
}

export async function createOrderRequests({ items, shipping }, token) {
  return databaseRequest('rpc/create_marketplace_order_requests_with_location', {
    method: 'POST',
    token,
    body: {
      p_items: items,
      p_shipping_name: shipping.name,
      p_shipping_phone: shipping.phone,
      p_shipping_address: shipping.address,
      p_shipping_district: shipping.district,
      p_shipping_city: shipping.city,
      p_shipping_postal_code: shipping.postalCode,
      p_shipping_latitude: shipping.latitude,
      p_shipping_longitude: shipping.longitude,
      p_shipping_location_accuracy: shipping.locationAccuracy,
    },
  })
}

export async function completeSellerDelivery(orderId, token) {
  return databaseRequest('rpc/complete_seller_delivery', {
    method: 'POST',
    token,
    body: { p_order_id: orderId },
  })
}

export async function startSellerDelivery(orderId, estimatedDeliveryAt, token) {
  return databaseRequest('rpc/start_seller_delivery', {
    method: 'POST',
    token,
    body: { p_order_id: orderId, p_estimated_delivery_at: estimatedDeliveryAt },
  })
}

export async function markSellerDeliveryHalfway(orderId, token) {
  return databaseRequest('rpc/mark_seller_delivery_halfway', {
    method: 'POST',
    token,
    body: { p_order_id: orderId },
  })
}

export async function respondToSellerOrder(orderId, accept, token) {
  return databaseRequest('rpc/respond_to_seller_order', {
    method: 'POST',
    token,
    body: { p_order_id: orderId, p_accept: accept },
  })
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
    uploaded.status = 'approved'
    const updated = await databaseRequest(`products?id=eq.${encodeURIComponent(productId)}&select=id`, {
      method: 'PATCH',
      token,
      prefer: 'return=representation',
      body: uploaded,
    })
    if (updated.length !== 1) throw new Error('Your listing was saved, but its files could not be attached. It will remain in your listings as pending.')
  }
  return uploaded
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
  const expiresAt = Number(session.expires_at)
  const expiresIn = Number(session.expires_in)
  const normalizedSession = {
    ...session,
    expires_at: Number.isFinite(expiresAt) && expiresAt > 0
      ? expiresAt
      : Math.floor(Date.now() / 1000) + (Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600),
  }
  window.sessionStorage.setItem(sessionKey, JSON.stringify(normalizedSession))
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
  } catch (error) {
    if (![400, 401, 403].includes(error.status)) throw error
  } finally {
    storeSession(null)
  }
}

function refreshSession(session) {
  const refreshToken = session.refresh_token
  const inFlightRefresh = sessionRefreshPromises.get(refreshToken)
  if (inFlightRefresh) return inFlightRefresh

  const refreshPromise = (async () => {
      try {
        const refreshed = await request('token', {
          body: { refresh_token: refreshToken },
          query: '?grant_type=refresh_token',
        })
        if (!refreshed.access_token) {
          const error = new Error('Your session expired. Sign in again.')
          error.status = 401
          throw error
        }
        const expiresIn = Number(refreshed.expires_in)
        const normalizedSession = {
          ...refreshed,
          expires_at: Number.isFinite(Number(refreshed.expires_at)) && Number(refreshed.expires_at) > 0
            ? Number(refreshed.expires_at)
            : Math.floor(Date.now() / 1000) + (Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600),
        }
        if (getStoredSession()?.refresh_token !== refreshToken) {
          const error = new Error('Your session changed while refreshing. Sign in again.')
          error.status = 401
          throw error
        }
        storeSession(normalizedSession)
        return normalizedSession
      } catch (error) {
        if ([400, 401, 403].includes(error.status) && getStoredSession()?.refresh_token === refreshToken) {
          storeSession(null)
          notifySessionExpired()
        }
        throw error
      } finally {
        sessionRefreshPromises.delete(refreshToken)
      }
  })()
  sessionRefreshPromises.set(refreshToken, refreshPromise)
  return refreshPromise
}

async function getValidSession() {
  let session = getStoredSession()
  if (!session?.access_token) return null

  const expiresAt = Number(session.expires_at)
  if (!Number.isFinite(expiresAt) || expiresAt * 1000 < Date.now() + 30_000) {
    if (!session.refresh_token) {
      storeSession(null)
      notifySessionExpired()
      return null
    }
    session = await refreshSession(session)
  }
  return session
}

export async function restoreSession() {
  let session
  try {
    session = await getValidSession()
  } catch (error) {
    if ([400, 401, 403].includes(error.status)) return null
    throw error
  }
  if (!session) return null

  try {
    const user = await request('user', { method: 'GET', token: session.access_token })
    return { session, user }
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      storeSession(null)
      notifySessionExpired()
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

export async function getAccessToken() {
  const session = await getValidSession()
  return session?.access_token || null
}
