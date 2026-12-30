import * as THREE from "three";
import { LAYOUTS, PALETTES, type Palette, type Placement, type SceneName } from "./layouts";
import { OUTLINES, type ContinentId } from "./outlines";

/** World units from top to bottom of the scene at z = 0. */
const VIEW_HEIGHT = 10;
const FOV = 28;
const SLAB_DEPTH = 0.16;
const CONTOUR_GAPS = [0.05, 0.1];
/** Width and height of the square the relief map covers, in outline units. */
const RELIEF_SPAN = 1.5;
/** World units from the start of one route dash to the next. */
const DASH = 0.24;
/** How far along each route its stops sit; the ends are hidden behind continents. */
const STOPS = [0.32, 0.68];

const vertexShader = /* glsl */ `
  varying vec2 vShape;
  varying vec3 vNormalView;
  varying float vTop;
  void main() {
    vShape = position.xy;
    vTop = step(0.9, normal.z);
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Layers of cut paper that step up inland from the coast, finished with faint engraved lines. */
const fragmentShader = /* glsl */ `
  uniform vec3 uColors[5];
  uniform sampler2D uRelief;
  uniform vec2 uSeed;
  uniform float uGlow;
  varying vec2 vShape;
  varying vec3 vNormalView;
  varying float vTop;

  const float LAYERS = 6.0;
  const vec2 TO_LIGHT = vec2(-0.54, 0.84);

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  /** Height in layers: 0 at the coast, rising inland with some natural wander. */
  float relief(vec2 p) {
    float inland = max(texture2D(uRelief, p / ${RELIEF_SPAN.toFixed(2)} + 0.5).r, 0.0);
    float wander = noise(p * 4.5 + uSeed) * 0.7 + noise(p * 10.0 + uSeed) * 0.3;
    return min(inland * LAYERS * (0.62 + 0.75 * wander), LAYERS - 0.01);
  }

  vec3 layerColor(float layer) {
    float at = clamp(layer / (LAYERS - 1.0), 0.0, 1.0) * 4.0;
    int k = int(min(floor(at), 3.0));
    vec3 low = k == 0 ? uColors[0] : k == 1 ? uColors[1] : k == 2 ? uColors[2] : uColors[3];
    vec3 high = k == 0 ? uColors[1] : k == 1 ? uColors[2] : k == 2 ? uColors[3] : uColors[4];
    return mix(low, high, at - float(k));
  }

  void main() {
    float height = relief(vShape);
    float layer = floor(height);
    float above = height - layer;
    float soft = max(fwidth(height), 0.0001);

    // Blend over one pixel so the cut edges stay smooth.
    vec3 color = mix(layerColor(max(layer - 1.0, 0.0)), layerColor(layer), clamp(above / soft, 0.0, 1.0));

    // The next layer up shades this one on the side away from the light.
    float shade = 0.0;
    for (int i = 1; i <= 4; i++) {
      shade += smoothstep(0.0, 0.12, relief(vShape + TO_LIGHT * 0.006 * float(i)) - layer - 1.0);
    }
    color *= 1.0 - 0.4 * vTop * shade / 4.0;

    // And its lit side catches a thin highlight along the cut.
    float facing = smoothstep(0.0, 0.05, height - relief(vShape + TO_LIGHT * 0.008));
    float rim = layer > 0.5 ? 1.0 - smoothstep(1.0, 2.5, above / soft) : 0.0;
    color += vTop * rim * facing * 0.14;

    // Engraved lines bend with the relief, and fade out before they get fine enough to shimmer.
    float line = (vShape.y + sin(vShape.x * 9.0 + uSeed.x) * 0.018) * 85.0 + height * 0.7;
    float etched = smoothstep(0.55, 0.95, abs(fract(line) - 0.5) * 2.0);
    color *= 1.0 - 0.09 * vTop * etched * (1.0 - smoothstep(0.18, 0.34, fwidth(line)));

    vec3 n = normalize(vNormalView);
    float light = max(dot(n, normalize(vec3(-0.45, 0.7, 0.75))), 0.0);
    color *= 0.55 + 0.62 * light;
    color += pow(max(dot(n, normalize(vec3(-0.3, 0.55, 1.0))), 0.0), 24.0) * 0.06;
    color += uGlow * 0.08;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const dashVertexShader = /* glsl */ `
  varying float vAlong;
  void main() {
    vAlong = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const dashFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uDashes;
  varying float vAlong;
  void main() {
    float at = vAlong * uDashes;
    float soft = fwidth(at);
    float dash = 1.0 - smoothstep(0.27 - soft, 0.27 + soft, abs(fract(at) - 0.5));
    gl_FragColor = vec4(uColor, dash * 0.7);
  }
`;

/** Colours stay in sRGB because the shader writes straight to the screen. */
function srgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3((n >> 16) & 255, (n >> 8) & 255, n & 255).divideScalar(255);
}

