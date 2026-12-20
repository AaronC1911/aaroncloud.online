import { build, commands, held, moves, names } from './fight.js?v=4'
const prefix = 'aaroncloud-technicalmma-v4-'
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
// from a known fighter schema and discard any unrecognised fields.
export function decode(data, template, reuseBuilds = false) {
  if (
    !Array.isArray(data?.people) ||
    data.people.length !== template.people.length
  )
    return
  if (
    ![60, 120, 180, 300, 600].includes(data.length) ||
    ![1, 2, 3, 4, 5].includes(data.rounds)
  )
    return
  const s = {
    ...template,
    length: data.length,
    rounds: data.rounds,
    events: [],
    end: null,
  }
  for (const k of ['time', 'elapsed', 'rest', 'intro', 'round', 'serial']) {
    if (!Number.isFinite(data[k])) return
    s[k] = data[k]
  }
  if (
    !Number.isInteger(s.round) ||
    s.round < 1 ||
    s.round > s.rounds ||
    !Array.isArray(data.cards) ||
    data.cards.length > s.rounds - 1 ||
    data.cards.length < s.round - 1 ||
    !data.cards.every(
      (c) =>
        Array.isArray(c) &&
        c.length === template.people.length &&
        c.every(
          (row) =>
            Array.isArray(row) &&
            row.length === 10 &&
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
      b: reuseBuilds ? p.b : build(remote.b),
      name: p.id > 1 && names.includes(remote.name) ? remote.name : p.name,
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
      !Number.isInteger(remote.target) ||
      !template.people[remote.target] ||
      template.people[remote.target].team === p.team ||
      (f.pair !== -1 &&
        (!Number.isInteger(f.pair) ||
          !template.people[f.pair] ||
          template.people[f.pair].team === p.team)) ||
      f.stamina < 0 ||
      f.stamina > 100 ||
      f.maxStamina < 0 ||
      f.maxStamina > 100 ||
      !['', 'high', 'low', 'sprawl', 'check', 'catch'].includes(remote.guard)
    )
      return
    f.target = remote.target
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
          Number.isInteger(e?.who) &&
          !!s.people[e.who] &&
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
      finisher:
        Number.isInteger(data.end.finisher) &&
        s.people[data.end.finisher]?.team === data.end.winner
          ? data.end.finisher
          : data.end.winner,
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
export function lobby(type, code, cb, mode = 'quick') {
  const queue = prefix + 'queue-' + mode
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
        packet.length > 32000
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
