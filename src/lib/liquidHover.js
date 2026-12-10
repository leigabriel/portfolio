/**
 * Liquid / fish-eye hover for images.
 *
 * Put `data-liquid` on an element that contains one <img>. While a mouse hovers
 * it, a single shared WebGL canvas is laid over the element and redraws the image
 * through a lens: the area under the pointer bulges like a fish-eye, twists and
 * ripples like water, and splits colour slightly at the edge. The effect eases in
 * and out, the canvas is removed on leave, and only one exists at a time, so the
 * cost is one small draw per frame while hovering. Touch devices and reduced
 * motion are skipped.
 */

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
}`

const FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uHost;      // host size in px
uniform vec4 uRect;      // image rect inside the host: x, y, w, h in px
uniform vec2 uTexSize;
uniform vec2 uMouse;     // px, top-left origin
uniform float uStrength; // 0..1
uniform float uTime;
uniform float uContain;  // 1 = object-fit: contain, 0 = cover

vec2 fit(vec2 px) {
    vec2 uv = (px - uRect.xy) / uRect.zw;
    float ra = uRect.z / uRect.w;
    float ta = uTexSize.x / uTexSize.y;
    vec2 s = uContain > 0.5
        ? (ra > ta ? vec2(ra / ta, 1.0) : vec2(1.0, ta / ra))
        : (ra > ta ? vec2(1.0, ta / ra) : vec2(ra / ta, 1.0));
    uv = (uv - 0.5) * s + 0.5;
    return uv; // texture is uploaded unflipped, so v = 0 is already the image top
}

vec4 sampleTex(vec2 uv) {
    if (uContain > 0.5 && (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0)) return vec4(0.0);
    return texture2D(uTex, clamp(uv, 0.0, 1.0));
}

void main() {
    vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uHost;
    vec2 d = px - uMouse;
    float r = length(d);
    float radius = min(uHost.x, uHost.y) * 0.62;
    float t = smoothstep(radius, 0.0, r);
    float k = t * t * uStrength;

    // Fish-eye: pull the sample point toward the pointer so the centre magnifies.
    vec2 p = px - d * (k * 0.5);
    // Twist the lens a little.
    float a = k * 0.6;
    vec2 q = p - uMouse;
    p = uMouse + mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
    // Water ripples travelling outward from the pointer.
    vec2 dir = d / max(r, 1.0);
    p += dir * sin(r * 0.05 - uTime * 4.0) * t * uStrength * 5.0;

    vec2 off = dir * k * 0.004 * min(uHost.x, uHost.y) / max(uRect.z, 1.0);
    float cr = sampleTex(fit(p) + off).r;
    vec4 g = sampleTex(fit(p));
    float cb = sampleTex(fit(p) - off).b;
    gl_FragColor = vec4(cr, g.g, cb, g.a);
}`

const MAX_DPR = 1.5
const textures = new Map()
let gl = null
let canvas = null
let program = null
let uniforms = null
let active = null
const hostSessions = new WeakMap()

function compile(type, source) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    return shader
}

function setup() {
    if (gl) return true
    // Off-screen render target shared by every hovered image. Each session copies
    // the finished frame into its own 2D canvas, so one image can fade out while
    // the next one fades in.
    canvas = document.createElement('canvas')
    gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false })
    if (!gl) return false

    program = gl.createProgram()
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl = null
        return false
    }
    gl.useProgram(program)

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    uniforms = {}
    for (const name of ['uTex', 'uHost', 'uRect', 'uTexSize', 'uMouse', 'uStrength', 'uTime', 'uContain']) {
        uniforms[name] = gl.getUniformLocation(program, name)
    }
    gl.uniform1i(uniforms.uTex, 0)
    return true
}

// Textures come from a separate CORS-enabled request: the page's own <img> was
// loaded without CORS, and a tainted image cannot be uploaded to WebGL.
function loadTexture(url) {
    if (textures.has(url)) return textures.get(url)
    const entry = { ready: false, failed: false, texture: null, width: 1, height: 1 }
    textures.set(url, entry)
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.decoding = 'async'
    image.onload = () => {
        try {
            if (!setup()) throw new Error('no webgl')
            const texture = gl.createTexture()
            gl.bindTexture(gl.TEXTURE_2D, texture)
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
            entry.texture = texture
            entry.width = image.naturalWidth
            entry.height = image.naturalHeight
            entry.ready = true
        } catch {
            entry.failed = true
        }
    }
    image.onerror = () => {
        entry.failed = true
    }
    image.src = url
    return entry
}

