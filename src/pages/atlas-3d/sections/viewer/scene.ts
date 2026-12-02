/**
 * 3D-сцена атласу на Three.js: завантаження моделі, обертання (миша й дотик),
 * шари, підсвічування і вибір структури натисканням.
 * Про дані нічого не знає: працює з id структур і назвами мешів.
 */
import {
  ACESFilmicToneMapping,
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Layer3d } from '@/services/content.types';

export interface ScenePart {
  id: string;
  meshes: string[];
  layer: Layer3d;
}

type Mark = 'select' | 'hover' | 'ok' | 'bad' | 'reveal';

const BASE: Record<Layer3d, number> = {
  superficial: 0xc9675a,
  deep: 0x9c4640,
  bones: 0xe8dcc3,
};
const MARK: Record<Mark, [number, number]> = {
  // колір підсвітки і його сила
  select: [0x1f5fd1, 0.55],
  hover: [0x1f5fd1, 0.22],
  ok: [0x0e9258, 0.65],
  bad: [0xe5484d, 0.7],
  reveal: [0xf5a524, 0.6],
};

interface Part extends ScenePart {
  objects: Mesh<never, MeshStandardMaterial>[];
  hidden: boolean;
}

export class AnatomyScene {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(35, 1, 0.01, 20);
  private controls: OrbitControls;
  private raycaster = new Raycaster();
  private parts = new Map<string, Part>();
  private byMesh = new Map<Mesh, Part>();
  private layers: Record<Layer3d, boolean> = {
    superficial: true,
    deep: true,
    bones: true,
  };
  private marks = new Map<string, Mark>();
  private hovered: string | null = null;
  private home = { target: new Vector3(), position: new Vector3() };
  private needsRender = true;
  private visible = true;

  /** Натиснули на структуру (null — на порожнє місце) */
  onPick: (id: string | null) => void = () => {};
  /** Курсор над структурою (лише миша) */
  onHover: (id: string | null, x: number, y: number) => void = () => {};

  constructor(private container: HTMLElement) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    container.append(this.renderer.domElement);

    this.scene.add(new HemisphereLight(0xffffff, 0x8a94a8, 1.6));
    const key = new DirectionalLight(0xffffff, 2.2);
    key.position.set(1, 2, 2);
    const back = new DirectionalLight(0xdfe8ff, 1.1);
    back.position.set(-1.5, 0.5, -2);
    this.camera.add(key, back); // світло рухається разом з камерою — модель завжди освітлена
    this.scene.add(this.camera);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.screenSpacePanning = true;
    this.controls.addEventListener('change', () => (this.needsRender = true));

    this.bindPointer();
    new ResizeObserver(() => this.resize()).observe(container);
    // не малюємо, коли сцену не видно — бережемо батарею
    new IntersectionObserver(
      ([e]) => (this.visible = e.isIntersecting),
    ).observe(container);
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  /** Завантажує .glb; onProgress — частка від 0 до 1 */
  async load(
    url: string,
    parts: ScenePart[],
    onProgress?: (share: number) => void,
  ): Promise<void> {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(url, (e) => {
      if (e.total) onProgress?.(e.loaded / e.total);
    });
    const meshes = new Map<string, Mesh>();
    gltf.scene.traverse((o) => {
      if ((o as Mesh).isMesh) meshes.set(o.name, o as Mesh);
    });

    parts.forEach((p) => {
      const part: Part = { ...p, objects: [], hidden: false };
      p.meshes.forEach((name) => {
        const mesh = meshes.get(name) as Part['objects'][number] | undefined;
        if (!mesh) return;
        mesh.material = new MeshStandardMaterial({
          color: BASE[p.layer],
          roughness: p.layer === 'bones' ? 0.75 : 0.55,
          metalness: 0,
        }) as never;
        part.objects.push(mesh);
        this.byMesh.set(mesh, part);
      });
      if (part.objects.length) this.parts.set(p.id, part);
    });
    // меші, яких немає в базі, не показуємо: про них нічого розповісти
    meshes.forEach((m) => {
      if (!this.byMesh.has(m)) m.visible = false;
    });

    this.scene.add(gltf.scene);
    this.fit();
  }

  setLayer(layer: Layer3d, on: boolean): void {
    this.layers[layer] = on;
    this.applyVisibility();
  }

  layerOn(layer: Layer3d): boolean {
    return this.layers[layer];
  }

  /** Сховати окрему структуру (щоб побачити глибші) */
  hide(id: string): void {
    const p = this.parts.get(id);
    if (p) p.hidden = true;
    this.applyVisibility();
  }

  showAll(): void {
    this.parts.forEach((p) => (p.hidden = false));
    this.applyVisibility();
  }

  hasHidden(): boolean {
    return [...this.parts.values()].some((p) => p.hidden);
  }

