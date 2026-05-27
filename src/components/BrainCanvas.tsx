/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { LobeId } from '../types';
import { LOBES_DATA } from '../data';
import { Play, Sparkles } from 'lucide-react';

interface BrainCanvasProps {
  activeLobeId: LobeId | null;
  exploded: boolean;
  activePathwayIds: string[];
  onSelectLobe: (lobeId: LobeId) => void;
  arMode: boolean;
  cameraAccess: boolean;
  scale: number;
  viewDistance: number; // 0.2m (very close) to 5.0m (far)
  onArPlaced?: () => void;
  isArPlaced?: boolean;
  cameraAnglePreset?: { x: number; y: number } | null;
}

// Coordinate setups for procedural brain lobes
const LOBE_CENTERS: Record<LobeId, THREE.Vector3> = {
  frontal: new THREE.Vector3(0, 0.15, 0.35),
  parietal: new THREE.Vector3(0, 0.35, -0.1),
  temporal: new THREE.Vector3(0, -0.1, 0.1),
  occipital: new THREE.Vector3(0, 0.05, -0.45),
};

const EXPLODE_DIRECTIONS: Record<LobeId, THREE.Vector3> = {
  frontal: new THREE.Vector3(0, 0.2, 0.6),
  parietal: new THREE.Vector3(0, 0.6, -0.1),
  temporal: new THREE.Vector3(0.5, -0.1, 0.1), // Will be mirrored for L/R
  occipital: new THREE.Vector3(0, 0.1, -0.6),
};

// Procedural definition of brain gyri (ridges)
interface GyrusDef {
  lobe: LobeId;
  pos: THREE.Vector3;
  size: number;
}

const GYRI_LIST: GyrusDef[] = [];

// Seed the gyri cluster coordinates
// Generate mirrored hemispheres
for (const side of [-1, 1]) {
  // Frontal Lobe gyri
  GYRI_LIST.push(
    { lobe: 'frontal', pos: new THREE.Vector3(side * 0.18, 0.12, 0.22), size: 0.18 },
    { lobe: 'frontal', pos: new THREE.Vector3(side * 0.32, 0.18, 0.28), size: 0.17 },
    { lobe: 'frontal', pos: new THREE.Vector3(side * 0.15, 0.32, 0.32), size: 0.19 },
    { lobe: 'frontal', pos: new THREE.Vector3(side * 0.35, 0.26, 0.42), size: 0.16 },
    { lobe: 'frontal', pos: new THREE.Vector3(side * 0.12, 0.44, 0.18), size: 0.19 },
    { lobe: 'frontal', pos: new THREE.Vector3(side * 0.28, 0.38, 0.35), size: 0.17 },
    { lobe: 'frontal', pos: new THREE.Vector3(side * 0.20, 0.05, 0.45), size: 0.16 },
    { lobe: 'frontal', pos: new THREE.Vector3(side * 0.24, 0.20, 0.52), size: 0.15 }
  );

  // Parietal Lobe
  GYRI_LIST.push(
    { lobe: 'parietal', pos: new THREE.Vector3(side * 0.16, 0.38, -0.05), size: 0.18 },
    { lobe: 'parietal', pos: new THREE.Vector3(side * 0.34, 0.42, -0.12), size: 0.17 },
    { lobe: 'parietal', pos: new THREE.Vector3(side * 0.15, 0.48, -0.22), size: 0.18 },
    { lobe: 'parietal', pos: new THREE.Vector3(side * 0.30, 0.34, -0.26), size: 0.17 },
    { lobe: 'parietal', pos: new THREE.Vector3(side * 0.24, 0.50, -0.08), size: 0.19 },
    { lobe: 'parietal', pos: new THREE.Vector3(side * 0.12, 0.32, -0.18), size: 0.16 }
  );

  // Temporal Lobe
  GYRI_LIST.push(
    { lobe: 'temporal', pos: new THREE.Vector3(side * 0.44, -0.04, 0.12), size: 0.17 },
    { lobe: 'temporal', pos: new THREE.Vector3(side * 0.48, -0.12, 0.28), size: 0.16 },
    { lobe: 'temporal', pos: new THREE.Vector3(side * 0.41, 0.04, -0.05), size: 0.18 },
    { lobe: 'temporal', pos: new THREE.Vector3(side * 0.52, -0.08, -0.15), size: 0.16 },
    { lobe: 'temporal', pos: new THREE.Vector3(side * 0.38, -0.18, 0.05), size: 0.15 }
  );

  // Occipital Lobe
  GYRI_LIST.push(
    { lobe: 'occipital', pos: new THREE.Vector3(side * 0.18, 0.22, -0.38), size: 0.17 },
    { lobe: 'occipital', pos: new THREE.Vector3(side * 0.32, 0.14, -0.44), size: 0.16 },
    { lobe: 'occipital', pos: new THREE.Vector3(side * 0.15, 0.02, -0.48), size: 0.16 },
    { lobe: 'occipital', pos: new THREE.Vector3(side * 0.26, -0.05, -0.52), size: 0.15 },
    { lobe: 'occipital', pos: new THREE.Vector3(side * 0.24, 0.24, -0.50), size: 0.14 }
  );
}

