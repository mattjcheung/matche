import * as THREE from "three";
import { OUTLINES, type LonLat } from "./outlines";

/** Scene-only colours, after the logo: a teal world with clay routes. */
const OCEAN = "#d3e8e3";
const GRID = "rgba(11, 95, 91, 0.13)";
const LAND = ["#0b5f5b", "#17706b", "#0f7f86", "#2a9d92", "#4fae9f"];
const CLAY = "#d9541e";

/** Islands the big outlines leave out; without them the globe looks bare. */
const ISLANDS: ReadonlyArray<ReadonlyArray<LonLat>> = [
  [[-45, 60], [-52, 65], [-55, 70], [-68, 76], [-58, 82], [-32, 83.5], [-18, 79], [-22, 71], [-38, 65.5]], // Greenland
  [[-22, 64], [-23, 66], [-15, 66.3], [-14, 64.7], [-19, 63.4]], // Iceland
  [[-5.5, 50], [1.5, 51.3], [0, 53.5], [-2, 57.5], [-5, 58.5], [-5.5, 55.5], [-3, 54], [-5, 52]], // Great Britain
  [[-10, 52], [-6.3, 52.2], [-6, 55], [-9.5, 54]], // Ireland
  [[130, 31.2], [132, 33.3], [136, 33.6], [140.3, 35.2], [141.8, 39.5], [145, 43.3], [141.8, 45.4], [139.8, 41], [137, 37], [132, 35.4], [129.6, 33.3]], // Japan
  [[173, -35], [178, -38], [175, -41.5], [173.5, -39]], // New Zealand, north
  [[172.5, -40.7], [174, -42], [170.5, -46], [167, -46], [168.5, -44]], // New Zealand, south
  [[95.5, 5.5], [104, -2], [105.5, -6], [101, -3]], // Sumatra
  [[105.5, -6.3], [115, -7.8], [114, -8.8], [106, -7.6]], // Java and Bali
  [[109, 1.5], [116.5, 7], [118.5, 1], [116, -4], [110.5, -3]], // Borneo
  [[131, -1], [141, -2.7], [150, -10.5], [142, -9], [137, -7.5]], // New Guinea
  [[-180, -76], [-150, -76], [-100, -73], [-62, -65], [-58, -74], [-20, -72], [40, -68], [110, -66], [160, -70], [180, -76], [180, -90], [-180, -90]], // Antarctica
];

/** One stop gets a pin; several get dots joined up in order. */
const TRIPS: ReadonlyArray<ReadonlyArray<LonLat>> = [
  [[135.8, 35]], // Kyoto
  [[-9.1, 38.7], [12.5, 41.9], [31.2, 30]], // Lisbon, Rome, Cairo
  [[-72, -13.5]], // Cusco
  [[100.5, 13.7], [115.2, -8.5], [151.2, -33.9]], // Bangkok, Bali, Sydney
];

/** Seconds. */
const SPIN = 3;
const DROP = 0.7;
const LEG = 0.9;
const HOLD = 2.2;
const CLEAR = 0.35;

const RAD = Math.PI / 180;
const TURN = Math.PI * 2;
const TUBE_STEPS = 48;
const TUBE_SIDES = 6;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOutBack = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

/** Matches how SphereGeometry wraps an equirectangular texture. */
function onSphere([lon, lat]: LonLat) {
  const flat = Math.cos(lat * RAD);
  return new THREE.Vector3(flat * Math.cos(lon * RAD), Math.sin(lat * RAD), -flat * Math.sin(lon * RAD));
}