  /** Чи видно структуру зараз (шар увімкнено і її не сховали) */
  isShown(id: string): boolean {
    const p = this.parts.get(id);
    return !!p && !p.hidden && this.layers[p.layer];
  }

  /** Показує структуру: вмикає її шар і знімає «сховано» */
  reveal(id: string): void {
    const p = this.parts.get(id);
    if (!p) return;
    p.hidden = false;
    this.layers[p.layer] = true;
    this.applyVisibility();
  }

  mark(id: string, kind: Mark | null): void {
    if (kind) this.marks.set(id, kind);
    else this.marks.delete(id);
    this.paint(id);
  }

  clearMarks(): void {
    const ids = [...this.marks.keys()];
    this.marks.clear();
    ids.forEach((id) => this.paint(id));
  }

  /** Коротко блимає кольором (наприклад, червоним при помилці) */
  flash(id: string, kind: Mark, ms = 700): void {
    const before = this.marks.get(id) ?? null;
    this.mark(id, kind);
    window.setTimeout(() => {
      if (this.marks.get(id) === kind) this.mark(id, before);
    }, ms);
  }

  /** Повертає камеру в початкове положення */
  resetView(): void {
    this.controls.target.copy(this.home.target);
    this.camera.position.copy(this.home.position);
    this.controls.update();
  }

  private applyVisibility(): void {
    this.parts.forEach((p) => {
      const on = this.layers[p.layer] && !p.hidden;
      p.objects.forEach((o) => (o.visible = on));
    });
    this.needsRender = true;
  }

  private paint(id: string): void {
    const p = this.parts.get(id);
    if (!p) return;
    const mark = this.marks.get(id) ?? (this.hovered === id ? 'hover' : null);
    const [color, strength] = mark ? MARK[mark] : [0x000000, 0];
    p.objects.forEach((o) => {
      o.material.emissive = new Color(color);
      o.material.emissiveIntensity = strength;
    });
    this.needsRender = true;
  }

  private fit(): void {
    const box = new Box3();
    this.byMesh.forEach((_, m) => box.expandByObject(m));
    const center = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    const fov = (this.camera.fov * Math.PI) / 180;
    // відстань, з якої модель цілком вміщується за висотою
    const dist = (size.y / 2 / Math.tan(fov / 2)) * 1.12;
    this.home.target.copy(center);
    this.home.position.set(center.x, center.y, center.z + dist);
    this.controls.minDistance = dist * 0.12;
    this.controls.maxDistance = dist * 2.5;
    this.resetView();
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.needsRender = true;
  }

  private frame(): void {
    if (!this.visible || document.hidden) return;
    // update() повертає true, поки камера ще «доїжджає» після руху
    if (this.controls.update() || this.needsRender) {
      this.renderer.render(this.scene, this.camera);
      this.needsRender = false;
    }
  }

  private pick(clientX: number, clientY: number): Part | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    const p = new Vector2(
      ((clientX - r.left) / r.width) * 2 - 1,
      -((clientY - r.top) / r.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(p, this.camera);
    const targets = [...this.byMesh.keys()].filter((m) => m.visible);
    const hit = this.raycaster.intersectObjects(targets, false)[0];
    return hit ? (this.byMesh.get(hit.object as Mesh) ?? null) : null;
  }

  private bindPointer(): void {
    const el = this.renderer.domElement;
    const pointers = new Set<number>();
    let start: { x: number; y: number; t: number; multi: boolean } | null =
      null;

    el.addEventListener('pointerdown', (e) => {
      pointers.add(e.pointerId);
      if (pointers.size === 1)
        start = {
          x: e.clientX,
          y: e.clientY,
          t: performance.now(),
          multi: false,
        };
      else if (start) start.multi = true;
    });
    const end = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (!start || pointers.size) return;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      const quick = performance.now() - start.t < 600;
      // це натискання, а не обертання моделі
      if (e.type === 'pointerup' && !start.multi && moved < 8 && quick) {
        this.onPick(this.pick(e.clientX, e.clientY)?.id ?? null);
      }
      start = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);

    let raf = 0;
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || pointers.size) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const id = this.pick(e.clientX, e.clientY)?.id ?? null;
        el.style.cursor = id ? 'pointer' : 'grab';
        if (id !== this.hovered) {
          const prev = this.hovered;
          this.hovered = id;
          if (prev) this.paint(prev);
          if (id) this.paint(id);
        }
        const r = this.container.getBoundingClientRect();
        this.onHover(id, e.clientX - r.left, e.clientY - r.top);
      });
    });
    el.addEventListener('pointerleave', () => {
      const prev = this.hovered;
      this.hovered = null;
      if (prev) this.paint(prev);
      this.onHover(null, 0, 0);
    });
  }
}

/** Чи можна взагалі малювати 3D у цьому браузері */
export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}
