import * as THREE from "three";
import { LAYOUTS, PALETTES, type Palette, type Placement, type SceneName } from "./layouts";
import { OUTLINES, type ContinentId } from "./outlines";

/** World units from top to bottom of the scene at z = 0. */
const VIEW_HEIGHT = 10;
const FOV = 28;
const SLAB_DEPTH = 0.16;
const CONTOUR_GAPS = [0.05, 0.1];

const vertexShader = /* glsl */ `
  varying vec2 vShape;
  varying vec3 vNormalView;
  void main() {
    vShape = position.xy;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Folded facets fanning out from a corner, lit softly and finished with film grain. */
const fragmentShader = /* glsl */ `
  uniform vec3 uColors[5];
  uniform vec2 uPivot;
  uniform float uGlow;
  varying vec2 vShape;
  varying vec3 vNormalView;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec3 pick(float i) {
    int k = int(mod(i, 5.0));
    if (k == 0) return uColors[0];
    if (k == 1) return uColors[1];
    if (k == 2) return uColors[2];
    if (k == 3) return uColors[3];
    return uColors[4];
  }

  void main() {
    vec2 d = vShape - uPivot;
    float fan = atan(d.y, d.x) * 3.4 + length(d) * 0.35;
    float facet = floor(fan);
    float across = fract(fan);
    vec3 color = mix(pick(facet), pick(facet + 1.0), smoothstep(0.0, 1.0, across) * 0.75);
    color *= mix(0.72, 1.12, across);

    vec3 n = normalize(vNormalView);
    float light = max(dot(n, normalize(vec3(-0.45, 0.7, 0.75))), 0.0);
    color *= 0.55 + 0.62 * light;
    color += pow(max(dot(n, normalize(vec3(-0.3, 0.55, 1.0))), 0.0), 24.0) * 0.1;
    color += uGlow * 0.08;
    color += (hash(floor(gl_FragCoord.xy)) - 0.5) * 0.13;
    gl_FragColor = vec4(color, 1.0);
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
      uPivot: { value: new THREE.Vector2(-0.28, -0.62) },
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
    routes = layout.routes.map(([from, to], i) => {
      const a = bodies[from].group.position;
      const b = bodies[to].group.position;
      const bow = (i % 2 ? 1 : -1) * VIEW_HEIGHT * 0.2;
      const curve = new THREE.CatmullRomCurve3([
        a.clone().setZ(-1),
        a.clone().lerp(b, 0.3).add(new THREE.Vector3(0, bow, -1.2)),
        a.clone().lerp(b, 0.7).add(new THREE.Vector3(0, bow * 0.8, -1.2)),
        b.clone().setZ(-1),
      ]);
      const color = PALETTES[bodies[to].place.id][2];
      holder.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(curve, 120, 0.009, 5),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45 }),
        ),
      );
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
