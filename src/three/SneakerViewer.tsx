import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RotateCcw, ZoomIn, ZoomOut, Move3d, Image as ImageIcon } from 'lucide-react';
import { MEDIA_CONFIG } from '../config/mediaConfig';

export interface ScrollAnimationState {
  rotationY: number;
  offsetY: number;
  scale: number;
}

interface SneakerViewerProps {
  modelUrl?: string | null;
  fallbackImage?: string;
  altText?: string;
  theme?: 'dark' | 'light';
  enableWheelZoom?: boolean;
  scrollStateRef?: React.MutableRefObject<ScrollAnimationState>;
  className?: string;
  compactControls?: boolean;
}

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  // Inspect the renderer's existing context. Creating and immediately losing a
  // separate probe context can exhaust the browser's WebGL context limit and
  // prevent the actual sneaker viewer from starting.
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.18)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function SneakerViewer({
  modelUrl = MEDIA_CONFIG.heroModelUrl,
  fallbackImage = MEDIA_CONFIG.heroFallbackImage,
  altText = '3D Sneaker Preview',
  theme = 'dark',
  enableWheelZoom = false,
  scrollStateRef,
  className = '',
  compactControls = false,
}: SneakerViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const targetDistanceRef = useRef<number>(3.35);
  const resetAnimRef = useRef<boolean>(false);

  const [mode, setMode] = useState<'loading' | '3d' | 'fallback'>(modelUrl ? 'loading' : 'fallback');
  const [lightweight2D, setLightweight2D] = useState(false);
  const [userInteracting, setUserInteracting] = useState(false);

  const isDark = theme === 'dark';

  useEffect(() => {
    if (!modelUrl || lightweight2D) {
      setMode('fallback');
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    let resumeTimer: number | null = null;
    let isInteracting = false;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    let isSoftwareGl = false;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setMode('fallback');
      return;
    }
    isSoftwareGl = detectSoftwareWebGL(renderer.getContext());

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.18 : 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = enableWheelZoom ? 'none' : 'pan-y';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setMode('fallback');
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();

    // Studio reflection map. If the browser cannot compile the environment
    // shader, keep the model viewer alive with the regular studio lights.
    let envTex: THREE.Texture | null = null;
    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();
    } catch (error) {
      console.warn('[STRIDE 3D] Environment reflections unavailable; using studio lights.', error);
    }

    const defaultCamPos = new THREE.Vector3(2.35, 0.92, 2.35);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.copy(defaultCamPos);
    cameraRef.current = camera;
    targetDistanceRef.current = defaultCamPos.length();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = enableWheelZoom;
    controls.minDistance = 1.9;
    controls.maxDistance = 5.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.rotateSpeed = 0.85;
    controls.target.set(0, 0.05, 0);
    controlsRef.current = controls;

    // 3-point + Studio Softbox Lighting
    const hemiLight = new THREE.HemisphereLight(0xf5f5f5, isDark ? 0x1a1a1a : 0xd8d8d8, isDark ? 0.95 : 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbf5, isDark ? 2.1 : 1.85);
    keyLight.position.set(3.5, 5.2, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 15;
    const d = 2.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.8 : 0.9);
    rimLight.position.set(-3.8, 2.8, -3.5);
    scene.add(rimLight);

    const underFill = new THREE.DirectionalLight(0xe5e5e5, 0.55);
    underFill.position.set(0, -3.2, 2.2);
    scene.add(underFill);

    if (!isSoftwareGl && !isMobile) {
      RectAreaLightUniformsLib.init();
      const softboxTop = new THREE.RectAreaLight(0xffffff, 2.4, 4, 2);
      softboxTop.position.set(0, 3.6, 1.2);
      softboxTop.lookAt(0, 0, 0);
      scene.add(softboxTop);
    }

    // Contact shadow plane directly below shoe
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: isDark ? 0.65 : 0.42,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.62;
    scene.add(shadowPlane);

    // Pivot group for floating + scroll choreography
    const pivotGroup = new THREE.Group();
    scene.add(pivotGroup);

    let loadedModel: THREE.Object3D | null = null;
    const gltfLoader = new GLTFLoader();

    setMode('loading');

    gltfLoader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;

        // Normalize bounding box to center and ~2.2 units length
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const normScale = 2.05 / maxDim;

        model.position.sub(center);
        model.scale.setScalar(normScale);
        model.rotation.y = Math.PI * 0.25;

        // Center the camera target on the normalized shoe and frame the full
        // model even when the viewer is embedded in a narrow product column.
        const scaledSize = size.multiplyScalar(normScale);
        const fitRadius = Math.max(scaledSize.x, scaledSize.y, scaledSize.z);
        const fitDistance = Math.max(2.8, fitRadius * 1.75);
        camera.position.set(fitDistance * 0.72, fitDistance * 0.34, fitDistance * 0.72);
        defaultCamPos.copy(camera.position);
        camera.lookAt(0, 0, 0);
        controls.target.set(0, 0, 0);
        controls.update();
        targetDistanceRef.current = camera.position.distanceTo(controls.target);

        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = !isSoftwareGl;
            mesh.receiveShadow = !isSoftwareGl;
          }
        });

        pivotGroup.add(model);
        loadedModel = model;

        if (!isSoftwareGl) {
          try {
            renderer.compile(scene, camera);
          } catch (error) {
            console.warn('[STRIDE 3D] Shader precompile skipped; normal rendering will continue.', error);
          }
        }
        setMode('3d');
      },
      undefined,
      (error) => {
        console.error(`[STRIDE 3D] Could not load model: ${modelUrl}`, error);
        if (!disposed) setMode('fallback');
      }
    );

    const onControlStart = () => {
      isInteracting = true;
      resetAnimRef.current = false;
      setUserInteracting(true);
      if (resumeTimer !== null) {
        window.clearTimeout(resumeTimer);
        resumeTimer = null;
      }
    };

    const onControlEnd = () => {
      isInteracting = false;
      setUserInteracting(false);
      targetDistanceRef.current = camera.position.distanceTo(controls.target);
      if (resumeTimer !== null) window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        isInteracting = false;
      }, 2400);
    };

    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Reusable vector helpers (zero GC inside animation loop)
    const _dir = new THREE.Vector3();
    const clock = new THREE.Clock();
    let idleSpin = 0;

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (loadedModel) {
        // Gentle floating motion
        const floatY = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.45) * 0.055;
        const scroll = scrollStateRef?.current;
        const scrollY = scroll ? scroll.offsetY : 0;
        const scrollRot = scroll ? scroll.rotationY : 0;
        const scrollScale = scroll ? scroll.scale : 1;

        pivotGroup.position.y = THREE.MathUtils.damp(pivotGroup.position.y, floatY + scrollY, 8, delta);
        pivotGroup.scale.setScalar(THREE.MathUtils.damp(pivotGroup.scale.x, scrollScale, 8, delta));

        // Automatic slow rotation when idle
        if (!isInteracting && !prefersReducedMotion && !isSoftwareGl) {
          idleSpin += delta * 0.32;
        }
        pivotGroup.rotation.y = THREE.MathUtils.damp(pivotGroup.rotation.y, idleSpin + scrollRot, 7, delta);
        shadowPlane.scale.setScalar(1 + (floatY * -0.8));
      }

      // Smooth camera reset or zoom button interpolation
      if (resetAnimRef.current) {
        camera.position.lerp(defaultCamPos, 1 - Math.exp(-6 * delta));
        controls.target.lerp(new THREE.Vector3(0, 0.05, 0), 1 - Math.exp(-6 * delta));
        if (camera.position.distanceTo(defaultCamPos) < 0.02) {
          camera.position.copy(defaultCamPos);
          resetAnimRef.current = false;
          targetDistanceRef.current = defaultCamPos.length();
        }
      } else if (!isInteracting) {
        const currentDist = camera.position.distanceTo(controls.target);
        if (Math.abs(currentDist - targetDistanceRef.current) > 0.005) {
          const nextDist = THREE.MathUtils.damp(currentDist, targetDistanceRef.current, 10, delta);
          _dir.copy(camera.position).sub(controls.target).normalize();
          camera.position.copy(controls.target).addScaledVector(_dir, nextDist);
        }
      }

      controls.update();
      renderer.render(scene, camera);

      frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (resumeTimer !== null) clearTimeout(resumeTimer);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      envTex?.dispose();
      shadowTex.dispose();
      renderer.dispose();
    };
  }, [modelUrl, lightweight2D, isDark, enableWheelZoom, scrollStateRef]);

  const handleZoom = (direction: 'in' | 'out') => {
    resetAnimRef.current = false;
    const step = direction === 'in' ? -0.45 : 0.45;
    targetDistanceRef.current = THREE.MathUtils.clamp(targetDistanceRef.current + step, 1.9, 5.4);
  };

  const handleResetCamera = () => {
    resetAnimRef.current = true;
    targetDistanceRef.current = 3.45;
  };

  return (
    <div className={`relative w-full h-full select-none ${className}`}>
      {/* Keep the studio shoe visible while the GLB is downloading/initializing. */}
      {mode === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <img
            src={fallbackImage}
            alt={altText}
            className={`w-full h-full max-h-[560px] object-contain p-6 ${
              isDark ? 'drop-shadow-[0_32px_48px_rgba(255,255,255,0.12)]' : 'drop-shadow-[0_24px_36px_rgba(0,0,0,0.18)]'
            }`}
          />
        </div>
      )}
      {/* Dedicated WebGL Mount */}
      {mode !== 'fallback' && (
        <div
          ref={mountRef}
          className={`w-full h-full cursor-grab active:cursor-grabbing transition-opacity duration-300 ${
            mode === '3d' ? 'opacity-100' : 'opacity-0'
          }`}
          aria-label={altText}
        />
      )}

      {/* Loading Indicator */}
      {mode === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className={`text-xs tracking-[0.22em] uppercase ${isDark ? 'text-white/70' : 'text-black/60'}`}>
            Loading 3D Model
          </div>
        </div>
      )}

      {/* Honest 2D Studio Fallback when GLB is missing / lightweight mode is selected */}
      {mode === 'fallback' && (
        <div className="w-full h-full flex flex-col items-center justify-center p-6">
          <div className="relative max-w-[520px] w-full flex items-center justify-center animate-hero-float">
            <img
              src={fallbackImage}
              alt={altText}
              referrerPolicy="no-referrer"
              className={`w-full max-h-[420px] object-contain ${
                isDark ? 'drop-shadow-[0_32px_48px_rgba(255,255,255,0.12)]' : 'drop-shadow-[0_24px_36px_rgba(0,0,0,0.18)]'
              }`}
            />
          </div>
          <p className={`mt-4 text-[11px] tracking-[0.2em] uppercase ${isDark ? 'text-[#808080]' : 'text-[#808080]'}`}>
            2D Studio Presentation
          </p>
        </div>
      )}

      {/* Clean Interactive Bottom Control Bar */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 flex items-center gap-2 z-20 ${
          compactControls ? 'bottom-3' : 'bottom-6'
        }`}
      >
        {mode === '3d' && (
          <div
            className={`flex items-center gap-1 px-3 py-1.5 border ${
              isDark
                ? 'bg-black/85 border-[#222222] text-white'
                : 'bg-white/95 border-black/15 text-black shadow-sm'
            }`}
          >
            <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] uppercase whitespace-nowrap pr-2 border-r border-current/20">
              <Move3d className="w-3.5 h-3.5" />
              {userInteracting ? 'Inspecting 360°' : 'DRAG TO EXPLORE 360°'}
            </span>
            <button
              type="button"
              onClick={() => handleZoom('in')}
              title="Zoom In"
              aria-label="Zoom In"
              className="p-1.5 hover:opacity-65 transition-opacity cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom('out')}
              title="Zoom Out"
              aria-label="Zoom Out"
              className="p-1.5 hover:opacity-65 transition-opacity cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetCamera}
              title="Reset Camera"
              aria-label="Reset Camera"
              className="flex items-center gap-1 pl-2 pr-1 py-1 text-[11px] tracking-[0.14em] uppercase hover:opacity-65 transition-opacity cursor-pointer border-l border-current/20 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
        )}

        {modelUrl && (
          <button
            type="button"
            onClick={() => setLightweight2D((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 text-[11px] tracking-[0.14em] uppercase border transition-colors cursor-pointer whitespace-nowrap ${
              isDark
                ? 'bg-black/85 border-[#222222] text-white hover:border-white'
                : 'bg-white/95 border-black/15 text-black hover:border-black'
            }`}
            title={lightweight2D ? 'Switch to Interactive 3D' : 'Switch to 2D Studio View'}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            {lightweight2D ? '3D View' : '2D View'}
          </button>
        )}
      </div>
    </div>
  );
}
