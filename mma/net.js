import { build, commands, held, moves } from './fight.js?v=3'
const prefix = 'aaroncloud-breakfall-v3-',
  queue = prefix + 'queue'
export function safeInput(data) {
  return {
    ...(Number.isFinite(data?.yaw) ? { yaw: data.yaw } : {}),
    keys: Array.isArray(data?.keys)
      ? held.filter((k) => data.keys.includes(k))
      : [],
    ...([0, 1].includes(data?.side) ? { side: data.side } : {}),
    ...([0, 1, 2].includes(data?.pick) ? { pick: data.pick } : {}),
    ...(data?.body === true ? { body: true } : {}),
    key: commands.has(data?.key) ? data.key : '',
  }
}
// No remote HTML, identities, progression, or executable moves. Rebuild a guest's view
// from a known two-fighter schema and discard any unrecognised fields.
export function decode(data, template) {
  if (!Array.isArray(data?.people) || data.people.length !== 2) return
  const s = { ...template, events: [], end: null }
  for (const k of ['time', 'elapsed', 'rest', 'intro', 'round', 'serial']) {
    if (!Number.isFinite(data[k])) return
    s[k] = data[k]
  }
  if (
    ![1, 2, 3].includes(s.round) ||
    !Array.isArray(data.cards) ||
    data.cards.length > 2 ||
    !data.cards.every(
      (c) =>
        Array.isArray(c) &&
        c.length === 2 &&
        c.every(
          (row) =>
            Array.isArray(row) &&
            row.length === 9 &&
            row.every(Number.isFinite),
        ),
    )
  )
    return
  s.cards = data.cards
  s.people = []
  for (const p of template.people) {
    const remote = data.people[p.id]
    if (
      !remote ||
      !Array.isArray(remote.arms) ||
      remote.arms.length !== 2 ||
      !remote.arms.every(Number.isFinite) ||
      !Array.isArray(remote.legs) ||
      remote.legs.length !== 2 ||
      !remote.legs.every(Number.isFinite)
    )
      return
    const f = {
      ...p,
      b: build(remote.b),
      arms: remote.arms,
      legs: remote.legs,
      ko: !!remote.ko,
    }
    for (const [k, v] of Object.entries(p))
      if (typeof v === 'number' && !['id', 'team', 'target'].includes(k)) {
        if (!Number.isFinite(remote[k]) || Math.abs(remote[k]) > 1e5) return
        f[k] = remote[k]
      }
    if (
      !['free', 'clinch', 'top', 'bottom', 'catch', 'caught'].includes(
        remote.mode,
      ) ||
      ![0, 1].includes(f.lead) ||
      ![-1, 0, 1].includes(f.side) ||
      ![-1, 1 - f.id].includes(f.pair) ||
      !['', 'high', 'low', 'sprawl', 'check', 'catch'].includes(remote.guard)
    )
      return
    f.mode = remote.mode
    f.move = Object.hasOwn(moves, remote.move) ? remote.move : ''
    f.guard = remote.guard
    s.people.push(f)
  }
  if (Array.isArray(data.events))
    s.events = data.events
      .slice(-2)
      .filter(
        (e) =>
          [0, 1].includes(e?.who) &&
          typeof e.msg === 'string' &&
          Number.isFinite(e.force) &&
          Number.isFinite(e.id),
      )
      .map((e) => ({ ...e, msg: e.msg.slice(0, 38) }))
  if (
    data.end &&
    [-1, 0, 1].includes(data.end.winner) &&
    ['Knockout', 'Body TKO', 'Tap out', 'Judges’ decision'].includes(
      data.end.reason,
    )
  )
    s.end = {
      winner: data.end.winner,
      reason: data.end.reason,
      finisher: data.end.winner,
    }
  return s
}
let loading
function library() {
  if (window.Peer) return Promise.resolve()
  return (loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = new URL('lib/peerjs.min.js', import.meta.url)
    script.onload = resolve
    script.onerror = () => {
      loading = null
      reject()
    }
    document.head.append(script)
  }))
}
export function lobby(type, code, cb) {
  let peer,
    conn,
    closed = false,
    connected = false,
    timer,
    watch,
    last = performance.now()
  function close() {
    closed = true
    clearTimeout(timer)
    clearInterval(watch)
    conn?.close()
    peer?.destroy()
  }
  function fail(msg) {
    if (closed) return
    close()
    cb.failed(msg)
  }
  function accept(c, host) {
    if (closed || conn) {
      c.close()
      return
    }
    conn = c
    c.on('data', (packet) => {
      if (
        closed ||
        !connected ||
        typeof packet !== 'string' ||
        packet.length > 16000
      )
        return
      let data
      try {
        data = JSON.parse(packet)
      } catch {
        return
      }
      last = performance.now()
      cb.receive(data)
    })
    c.on('close', () => fail('Opponent disconnected.'))
    c.on('error', () => fail('Could not maintain a direct connection.'))
    c.on('open', () => {
      if (closed) return
      clearTimeout(timer)
      connected = true
      last = performance.now()
      // Release the rendezvous ID. Existing WebRTC connections stay open.
      if (host) peer.disconnect()
      watch = setInterval(() => {
        if (performance.now() - last > 7500) fail('Connection timed out.')
      }, 1000)
      cb.ready(host)
    })
  }
  function open(host) {
    if (closed) return
    const id = type === 'queue' ? queue : prefix + code
    const p = (peer = new Peer(host ? id : undefined, {
      secure: true,
      debug: 0,
    }))
    p.on('error', (e) => {
      if (closed || peer !== p || connected) return
      if (type === 'queue' && host && e.type === 'unavailable-id') {
        p.destroy()
        open(false)
      } else
        fail(
          e.type === 'peer-unavailable'
            ? 'Room not found. Check the code.'
            : 'Signaling is unavailable. Try again or play a CPU.',
        )
    })
    p.on('open', () => {
      if (closed) return
      if (host) cb.wait()
      else
        accept(p.connect(id, { reliable: true, serialization: 'raw' }), false)
    })
    p.on('connection', (c) => {
      if (host) accept(c, true)
      else c.close()
    })
  }
  timer = setTimeout(
    () =>
      fail(
        type === 'queue'
          ? 'No opponent found in 25 seconds.'
          : 'Room timed out. Create or join a new room.',
      ),
    type === 'queue' ? 25000 : type === 'join' ? 18000 : 120000,
  )
  library()
    .then(() => open(type !== 'join'))
    .catch(() => fail('Online library unavailable.'))
  return {
    close,
    send(data) {
      if (!closed && conn?.open && conn.dataChannel.bufferedAmount < 65536)
        conn.send(JSON.stringify(data))
    },
  }
}