function worldTexture() {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = OCEAN;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let lon = 0; lon < 360; lon += 20) {
      ctx.moveTo((lon / 360) * w, 0);
      ctx.lineTo((lon / 360) * w, h);
    }
    for (let lat = 20; lat < 180; lat += 20) {
      ctx.moveTo(0, (lat / 180) * h);
      ctx.lineTo(w, (lat / 180) * h);
    }
    ctx.stroke();

    const shapes = [...Object.values(OUTLINES).flatMap((o) => o.shapes), ...ISLANDS];
    shapes.forEach((shape) => {
      const curve = new THREE.CatmullRomCurve3(
        shape.map(([lon, lat]) => new THREE.Vector3(((lon + 180) / 360) * w, ((90 - lat) / 180) * h, 0)),
        true,
        "centripetal",
      );
      const points = curve.getPoints(shape.length * 5);
      const box = new THREE.Box3().setFromPoints(points);
      const size = box.getSize(new THREE.Vector3());
      const step = Math.min(17, Math.min(size.x, size.y) * 0.07);
      // Drawn three times so anything crossing the date line wraps around.
      for (const shift of [-w, 0, w]) {
        ctx.save();
        ctx.translate(shift, 0);
        ctx.beginPath();
        points.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](p.x, p.y));
        ctx.closePath();
        ctx.clip();
        // Layers stepping up from the coast, like the continents in the hero.
        // Each stroke covers the coast side of the one before it.
        ctx.fillStyle = LAND[LAND.length - 1];
        ctx.fill();
        ctx.lineJoin = "round";
        for (let i = LAND.length - 2; i >= 0; i--) {
          ctx.strokeStyle = LAND[i];
          ctx.lineWidth = (i + 1) * step * 2;
          ctx.stroke();
        }
        ctx.restore();
      }
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

interface Trip {
  marks: THREE.Group;
  /** Globe rotation that brings the trip to the front. */
  yaw: number;
  pitch: number;
  /** Seconds from the globe stopping until everything is drawn. */
  length: number;
  /** Draws the marks `t` seconds after the globe stops. */
  show: (t: number) => void;
}

function mesh(geometry: THREE.BufferGeometry, color: string) {
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
}

/** A flat shape lying on the globe's surface. */
function layFlat(object: THREE.Object3D, at: THREE.Vector3, height: number) {
  object.position.copy(at).multiplyScalar(height);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), at);
}

function buildTrip(stops: ReadonlyArray<LonLat>): Trip {
  const marks = new THREE.Group();
  const points = stops.map(onSphere);
  const middle = points.reduce((sum, p) => sum.add(p), new THREE.Vector3()).normalize();
  const yaw = -Math.PI / 2 - Math.atan2(-middle.z, middle.x);
  const pitch = Math.asin(middle.y) * 0.75;

  if (points.length === 1) {
    const [at] = points;
    const toLocal = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0)).invert();
    // Stands up on screen; pointing straight out it would just look like a dot.
    const up = new THREE.Vector3(0.12, 0.9, 0.42).normalize().applyQuaternion(toLocal);
    const towardsViewer = new THREE.Vector3(0, 0, 1).applyQuaternion(toLocal);

    const pin = new THREE.Group();
    const spike = mesh(new THREE.ConeGeometry(0.085, 0.27, 32, 1, true), CLAY);
    spike.rotation.x = Math.PI;
    spike.position.y = 0.135;
    const head = mesh(new THREE.SphereGeometry(0.105, 32, 24), CLAY);
    head.position.y = 0.32;
    pin.add(spike, head);
    pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    const eye = mesh(new THREE.SphereGeometry(0.042, 24, 16), "#ffffff");
    eye.position.copy(towardsViewer.applyQuaternion(pin.quaternion.clone().invert()).multiplyScalar(0.09)).add(head.position);
    pin.add(eye);

    const ripple = mesh(new THREE.RingGeometry(0.85, 1, 48), CLAY);
    ripple.material.transparent = true;
    layFlat(ripple, at, 1.008);
    marks.add(pin, ripple);

    return {
      marks,
      yaw,
      pitch,
      length: DROP,
      show(t) {
        const fall = clamp01(t / (DROP * 0.55));
        const wobble = t > DROP * 0.55 ? Math.exp(-(t - DROP * 0.55) * 7) * Math.sin((t - DROP * 0.55) * 24) * 0.12 : 0;
        pin.visible = t > 0;
        pin.position.copy(at).addScaledVector(up, (1 - fall * fall) * 1.1);
        pin.scale.set(1 + wobble, 1 - wobble, 1 + wobble);
        const spread = clamp01((t - DROP * 0.55) / 1.1);
        ripple.visible = spread > 0 && spread < 1;
        ripple.scale.setScalar(0.04 + spread * 0.26);
        ripple.material.opacity = 1 - spread;
      },
    };
  }

  const dots = points.map((at) => {
    const dot = new THREE.Group();
    dot.add(mesh(new THREE.CircleGeometry(0.075, 32), "#ffffff"));
    const centre = mesh(new THREE.CircleGeometry(0.05, 32), CLAY);
    centre.position.z = 0.006;
    dot.add(centre);
    layFlat(dot, at, 1.012);
    marks.add(dot);
    return dot;
  });
  const legs = points.slice(1).map((to, i) => {
    const from = points[i];
    const angle = from.angleTo(to);
    const path = Array.from({ length: 25 }, (_, k) => {
      const t = k / 24;
      return from
        .clone()
        .multiplyScalar(Math.sin((1 - t) * angle))
        .addScaledVector(to, Math.sin(t * angle))
        .divideScalar(Math.sin(angle))
        .multiplyScalar(1.015 + Math.sin(t * Math.PI) * angle * 0.22);
    });
    const leg = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), TUBE_STEPS, 0.013, TUBE_SIDES), CLAY);
    marks.add(leg);
    return leg;
  });

  return {
    marks,
    yaw,
    pitch,
    length: legs.length * LEG + 0.4,
    show(t) {
      dots.forEach((dot, i) => {
        const pop = clamp01((t - i * LEG) / 0.4);
        dot.visible = pop > 0;
        dot.scale.setScalar(Math.max(0.001, easeOutBack(pop)));
      });
      legs.forEach((leg, i) => {
        const drawn = Math.round(easeInOut(clamp01((t - i * LEG - 0.2) / (LEG - 0.2))) * TUBE_STEPS);
        leg.visible = drawn > 0;
        leg.geometry.setDrawRange(0, drawn * TUBE_SIDES * 6);
      });
    },
  };
}

