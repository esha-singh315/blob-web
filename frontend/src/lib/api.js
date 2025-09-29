export const api = {
  async get(path) {
    const res = await fetch(path, { headers: this._headers() })
    return this._json(res)
  },
  async post(path, body, token) {
    const res = await fetch(path, {
      method: 'POST',
      headers: this._headers(token),
      body: JSON.stringify(body)
    })
    return this._json(res)
  },
  async put(path, body, token) {
    const res = await fetch(path, {
      method: 'PUT',
      headers: this._headers(token),
      body: JSON.stringify(body)
    })
    return this._json(res)
  },
  async del(path, token) {
    const res = await fetch(path, {
      method: 'DELETE',
      headers: this._headers(token)
    })
    if (res.status === 204) return null
    return this._json(res)
  },
  _headers(token) {
    const headers = { 'Content-Type': 'application/json' }
    if (token) headers['Authorization'] = `Bearer ${token}`
    return headers
  },
  async _json(res) {
    const text = await res.text()
    const data = text ? JSON.parse(text) : null
    if (!res.ok) throw data || { error: 'Request failed' }
    return data
  }
}