// Cerebellum gyri
for (const side of [-1, 1]) {
  GYRI_LIST.push(
    { lobe: 'occipital', pos: new THREE.Vector3(side * 0.22, -0.24, -0.38), size: 0.15 }, // Bound to occipital group, styled as cerebellum
    { lobe: 'occipital', pos: new THREE.Vector3(side * 0.32, -0.28, -0.46), size: 0.14 },
    { lobe: 'occipital', pos: new THREE.Vector3(side * 0.15, -0.32, -0.48), size: 0.14 }
  );
}

// Brainstem
const BRAINSTEM_SEGMENTS = [
  new THREE.Vector3(0, -0.32, -0.12),
  new THREE.Vector3(0, -0.44, -0.15),
  new THREE.Vector3(0, -0.58, -0.18)
];

export default function BrainCanvas({
  activeLobeId,
  exploded,
  activePathwayIds,
  onSelectLobe,
  arMode,
  cameraAccess,
  scale,
  viewDistance,
  onArPlaced,
  isArPlaced = false,
  cameraAnglePreset = null,
}: BrainCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Reference hooks for the ThreeJS context
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const arFloorRef = useRef<THREE.Mesh | null>(null);
  const arTargetRef = useRef<THREE.Mesh | null>(null);

  // Spark and Lobe tracking references for dynamic particle systems
  const particlesRef = useRef<Array<{ mesh: THREE.Mesh; velocity: THREE.Vector3; age: number; maxAge: number }>>([]);
  const lobeGroupsRef = useRef<Record<LobeId, THREE.Group> | null>(null);

  // Drag rotation states
  const isDragging = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });
  const modelRotation = useRef({ x: 0.2, y: -0.7 });

  // Update model rotation if a camera preset changes
  useEffect(() => {
    if (cameraAnglePreset) {
      modelRotation.current.x = cameraAnglePreset.x;
      modelRotation.current.y = cameraAnglePreset.y;
    }
  }, [cameraAnglePreset]);

  // Floating labels projected from 3D to 2D
  const [projectedLabels, setProjectedLabels] = useState<
    Array<{ id: LobeId; name: string; x: number; y: number; visible: boolean }>
  >([]);

  // Video track for camera stream cleanup
  const cameraStreamRef = useRef<MediaStream | null>(null);

  // Setup device camera for AR mode
  useEffect(() => {
    async function setupCamera() {
      if (arMode && cameraAccess && videoRef.current) {
        try {
          if (cameraStreamRef.current) {
            cameraStreamRef.current.getTracks().forEach((t) => t.stop());
          }
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          });
          cameraStreamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(e => console.log('Video play error:', e));
          }
        } catch (e) {
          console.error("Camera access failed, falling back to simulated environment:", e);
        }
      } else {
        if (cameraStreamRef.current) {
          cameraStreamRef.current.getTracks().forEach((t) => t.stop());
          cameraStreamRef.current = null;
        }
      }
    }
    setupCamera();

    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [arMode, cameraAccess]);

  // Main 3D Initializer
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    // Reset standard configurations
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 20);
    // Move camera based on viewDistance (virtual leaning in/out!)
    camera.position.set(0, 0.2, viewDistance * 1.5);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      alpha: true,
      antialias: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    rendererRef.current = renderer;

    // Ambient Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, arMode ? 0.8 : 0.45);
    scene.add(ambientLight);

    // Directional sunlight / key light
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(5, 10, 7);
    scene.add(keyLight);

    // Side soft filling light
    const fillLight = new THREE.DirectionalLight(0xa5bcff, 0.6);
    fillLight.position.set(-5, 2, -2);
    scene.add(fillLight);

    // Dynamic model organization group
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    // Set interactive initial orientations
    modelGroup.rotation.x = modelRotation.current.x;
    modelGroup.rotation.y = modelRotation.current.y;

    // Create a dictionary to hold individual lobe model mesh groups for exploded translations
    const lobeGroups: Record<LobeId, THREE.Group> = {
      frontal: new THREE.Group(),
      temporal: new THREE.Group(),
      parietal: new THREE.Group(),
      occipital: new THREE.Group(),
    };
    lobeGroupsRef.current = lobeGroups;

    Object.keys(lobeGroups).forEach((k) => {
      modelGroup.add(lobeGroups[k as LobeId]);
    });

    // Material setups for shiny, clayey lobes fitting original Canva files
    const sphereGeometry = new THREE.SphereGeometry(1, 32, 28);
    type HighlightMesh = THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
    const gyrusMeshes: Array<{ mesh: HighlightMesh; lobeId: LobeId; originalPosition: THREE.Vector3 }> = [];

    GYRI_LIST.forEach((g) => {
      const info = LOBES_DATA[g.lobe];
      const meshColor = info.accentColor;

      // Create a gorgeous gradient look via mesh lighting parameters
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(meshColor),
        roughness: 0.18,
        metalness: 0.15,
        bumpScale: 0.05,
        flatShading: false,
      });

      const mesh = new THREE.Mesh(sphereGeometry, material) as HighlightMesh;
      mesh.scale.set(g.size, g.size * 0.85, g.size * 1.15); // Ellipsoid for organic look
      mesh.position.copy(g.pos);

      // Store references for raycasting and animations
      mesh.userData = { lobeId: g.lobe };
      lobeGroups[g.lobe].add(mesh);
      gyrusMeshes.push({ mesh, lobeId: g.lobe, originalPosition: g.pos.clone() });
    });

    // Draw cerebellum horizontal folds with torus ridges under occipital
    for (const side of [-1, 1]) {
      const cerGroup = new THREE.Group();
      lobeGroups['occipital'].add(cerGroup); // Anchored to occipital for exploded consistency
      
      const cerGeometry = new THREE.TorusGeometry(0.12, 0.04, 8, 32);
      const cerMaterial = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4 });
      for (let i = 0; i < 3; i++) {
        const torus0 = new THREE.Mesh(cerGeometry, cerMaterial);
        torus0.rotation.x = Math.PI / 2;
        torus0.position.set(side * 0.24, -0.22 - i * 0.06, -0.40);
        torus0.scale.set(1.0 - i * 0.1, 1.0 - i * 0.1, 0.5);
        cerGroup.add(torus0);
      }
    }

    // Brainstem cylindrical structure
    const stemGroup = new THREE.Group();
    modelGroup.add(stemGroup);
    const stemGeometry = new THREE.CylinderGeometry(0.08, 0.05, 0.4, 24);
    const stemMaterial = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.35,
      metalness: 0.2
    });
    const stemMesh = new THREE.Mesh(stemGeometry, stemMaterial);
    stemMesh.position.set(0, -0.42, -0.15);
    stemMesh.rotation.x = 0.15;
    stemGroup.add(stemMesh);

    // Glowing spline pipelines representing active pathway corridors
    const pathwaysGroup = new THREE.Group();
    modelGroup.add(pathwaysGroup);

    // Track active particle spark arrays
    const sparksArray: Array<{
      curve: THREE.CatmullRomCurve3;
      mesh: THREE.Mesh;
      progress: number;
      speed: number;
    }> = [];

    // Map spline curve coordinates
    const PATHWAY_SPLINES: Record<string, THREE.Vector3[]> = {
      'sensory-motor': [
        LOBE_CENTERS.parietal,
        new THREE.Vector3(0, 0.5, 0.2),
        LOBE_CENTERS.frontal
      ],
      'visual-attention': [
        LOBE_CENTERS.occipital,
        new THREE.Vector3(0, 0.4, -0.3),
        LOBE_CENTERS.parietal
      ],
      'memory-consolidation': [
        new THREE.Vector3(0.4, -0.1, 0.1), // Temporal region
        new THREE.Vector3(0.35, 0.2, 0.2),
        LOBE_CENTERS.frontal
      ],
      'language-comprehension': [
        new THREE.Vector3(0.4, -0.1, 0.1),
        new THREE.Vector3(0.3, 0.2, -0.05),
        LOBE_CENTERS.parietal
      ],
      'vision-verbal': [
        LOBE_CENTERS.occipital,
        new THREE.Vector3(0.3, -0.15, -0.2),
        new THREE.Vector3(0.4, -0.1, 0.1)
      ]
    };

    // Draw active pathways structures
    activePathwayIds.forEach((pId) => {
      const splinePoints = PATHWAY_SPLINES[pId];
      if (!splinePoints) return;

      // Define curve path mapping
      const curve = new THREE.CatmullRomCurve3(splinePoints);
      
      // Draw a glowing tube
      const tubeGeometry = new THREE.TubeGeometry(curve, 32, 0.016, 8, false);
      const tubeMaterial = new THREE.MeshBasicMaterial({
        color: 0x60a5fa, // Electric sky blue glow
        transparent: true,
        opacity: 0.85,
        wireframe: false
      });
      const tubeMesh = new THREE.Mesh(tubeGeometry, tubeMaterial);
      pathwaysGroup.add(tubeMesh);

      // Create running sparks along the tube
      const sparkGeometry = new THREE.SphereGeometry(0.025, 16, 16);
      const sparkMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
      
      for (let i = 0; i < 3; i++) {
        const sparkMesh = new THREE.Mesh(sparkGeometry, sparkMaterial);
        pathwaysGroup.add(sparkMesh);
        sparksArray.push({
          curve,
          mesh: sparkMesh,
          progress: i * 0.33,
          speed: 0.2 + Math.random() * 0.1
        });
      }
    });

    // AR Mode Specific components: Floor target grids for scanning
    if (arMode) {
      const floorGeo = new THREE.PlaneGeometry(100, 100);
      const floorMat = new THREE.MeshBasicMaterial({ visible: false }); // Invisible for hits
      const floorPlane = new THREE.Mesh(floorGeo, floorMat);
      floorPlane.rotation.x = -Math.PI / 2;
      floorPlane.position.y = -1.2;
      scene.add(floorPlane);
      arFloorRef.current = floorPlane;

      // Placement Target HUD
      const ringGeo = new THREE.RingGeometry(0.25, 0.3, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, side: THREE.DoubleSide });
      const ringHUD = new THREE.Mesh(ringGeo, ringMat);
      ringHUD.rotation.x = -Math.PI / 2;
      ringHUD.position.y = -1.18;
      scene.add(ringHUD);
      arTargetRef.current = ringHUD;

      // Hide brain model until placed in AR mode
      if (!isArPlaced) {
        modelGroup.position.set(0, -10, 0); // Out of orbit
        ringHUD.visible = true;
      } else {
        modelGroup.position.set(0, -0.2, 0);
        ringHUD.visible = false;
      }
    } else {
      modelGroup.position.set(0, 0, 0);
    }

    // Handles interactive click/raycast
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handleCanvasClick = (event: MouseEvent) => {
      // Ignore click if user was dragging
      if (isDragging.current && Math.abs(event.movementX) + Math.abs(event.movementY) > 5) {
        return;
      }

      // Compute normalized mouse screen coordinates
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      if (arMode && !isArPlaced) {
        // AR mode placement event
        if (onArPlaced) {
          onArPlaced();
        }
        return;
      }

      // Check intersections against original gyri meshes
      const intersects = raycaster.intersectObjects(modelGroup.children, true);
      if (intersects.length > 0) {
        let object: THREE.Object3D | null = intersects[0].object;
        while (object && object !== modelGroup) {
          if (object.userData && object.userData.lobeId) {
            onSelectLobe(object.userData.lobeId as LobeId);
            return;
          }
          object = object.parent;
        }
      }
    };

    canvasRef.current.addEventListener('click', handleCanvasClick);

    // Responsive sizing handler using ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width: newWidth, height: newHeight } = entries[0].contentRect;
      
      if (cameraRef.current && rendererRef.current) {
        cameraRef.current.aspect = newWidth / newHeight;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(newWidth, newHeight);
      }
    });
    resizeObserver.observe(containerRef.current);

    // Animation frames loop
    let animationId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animationId = requestAnimationFrame(animate);

      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      // Smooth camera position adjustment on distance sliding mapping
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, viewDistance * 1.5, 0.1);

      // Slow rotating drift animation when not sliding
      if (!isDragging.current) {
        modelGroup.rotation.y += delta * 0.08;
      } else {
        modelGroup.rotation.y = THREE.MathUtils.lerp(modelGroup.rotation.y, modelRotation.current.y, 0.15);
        modelGroup.rotation.x = THREE.MathUtils.lerp(modelGroup.rotation.x, modelRotation.current.x, 0.15);
      }

      // Explode slider animation mapping
      Object.keys(lobeGroups).forEach((k) => {
        const id = k as LobeId;
        const dir = EXPLODE_DIRECTIONS[id].clone();
        
        let targetOffset = new THREE.Vector3();
        if (exploded) {
          targetOffset.copy(dir).multiplyScalar(0.75);
        }

        // Apply smooth interpolation mapping towards target offset coordinates
        lobeGroups[id].position.lerp(targetOffset, 0.1);
      });

      // Highlight selected lobe spheres with slight pulsing effect
      gyrusMeshes.forEach(({ mesh, lobeId }) => {
        const material = mesh.material;
        
        if (activeLobeId === lobeId) {
          // Pulse scale
          const pulse = 1.0 + Math.sin(time * 6) * 0.04;
          mesh.scale.set(
            GYRI_LIST.find((g) => g.lobe === lobeId)!.size * pulse,
            GYRI_LIST.find((g) => g.lobe === lobeId)!.size * 0.85 * pulse,
            GYRI_LIST.find((g) => g.lobe === lobeId)!.size * 1.15 * pulse
          );
          material.roughness = 0.05;
          material.emissive.setHex(0x552255); // Internal soft glow
        } else {
          // Revert sizing and lighting
          const gDef = GYRI_LIST.find((g) => g.lobe === lobeId)!;
          mesh.scale.set(gDef.size, gDef.size * 0.85, gDef.size * 1.15);
          material.roughness = 0.18;
          material.emissive.setHex(0x000000);
        }
      });

      // Animate active traveling neural pathway spark nodes
      sparksArray.forEach((s) => {
        s.progress = (s.progress + delta * s.speed) % 1.0;
        
        // Grab spline segment position map
        const point = s.curve.getPointAt(s.progress);

        // Account for lobe exploded offset
        const fromLobeId = s.curve.points[0].equals(LOBE_CENTERS.frontal) ? 'frontal' :
                           s.curve.points[0].equals(LOBE_CENTERS.temporal) ? 'temporal' :
                           s.curve.points[0].equals(LOBE_CENTERS.parietal) ? 'parietal' : 'occipital';
        const toLobeId = s.curve.points[s.curve.points.length - 1].equals(LOBE_CENTERS.frontal) ? 'frontal' :
                         s.curve.points[s.curve.points.length - 1].equals(LOBE_CENTERS.temporal) ? 'temporal' :
                         s.curve.points[s.curve.points.length - 1].equals(LOBE_CENTERS.parietal) ? 'parietal' : 'occipital';

        const offsetFactor = lobeGroups[fromLobeId].position.clone().lerp(lobeGroups[toLobeId].position, s.progress);
        s.mesh.position.copy(point).add(offsetFactor);
      });

      // ---------------- Particle Spark Burst - Dynamic Neural Activations ----------------
      if (particlesRef.current.length > 0) {
        const activeParticles: Array<{ mesh: THREE.Mesh; velocity: THREE.Vector3; age: number; maxAge: number }> = [];
        
        particlesRef.current.forEach((p) => {
          p.age += delta;
          if (p.age < p.maxAge) {
            // Apply velocity translation
            p.mesh.position.addScaledVector(p.velocity, delta);
            
            // Age attenuation (glowing fade for realistic electric synapse flare)
            const ratio = p.age / p.maxAge;
            const opacity = 1.0 - ratio;
            (p.mesh.material as THREE.MeshBasicMaterial).opacity = opacity;
            
            // Dynamic scale decay
            const scaleVal = 1.0 - ratio * 0.45;
            p.mesh.scale.set(scaleVal, scaleVal, scaleVal);
            
            activeParticles.push(p);
          } else {
            // Clean up 3D geometry memory and remove from group to prevent memory bloating
            p.mesh.parent?.remove(p.mesh);
            p.mesh.geometry.dispose();
            if (Array.isArray(p.mesh.material)) {
              p.mesh.material.forEach((m) => m.dispose());
            } else {
              p.mesh.material.dispose();
            }
          }
        });
        
        particlesRef.current = activeParticles;
      }

      // Animate simulated Scanning Circle in active AR initialization
      if (arMode && arTargetRef.current && !isArPlaced) {
        const bounce = 1.0 + Math.sin(time * 4) * 0.15;
        arTargetRef.current.scale.set(bounce, bounce, 1.0);
        arTargetRef.current.rotation.z += delta * 0.5;
      }

      // Project 3D anatomical centers onto 2D viewport coordinates for floating buttons
      const newLabels = Object.keys(LOBE_CENTERS).map((k) => {
        const id = k as LobeId;
        const center = LOBE_CENTERS[id].clone();

        // Account for exploded lobe positions offset
        center.add(lobeGroups[id].position);

        // Project center vector using the active camera mapping
        const projectedV = center.clone();
        projectedV.applyMatrix4(modelGroup.matrixWorld); // Map to world coords first
        projectedV.project(camera);

        const x = (projectedV.x * 0.5 + 0.5) * width;
        const y = (-projectedV.y * 0.5 + 0.5) * height;

        // Ensure label doesn't render behind camera gaze plane
        const visible = projectedV.z < 1.0 && projectedV.z > -1.0;

        return {
          id,
          name: LOBES_DATA[id].name,
          x,
          y,
          visible,
        };
      });
      setProjectedLabels(newLabels);

      // Render Three.js stage frame
      renderer.render(scene, camera);
    };

    animate();

    // Cleanups on unmount stage
    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      if (canvasRef.current) {
        canvasRef.current.removeEventListener('click', handleCanvasClick);
      }
      
      // Clean up and dispose of any remaining spark meshes
      particlesRef.current.forEach((p) => {
        p.mesh.parent?.remove(p.mesh);
        p.mesh.geometry.dispose();
        if (Array.isArray(p.mesh.material)) {
          p.mesh.material.forEach((m) => m.dispose());
        } else {
          p.mesh.material.dispose();
        }
      });
      particlesRef.current = [];

      renderer.dispose();
      sphereGeometry.dispose();
      stemGeometry.dispose();
    };
  }, [exploded, activePathwayIds, activeLobeId, arMode, isArPlaced]);

  // Trigger dynamic neural particle burst when active lobe changes
  useEffect(() => {
    if (!activeLobeId || !modelGroupRef.current || !lobeGroupsRef.current) return;

    const lobeId = activeLobeId;
    const center = LOBE_CENTERS[lobeId];
    const info = LOBES_DATA[lobeId];
    const lobeColorName = info.accentColor;

    // Set starting position at local center adjusted for exploded state
    const offset = lobeGroupsRef.current[lobeId]?.position || new THREE.Vector3();
    const spawnOrigin = center.clone().add(offset);

    // Number of spark particles for impressive visual synapse feedback
    const count = 48;
    
    // Low-polygon sphere geometry to prevent rendering performance drops
    const sparkGeo = new THREE.SphereGeometry(0.012, 6, 6);
    
    const spawnedList: Array<{ mesh: THREE.Mesh; velocity: THREE.Vector3; age: number; maxAge: number }> = [];

    for (let i = 0; i < count; i++) {
      // MeshBasicMaterial with additive blending for true glowing electrical feedback
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(lobeColorName),
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      });

      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.position.copy(spawnOrigin);

      // Random micro-offsets to form an initial biological cluster
      mesh.position.x += (Math.random() - 0.5) * 0.12;
      mesh.position.y += (Math.random() - 0.5) * 0.12;
      mesh.position.z += (Math.random() - 0.5) * 0.12;

      modelGroupRef.current.add(mesh);

      // Spherical randomized velocities for complete outward expansion explosion
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const speed = 0.5 + Math.random() * 0.9; // Speed multiplier (m/s)

      const velocity = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.sin(phi) * Math.sin(theta) * speed,
        Math.cos(phi) * speed
      );

      spawnedList.push({
        mesh,
        velocity,
        age: 0,
        maxAge: 0.55 + Math.random() * 0.35, // Lifespan in seconds (0.55s to 0.9s)
      });
    }

    // Append to active animation particles
    particlesRef.current = [...particlesRef.current, ...spawnedList];

  }, [activeLobeId]);

  // Touch and drag rotational control handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    previousMousePosition.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;

    const deltaX = e.clientX - previousMousePosition.current.x;
    const deltaY = e.clientY - previousMousePosition.current.y;

    modelRotation.current.y += deltaX * 0.008;
    modelRotation.current.x += deltaY * 0.008;

    // Cap vertical rotational flipping coordinates
    modelRotation.current.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, modelRotation.current.x));

    previousMousePosition.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUpOrLeave = () => {
    // Small timeout to allow click detection on clear snaps
    setTimeout(() => {
      isDragging.current = false;
    }, 50);
  };

  // Touch controls mapping
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      isDragging.current = true;
      previousMousePosition.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current || e.touches.length !== 1) return;

    const deltaX = e.touches[0].clientX - previousMousePosition.current.x;
    const deltaY = e.touches[0].clientY - previousMousePosition.current.y;

    modelRotation.current.y += deltaX * 0.01;
    modelRotation.current.x += deltaY * 0.01;
    modelRotation.current.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, modelRotation.current.x));

    previousMousePosition.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  return (
    <div
      id="canvas-container"
      ref={containerRef}
      className="relative w-full h-full cursor-grab active:cursor-grabbing select-none overflow-hidden rounded-2xl bg-slate-950/20 backdrop-blur-sm"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUpOrLeave}
      onMouseLeave={handleMouseUpOrLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleMouseUpOrLeave}
    >
      {/* Real-time AR Camera Feed Backplanes */}
      {arMode && cameraAccess && (
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
        />
      )}

      {/* Simulated Background if Camera access is disabled or not running */}
      {arMode && !cameraAccess && (
        <div className="absolute inset-0 w-full h-full bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none z-0">
          {/* Simulated Lab Desk Grid Design Layout */}
          <div 
            className="absolute inset-0 opacity-10" 
            style={{ 
              backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px), linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
              backgroundSize: '24px 24px'
            }}
          />
          {/* Decorative desk objects */}
          <div className="absolute bottom-6 left-6 border border-slate-800/40 px-3 py-2 rounded bg-slate-900/60 text-[10px] text-slate-500 font-mono">
            VIRTUAL DESK ENGINE V1.3
          </div>
          <div className="absolute bottom-6 right-6 flex items-center gap-2 border border-slate-800/40 px-3 py-2 rounded bg-slate-900/60 text-[10px] text-slate-500 font-mono">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping"/> SIMULATED AR MODE
          </div>
        </div>
      )}

      {/* Standard Core 3D Viewer Background Gradients */}
      {!arMode && (
        <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-slate-950 pointer-events-none z-0">
          <div 
            className="absolute inset-0 opacity-5" 
            style={{ 
              backgroundImage: 'radial-gradient(#ffffff 0.5px, transparent 0.5px)',
              backgroundSize: '16px 16px'
            }}
          />
        </div>
      )}

      {/* Primary HTML WebGL Surface */}
      <canvas
        id="webgl-canvas"
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-10 touch-none block"
      />

      {/* Projections layers of floating 2D-spatial HUD Pins */}
      {(!arMode || isArPlaced) &&
        projectedLabels.map((lbl) => {
          if (!lbl.visible) return null;
          const isSelected = activeLobeId === lbl.id;
          const info = LOBES_DATA[lbl.id];

          return (
            <button
              id={`spatial-pin-${lbl.id}`}
              key={lbl.id}
              className={`absolute z-20 flex items-center gap-2 transform -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-full border shadow-lg transition-all duration-300 font-sans tracking-tight text-xs ${
                isSelected
                  ? `bg-slate-900 text-white border-2 scale-110 shadow-2xl pulse-glow`
                  : 'bg-slate-950/80 text-slate-300 hover:text-white border-slate-700/60 hover:border-slate-400 hover:scale-105'
              }`}
              style={{
                left: `${lbl.x}px`,
                top: `${lbl.y}px`,
                boxShadow: isSelected ? `0 0 16px ${info.accentColor}80` : undefined,
                borderColor: isSelected ? info.accentColor : undefined,
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectLobe(lbl.id);
              }}
            >
              <span
                className="w-2 h-2 rounded-full animate-pulse shadow-sm"
                style={{ backgroundColor: info.accentColor }}
              />
              <span className="font-semibold">{info.name}</span>
            </button>
          );
        })}

      {/* Overlay status HUD for AR scan and instruction modes */}
      {arMode && !isArPlaced && (
        <div className="absolute inset-x-8 top-12 z-20 flex flex-col items-center bg-slate-950/80 border border-slate-800 backdrop-blur-md p-4 rounded-xl text-center shadow-2xl animate-fade-in pointer-events-auto">
          <Sparkles className="w-6 h-6 text-blue-400 animate-spin mb-2" />
          <h3 className="text-white text-sm font-semibold mb-1">Scanning Flat Surfaces...</h3>
          <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
            Scan your study desk. Slowly hover around. Tap on the blue circular target ring inside the viewport to lock placement!
          </p>
          <button
            id="ar-scan-placement-trigger"
            onClick={(e) => {
              e.stopPropagation();
              if (onArPlaced) onArPlaced();
            }}
            className="mt-3 flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition duration-200 shadow-md font-sans"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Tap to Place Here
          </button>
        </div>
      )}

      {/* Decorative tracking compass ring inside empty corner regions */}
      {(!arMode || isArPlaced) && (
        <div className="absolute bottom-4 left-4 z-20 border border-slate-800 bg-slate-950/70 p-2.5 rounded-lg text-[10px] text-slate-400 flex items-center gap-2 pointer-events-none font-mono">
          <div className="w-2.5 h-2.5 rounded-full border border-slate-600 border-t-blue-500 animate-spin" />
          <span>DRAG TO ROTATE MODEL</span>
        </div>
      )}
    </div>
  );
}