/**
 * Spins a globe in `canvas`, stopping at each trip in turn to mark it. With
 * `calm` it shows one finished trip and never moves. Returns a function that
 * stops everything and frees the GPU memory.
 */
export function startGlobe(canvas: HTMLCanvasElement, calm: boolean): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  camera.position.z = 6.2;
  const sun = new THREE.DirectionalLight("#ffffff", 1.9);
  sun.position.set(-2.5, 3, 4);
  scene.add(new THREE.AmbientLight("#ffffff", 1.75), sun);

  const texture = worldTexture();
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const globe = new THREE.Group();
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshLambertMaterial({ map: texture })));
  scene.add(globe);

  const trips = TRIPS.map(buildTrip);
  trips.forEach((trip) => {
    trip.marks.visible = false;
    globe.add(trip.marks);
  });

  let index = calm ? 1 : 0;
  let clock = 0;
  let from = { yaw: trips[index].yaw - TURN * 0.8, pitch: 0.2 };
  let travel = TURN * 0.8;

  function pose() {
    const trip = trips[index];
    const previous = trips[(index - 1 + trips.length) % trips.length];
    const turned = calm ? 1 : easeInOut(clamp01(clock / SPIN));
    globe.rotation.set(from.pitch + (trip.pitch - from.pitch) * turned, from.yaw + travel * turned, 0);

    // The last trip's marks sink back in as the globe sets off again.
    const left = 1 - clamp01(clock / CLEAR);
    if (previous.marks.visible) {
      previous.marks.visible = left > 0;
      previous.marks.scale.setScalar(0.7 + left * 0.3);
    }
    const since = calm ? 60 : clock - SPIN;
    trip.marks.visible = since > 0;
    trip.marks.scale.setScalar(1);
    if (since > 0) trip.show(since);
  }

  function advance() {
    const { yaw, pitch } = trips[index];
    index = (index + 1) % trips.length;
    clock = 0;
    from = { yaw, pitch };
    // Always turn the way the Earth does, and far enough to feel like a spin.
    travel = THREE.MathUtils.euclideanModulo(trips[index].yaw - yaw, TURN);
    if (travel < TURN * 0.6) travel += TURN;
  }

  let frame = 0;
  let before = 0;
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    clock += Math.min((now - before) / 1000, 0.05);
    before = now;
    if (clock > SPIN + trips[index].length + HOLD) advance();
    pose();
    renderer.render(scene, camera);
  }

  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    pose();
    renderer.render(scene, camera);
  });
  resize.observe(canvas);

  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (!entry.isIntersecting || calm) return;
    before = performance.now();
    frame = requestAnimationFrame(draw);
  });
  seen.observe(canvas);

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    seen.disconnect();
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    texture.dispose();
    renderer.dispose();
  };
}