/** Projects, centres and smooths a continent so its height is 1. */
function outlinePoints(id: ContinentId): THREE.Vector2[][] {
  const { midLat, shapes } = OUTLINES[id];
  const squash = Math.cos((midLat * Math.PI) / 180);
  const raw = shapes.map((s) => s.map(([lon, lat]) => new THREE.Vector2(lon * squash, lat)));
  const box = new THREE.Box2().setFromPoints(raw.flat());
  const centre = box.getCenter(new THREE.Vector2());
  const size = box.getSize(new THREE.Vector2());
  const scale = 1 / Math.max(size.y, size.x * 0.75);
  return raw.map((pts) => {
    const curve = new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3((p.x - centre.x) * scale, (p.y - centre.y) * scale, 0)),
      true,
      "centripetal",
    );
    const smooth = curve.getPoints(pts.length * 4).slice(0, -1).map((p) => new THREE.Vector2(p.x, p.y));
    return THREE.ShapeUtils.isClockWise(smooth) ? smooth.reverse() : smooth;
  });
}

/** Pushes a closed outline outwards, like a depth contour on a sea chart. */
function contour(points: THREE.Vector2[], gap: number) {
  const n = points.length;
  let ring = points.map((p, i) => {
    const along = points[(i + 2) % n].clone().sub(points[(i - 2 + n) % n]).normalize();
    return new THREE.Vector2(p.x + along.y * gap, p.y - along.x * gap);
  });
  // Drop points that landed inside a bay, then relax, so the line never knots.
  ring = ring.filter((p) => points.every((q) => p.distanceTo(q) > gap * 0.9));
  for (let pass = 0; pass < 6; pass++) {
    ring = ring.map((p, i) => p.clone().multiplyScalar(2).add(ring[(i + 1) % ring.length]).add(ring[(i - 1 + ring.length) % ring.length]).divideScalar(4));
  }
  return new THREE.CatmullRomCurve3(ring.map((p) => new THREE.Vector3(p.x, p.y, 0)), true, "centripetal");
}

/**
 * How far inland each point is, from 0 at the coast to 1 at the deepest point
 * (negative at sea). The shader cuts this into layers.
 */
