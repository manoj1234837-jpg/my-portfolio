import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function NeuralCore3D({ enabled = true }: { enabled?: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || reduced || !hasWebGL()) {
      setFallback(true);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      setFallback(true);
      return;
    }

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 360;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5.4;

    const group = new THREE.Group();
    scene.add(group);

    // 1. Holographic Processor Core (Icosahedron wireframe + inner glowing cube)
    const coreGeo = new THREE.BoxGeometry(1.15, 1.15, 1.15);
    const coreEdges = new THREE.EdgesGeometry(coreGeo);
    const coreMat = new THREE.LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.9 });
    const coreMesh = new THREE.LineSegments(coreEdges, coreMat);
    group.add(coreMesh);

    const innerCoreGeo = new THREE.OctahedronGeometry(0.58, 0);
    const innerCoreMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      wireframe: true,
      transparent: true,
      opacity: 0.75,
    });
    const innerCore = new THREE.Mesh(innerCoreGeo, innerCoreMat);
    group.add(innerCore);

    // 2. Neural Network Sphere
    const sphereGeo = new THREE.IcosahedronGeometry(1.95, 1);
    const sphereWire = new THREE.WireframeGeometry(sphereGeo);
    const sphereMat = new THREE.LineBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.35,
    });
    const neuralSphere = new THREE.LineSegments(sphereWire, sphereMat);
    group.add(neuralSphere);

    // Neural node points on sphere vertices
    const posAttr = sphereGeo.getAttribute('position');
    const uniquePoints: number[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniquePoints.push(x, y, z);
      }
    }
    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute('position', new THREE.Float32BufferAttribute(uniquePoints, 3));
    const pointsMat = new THREE.PointsMaterial({ color: 0x00e5ff, size: 0.11 });
    const nodesPoints = new THREE.Points(pointsGeo, pointsMat);
    group.add(nodesPoints);

    // 3. Orbital Circuit Rings
    const ring1Geo = new THREE.TorusGeometry(2.45, 0.015, 12, 80);
    const ring1Mat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.45 });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI / 2.6;
    group.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(2.65, 0.012, 12, 80);
    const ring2Mat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.38 });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.y = Math.PI / 3;
    ring2.rotation.x = -Math.PI / 4;
    group.add(ring2);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.6;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.6;
    };
    window.addEventListener('mousemove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      coreMesh.rotation.x += 0.006;
      coreMesh.rotation.y += 0.008;
      innerCore.rotation.y -= 0.012;
      neuralSphere.rotation.y += 0.003;
      nodesPoints.rotation.y += 0.003;
      ring1.rotation.z += 0.004;
      ring2.rotation.z -= 0.0035;

      group.rotation.y += (pointerX - group.rotation.y) * 0.04;
      group.rotation.x += (pointerY - group.rotation.x) * 0.04;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('resize', onResize);
      coreGeo.dispose();
      coreEdges.dispose();
      coreMat.dispose();
      innerCoreGeo.dispose();
      innerCoreMat.dispose();
      sphereGeo.dispose();
      sphereWire.dispose();
      sphereMat.dispose();
      pointsGeo.dispose();
      pointsMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      renderer.dispose();
    };
  }, [enabled]);

  if (fallback) {
    return (
      <div className="relative flex h-[280px] w-full items-center justify-center sm:h-[340px]">
        <svg viewBox="0 0 260 260" className="h-64 w-64">
          <circle cx="130" cy="130" r="105" stroke="#00E5FF" strokeOpacity="0.3" strokeDasharray="6 6" fill="none" />
          <circle cx="130" cy="130" r="78" stroke="#8B5CF6" strokeOpacity="0.45" fill="none" />
          <polygon
            points="130,52 198,91 198,169 130,208 62,169 62,91"
            stroke="#2563EB"
            strokeOpacity="0.6"
            strokeWidth="1.5"
            fill="rgba(0, 229, 255, 0.04)"
          />
          <rect x="102" y="102" width="56" height="56" rx="10" fill="#0B1220" stroke="#00E5FF" strokeWidth="2" />
          <text
            x="130"
            y="136"
            textAnchor="middle"
            fill="#00E5FF"
            fontSize="18"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
          >
            GM
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-[280px] w-full sm:h-[340px] cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D Neural Processor Visualization"
    />
  );
}