function finish(session) {
    session.img.style.visibility = session.prevVisibility
    if (session.view.parentNode === session.host) session.host.removeChild(session.view)
    if (session.prevPosition) session.host.style.position = session.prevPosition
    if (active === session) active = null
    if (hostSessions.get(session.host) === session) hostSessions.delete(session.host)
}

function frame(session) {
    if (session.dead) return
    session.raf = requestAnimationFrame(() => frame(session))

    session.strength += ((session.hovering ? 1 : 0) - session.strength) * 0.1
    session.mx += (session.tx - session.mx) * 0.2
    session.my += (session.ty - session.my) * 0.2

    if (!session.hovering && session.strength < 0.01) {
        session.dead = true
        cancelAnimationFrame(session.raf)
        finish(session)
        return
    }

    const entry = session.entry
    if (entry.failed) {
        session.hovering = false
        session.strength = 0
        return
    }
    if (!entry.ready) return

    const hostRect = session.host.getBoundingClientRect()
    const imgRect = session.img.getBoundingClientRect()
    if (!hostRect.width || !hostRect.height) return

    if (session.view.parentNode !== session.host) {
        session.host.appendChild(session.view)
        session.img.style.visibility = 'hidden'
    }
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
    const w = Math.round(hostRect.width * dpr)
    const h = Math.round(hostRect.height * dpr)
    if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
    }

    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, entry.texture)
    gl.uniform2f(uniforms.uHost, hostRect.width, hostRect.height)
    gl.uniform4f(uniforms.uRect, imgRect.left - hostRect.left, imgRect.top - hostRect.top, imgRect.width, imgRect.height)
    gl.uniform2f(uniforms.uTexSize, entry.width, entry.height)
    gl.uniform2f(uniforms.uMouse, session.mx, session.my)
    gl.uniform1f(uniforms.uStrength, session.strength)
    gl.uniform1f(uniforms.uTime, (performance.now() - session.start) / 1000)
    gl.uniform1f(uniforms.uContain, session.contain ? 1 : 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    if (session.view.width !== w || session.view.height !== h) {
        session.view.width = w
        session.view.height = h
    }
    session.ctx.clearRect(0, 0, w, h)
    session.ctx.drawImage(canvas, 0, 0)
}

function begin(host, event) {
    const img = host.querySelector('img')
    if (!img || !img.currentSrc) return
    // Coming back to an image that is still easing out: pick it up where it is.
    const existing = hostSessions.get(host)
    if (existing && !existing.dead) {
        existing.hovering = true
        active = existing
        return
    }

    const entry = loadTexture(img.currentSrc)
    if (entry.failed) return

    const rect = host.getBoundingClientRect()
    const hostPosition = getComputedStyle(host).position
    const view = document.createElement('canvas')
    view.setAttribute('aria-hidden', 'true')
    Object.assign(view.style, {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: '2',
    })
    const session = {
        view,
        ctx: view.getContext('2d'),
        host,
        img,
        entry,
        hovering: true,
        dead: false,
        strength: 0,
        tx: event.clientX - rect.left,
        ty: event.clientY - rect.top,
        mx: event.clientX - rect.left,
        my: event.clientY - rect.top,
        start: performance.now(),
        contain: getComputedStyle(img).objectFit === 'contain',
        prevVisibility: img.style.visibility,
        prevPosition: hostPosition === 'static' ? host.style.position : '',
    }
    if (hostPosition === 'static') host.style.position = 'relative'
    active = session
    hostSessions.set(host, session)
    session.raf = requestAnimationFrame(() => frame(session))
}

export function initLiquidHover() {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(hover: none)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    document.addEventListener('pointerover', (event) => {
        if (event.pointerType !== 'mouse') return
        const host = event.target.closest?.('[data-liquid]')
        if (host) begin(host, event)
    })

    document.addEventListener('pointermove', (event) => {
        if (!active || event.pointerType !== 'mouse') return
        const rect = active.host.getBoundingClientRect()
        active.tx = event.clientX - rect.left
        active.ty = event.clientY - rect.top
    })

    document.addEventListener('pointerout', (event) => {
        const host = event.target.closest?.('[data-liquid]')
        const session = host && hostSessions.get(host)
        if (!session) return
        const to = event.relatedTarget
        if (to && host.contains(to)) return
        session.hovering = false
    })
}