function reliefTexture(shapes: THREE.Vector2[][]) {
  const px = 80;
  let field = new Float32Array(px * px);
  for (let row = 0; row < px; row++) {
    for (let col = 0; col < px; col++) {
      const x = ((col + 0.5) / px - 0.5) * RELIEF_SPAN;
      const y = ((row + 0.5) / px - 0.5) * RELIEF_SPAN;
      let nearest = Infinity;
      let inside = false;
      for (const pts of shapes) {
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const a = pts[j];
          const b = pts[i];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
          nearest = Math.min(nearest, (x - a.x - dx * t) ** 2 + (y - a.y - dy * t) ** 2);
          if (a.y > y !== b.y > y && x < a.x + ((y - a.y) / dy) * dx) inside = !inside;
        }
      }
      field[row * px + col] = Math.sqrt(nearest) * (inside ? 1 : -1);
    }
  }
  // Round off the sharp ridges where opposite coasts are equally far away.
  for (let pass = 0; pass < 2; pass++) {
    const from = field;
    field = from.map((v, i) => {
      const col = i % px;
      const row = (i - col) / px;
      if (!col || !row || col === px - 1 || row === px - 1) return v;
      return (v * 4 + from[i - 1] + from[i + 1] + from[i - px] + from[i + px]) / 8;
    });
  }
  const deepest = field.reduce((most, v) => Math.max(most, v), 0.001);
  const data = Uint16Array.from(field, (v) => THREE.DataUtils.toHalfFloat(v / deepest));
  const texture = new THREE.DataTexture(data, px, px, THREE.RedFormat, THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** A blurred silhouette that sits behind the slab as its shadow. */
function shadowTexture(shapes: THREE.Vector2[][]) {
  const px = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Draw off-canvas and keep only the blurred shadow.
    ctx.shadowColor = "rgba(19, 32, 29, 0.55)";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetX = px * 2;
    for (const pts of shapes) {
      ctx.beginPath();
      pts.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"]((p.x / 2 + 0.5) * px - px * 2, (0.5 - p.y / 2) * px));
      ctx.closePath();
      ctx.fill();
    }
  }
  return new THREE.CanvasTexture(canvas);
}

interface Body {
  group: THREE.Group;
  slabs: THREE.Mesh[];
  glow: { value: number };
  place: Placement;
  spin: THREE.Vector2;
  velocity: THREE.Vector2;
  lift: number;
  phase: number;
}

function buildContinent(place: Placement, index: number): Body {
  const palette: Palette = PALETTES[place.id];
  const shapes = outlinePoints(place.id);
  const glow = { value: 0 };
  const group = new THREE.Group();

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uColors: { value: palette.map(srgb) },
      uRelief: { value: reliefTexture(shapes) },
      uSeed: { value: new THREE.Vector2(index * 3.7 + 1.3, index * 5.1 + 2.9) },
      uGlow: glow,
    },
  });
  const slabs = shapes.map((pts) => {
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {
      depth: SLAB_DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.018,
      bevelOffset: -0.018,
      bevelSegments: 4,
      curveSegments: 1,
    });
    geometry.translate(0, 0, -SLAB_DEPTH / 2);
    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);
    return mesh;
  });

  CONTOUR_GAPS.forEach((gap, i) => {
    const line = new THREE.Mesh(
      new THREE.TubeGeometry(contour(shapes[0], gap), shapes[0].length * 2, 0.0035, 5, true),
      new THREE.MeshBasicMaterial({ color: palette[i + 1], transparent: true, opacity: 0.75 - i * 0.35 }),
    );
    line.position.z = -0.04 - i * 0.07;
    group.add(line);
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ map: shadowTexture(shapes), transparent: true, depthWrite: false, opacity: 0.6 }),
  );
  shadow.position.set(0.02, -0.07, -0.22);
  shadow.renderOrder = -1;
  group.add(shadow);

  return { group, slabs, glow, place, spin: new THREE.Vector2(), velocity: new THREE.Vector2(), lift: 0, phase: index * 1.7 };
}

function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m instanceof THREE.MeshBasicMaterial) m.map?.dispose();
      if (m instanceof THREE.ShaderMaterial) m.uniforms.uRelief?.value.dispose();
      m.dispose();
    }
  });
}

/**
 * Draws the continents into `canvas`. The cursor is read from `host` (the
 * section the canvas sits behind) so text and buttons on top keep working.
 * Returns a function that stops everything and frees the GPU memory.
 */
export function startScene(canvas: HTMLCanvasElement, host: HTMLElement, name: SceneName, calm: boolean): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const layout = LAYOUTS[name];
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.z = VIEW_HEIGHT / 2 / Math.tan((FOV * Math.PI) / 360);

  let bodies: Body[] = [];
  let routes: Array<{ curve: THREE.CatmullRomCurve3; dot: THREE.Mesh; offset: number }> = [];
  const world = new THREE.Group();
  scene.add(world);

  let tall: boolean | null = null;
  let aspect = 1;

  function layOut() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    aspect = width / height;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    const nowTall = aspect < 1;
    if (nowTall !== tall) {
      tall = nowTall;
      disposeTree(world);
      world.clear();
      bodies = (tall ? layout.tall : layout.wide).map(buildContinent);
      bodies.forEach((b) => world.add(b.group));
      routes = [];
    }
    for (const b of bodies) {
      b.group.position.set((b.place.x * VIEW_HEIGHT * aspect) / 2, (b.place.y * VIEW_HEIGHT) / 2, b.place.z ?? 0);
      b.group.scale.setScalar(b.place.size * VIEW_HEIGHT * Math.min(1, tall ? aspect : aspect / 1.75));
    }
    layRoutes();
  }

  function layRoutes() {
    for (const { dot } of routes) dot.removeFromParent();
    const old = world.getObjectByName("routes");
    if (old) {
      disposeTree(old);
      old.removeFromParent();
    }
    const holder = new THREE.Group();
    holder.name = "routes";
    routes = layout.routes.map(([from, to, bend], i) => {
      const a = bodies[from].group.position;
      const b = bodies[to].group.position;
      const bow = VIEW_HEIGHT * (bend ?? (i % 2 ? 0.2 : -0.2));
      const curve = new THREE.CatmullRomCurve3([
        a.clone().setZ(-1),
        a.clone().lerp(b, 0.3).add(new THREE.Vector3(0, bow, -1.2)),
        a.clone().lerp(b, 0.7).add(new THREE.Vector3(0, bow * 0.8, -1.2)),
        b.clone().setZ(-1),
      ]);
      const color = PALETTES[bodies[to].place.id][2];
      holder.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(curve, 160, 0.014, 6),
          new THREE.ShaderMaterial({
            vertexShader: dashVertexShader,
            fragmentShader: dashFragmentShader,
            uniforms: { uColor: { value: srgb(color) }, uDashes: { value: Math.round(curve.getLength() / DASH) } },
            transparent: true,
            depthWrite: false,
          }),
        ),
      );
      for (const at of STOPS) {
        const stop = new THREE.Group();
        const centre = new THREE.Mesh(new THREE.CircleGeometry(0.055, 32), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
        centre.position.z = 0.01;
        stop.add(new THREE.Mesh(new THREE.CircleGeometry(0.09, 32), new THREE.MeshBasicMaterial({ color })), centre);
        curve.getPointAt(at, stop.position);
        stop.position.z += 0.03; // clear of the line, which has some thickness
        holder.add(stop);
      }
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color }));
      holder.add(dot);
      return { curve, dot, offset: i / layout.routes.length };
    });
    world.add(holder);
  }

  /* ------------------------------------------------------------- Pointer */
  const pointer = new THREE.Vector2();
  const eased = new THREE.Vector2();
  const ndc = new THREE.Vector2(9, 9);
  const ray = new THREE.Raycaster();
  let hovered: Body | null = null;
  let dragging: Body | null = null;
  let last = { x: 0, y: 0 };

  function aim(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  }

  function pickBody() {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(bodies.flatMap((b) => b.slabs), false)[0];
    return hit ? (bodies.find((b) => b.slabs.includes(hit.object as THREE.Mesh)) ?? null) : null;
  }

  const covered = (e: PointerEvent) => (e.target as Element).closest("[data-scene-cover]") !== null;

  function onMove(e: PointerEvent) {
    aim(e);
    if (e.pointerType === "mouse") pointer.copy(ndc);
    if (!dragging && covered(e)) ndc.set(9, 9); // nothing to hover under a card
    if (dragging) {
      dragging.velocity.set((e.clientY - last.y) * 0.008, (e.clientX - last.x) * 0.008);
      dragging.spin.add(dragging.velocity);
      last = { x: e.clientX, y: e.clientY };
    }
  }

  function onDown(e: PointerEvent) {
    if (e.button !== 0 || covered(e) || (e.target as Element).closest("a, button, input, textarea, select, label, p, h1, h2")) return;
    aim(e);
    dragging = pickBody();
    if (!dragging) return;
    last = { x: e.clientX, y: e.clientY };
    // Stops the drag from selecting page text; touch scrolling is unaffected.
    if (e.pointerType === "mouse") e.preventDefault();
  }

  function onUp() {
    dragging = null;
  }

  function onLeave() {
    pointer.set(0, 0);
    ndc.set(9, 9);
  }

  /* ---------------------------------------------------------------- Loop */
  let frame = 0;
  let onScreen = true;
  let before = performance.now();
  let clock = 0;

  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    const dt = Math.min((now - before) / 1000, 0.05);
    before = now;
    if (!calm) clock += dt;

    if (!dragging) hovered = pickBody();
    const active = dragging ?? hovered;
    host.style.cursor = dragging ? "grabbing" : hovered ? "grab" : "";

    const ease = 1 - Math.exp(-dt * 5);
    if (!calm) eased.lerp(pointer, ease);
    const scrolled = calm ? 0 : THREE.MathUtils.clamp(-canvas.getBoundingClientRect().top / host.clientHeight, 0, 1);

    for (const b of bodies) {
      const [rx, ry, rz] = b.place.tilt;
      const near = 1 + (b.place.z ?? 0) * 0.5;
      if (b !== dragging) {
        b.spin.addScaledVector(b.velocity, dt * 60);
        b.velocity.multiplyScalar(Math.exp(-dt * 2.5));
        b.spin.multiplyScalar(Math.exp(-dt * 0.5)); // drift back to rest
      }
      b.lift += ((b === active ? 1 : 0) - b.lift) * ease;
      b.glow.value = b.lift;
      b.group.rotation.set(
        rx + b.spin.x - eased.y * 0.22 + Math.sin(clock * 0.5 + b.phase) * 0.05 + scrolled * 0.7,
        ry + b.spin.y + eased.x * 0.32 + Math.cos(clock * 0.4 + b.phase) * 0.08,
        rz + Math.sin(clock * 0.3 + b.phase) * 0.02,
      );
      b.group.position.set(
        (b.place.x * VIEW_HEIGHT * aspect) / 2 + eased.x * 0.16 * near,
        (b.place.y * VIEW_HEIGHT) / 2 + eased.y * 0.12 * near + Math.sin(clock * 0.6 + b.phase) * 0.08 + scrolled * near * 1.4,
        (b.place.z ?? 0) + b.lift * 0.5,
      );
    }
    for (const r of routes) r.curve.getPointAt((clock * 0.05 + r.offset + 0.35) % 1, r.dot.position);
    renderer.render(scene, camera);
  }

  function setRunning(run: boolean) {
    cancelAnimationFrame(frame);
    if (!run) return;
    before = performance.now();
    frame = requestAnimationFrame(draw);
  }

  layOut();
  const resize = new ResizeObserver(layOut);
  resize.observe(host);
  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    setRunning(onScreen);
  });
  seen.observe(host);

  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerdown", onDown);
  host.addEventListener("pointerleave", onLeave);
  window.addEventListener("pointermove", onDragOutside);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  function onDragOutside(e: PointerEvent) {
    if (dragging && !host.contains(e.target as Node)) onMove(e);
  }

  return () => {
    setRunning(false);
    resize.disconnect();
    seen.disconnect();
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerdown", onDown);
    host.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("pointermove", onDragOutside);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    host.style.cursor = "";
    disposeTree(world);
    renderer.dispose();
  };
}
