
"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  Suspense,
} from "react";

import * as THREE from "three";

import { Canvas, useLoader } from "@react-three/fiber";

import {
  OrbitControls,
  Bounds,
  Center,
} from "@react-three/drei";

import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader";

// ==========================================
// MODEL SETTINGS
// ==========================================

const DEFAULT_MODEL_PATH =   "https://huggingface.co/YomnaaZ/3d-building-assets/resolve/main/0booth022test.fbx";

// ==========================================
// MATERIAL LIBRARY
// ==========================================

const MATERIALS = [
  {
    id: "wood-oak",
    name: "Oak Wood",
    category: "Wood",
    color: "#b58a5a",
    map: "/materials/wood-oak/basecolor.jpg",
    roughness: 0.75,
    metalness: 0,
  },
  {
    id: "marble-white",
    name: "White Marble",
    category: "Stone",
    color: "#eeeeea",
    map: "/materials/marble-white/basecolor.jpg",
    roughness: 0.25,
    metalness: 0,
  },
  {
    id: "concrete",
    name: "Concrete",
    category: "Stone",
    color: "#999999",
    map: "/materials/concrete/basecolor.jpg",
    roughness: 0.9,
    metalness: 0,
  },
  {
    id: "brushed-metal",
    name: "Brushed Metal",
    category: "Metal",
    color: "#aeb5bd",
    map: "/materials/brushed-metal/basecolor.jpg",
    roughness: 0.35,
    metalness: 0.85,
  },
  {
    id: "matte-white",
    name: "Matte White",
    category: "Basic",
    color: "#ffffff",
    map: null,
    roughness: 0.8,
    metalness: 0,
  },
  {
    id: "matte-black",
    name: "Matte Black",
    category: "Basic",
    color: "#222222",
    map: null,
    roughness: 0.8,
    metalness: 0,
  },
];

// ==========================================
// LOADING COMPONENT
// ==========================================


// ==========================================
// 3D MODEL COMPONENT
// ==========================================

function BoothModel({
  modelPath,
  selectedPart,
  onPartSelect,
  onPartsLoaded,
  materialAssignments,
  textureScale,
  resetKey,
}) {
  const loadedFBX = useLoader(
    FBXLoader,
    modelPath
  );

  // Create independent model
  const model = useMemo(() => {
    return loadedFBX.clone(true);
  }, [loadedFBX]);

  // ========================================
  // PREPARE MODEL MESHES
  // ========================================

  const meshes = useMemo(() => {
    const result = [];

    model.traverse((child) => {
      if (!child.isMesh) return;

      // Save original materials
      const originalMaterial = Array.isArray(
        child.material
      )
        ? child.material.map((mat) => mat.clone())
        : child.material.clone();

      child.userData.originalMaterial =
        originalMaterial;

      child.castShadow = true;
      child.receiveShadow = true;

      result.push(child);
    });

    return result;
  }, [model]);

  // ========================================
  // SEND PARTS TO EDITOR
  // ========================================

  useEffect(() => {
    const parts = meshes.map((mesh) => ({
      id: mesh.uuid,
      name: mesh.name || "Unnamed Part",
    }));

    onPartsLoaded(parts);
  }, [meshes, onPartsLoaded]);

  // ========================================
  // APPLY MATERIAL ASSIGNMENTS
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const textureLoader = new THREE.TextureLoader();

    const applyAssignments = async () => {
      // First restore all original materials
      meshes.forEach((mesh) => {
        const original =
          mesh.userData.originalMaterial;

        if (!original) return;

        mesh.material = Array.isArray(original)
          ? original.map((mat) => mat.clone())
          : original.clone();
      });

      // Apply assigned materials
      for (const [partId, materialId] of Object.entries(
        materialAssignments
      )) {
        if (cancelled) return;

        const targetMesh = meshes.find(
          (mesh) => mesh.uuid === partId
        );

        if (!targetMesh) continue;

        const selectedMaterial = MATERIALS.find(
          (mat) => mat.id === materialId
        );

        if (!selectedMaterial) continue;

        let loadedTexture = null;

        const hasUV = Boolean(
          targetMesh.geometry?.attributes?.uv
        );

        if (selectedMaterial.map && hasUV) {
          try {
            loadedTexture = await new Promise(
              (resolve, reject) => {
                textureLoader.load(
                  selectedMaterial.map,
                  resolve,
                  undefined,
                  reject
                );
              }
            );
          } catch (error) {
            console.error(
              "Texture loading failed:",
              selectedMaterial.map,
              error
            );
          }
        }

        if (cancelled) {
          loadedTexture?.dispose();
          return;
        }

        if (loadedTexture) {
          loadedTexture.colorSpace =
            THREE.SRGBColorSpace;

          loadedTexture.wrapS =
            THREE.RepeatWrapping;

          loadedTexture.wrapT =
            THREE.RepeatWrapping;

          loadedTexture.repeat.set(
            textureScale,
            textureScale
          );
        }

        const createMaterial = () => {
          return new THREE.MeshStandardMaterial({
            color: selectedMaterial.color,
            map: loadedTexture,
            roughness: selectedMaterial.roughness,
            metalness: selectedMaterial.metalness,
          });
        };

        targetMesh.material = Array.isArray(
          targetMesh.userData.originalMaterial
        )
          ? targetMesh.userData.originalMaterial.map(
              () => createMaterial()
            )
          : createMaterial();
      }
    };

    applyAssignments();

    return () => {
      cancelled = true;
    };
  }, [meshes, materialAssignments, textureScale]);

  // ========================================
  // SELECTED PART OUTLINE
  // ========================================

  useEffect(() => {
    const selectedMesh = meshes.find(
      (mesh) => mesh.uuid === selectedPart
    );

    if (!selectedMesh) return;

    const edgesGeometry = new THREE.EdgesGeometry(
      selectedMesh.geometry,
      1
    );

    const outlineMaterial =
      new THREE.LineBasicMaterial({
        color: 0xff2020,
        depthTest: true,
        depthWrite: false,
        toneMapped: false,
      });

    const outline = new THREE.LineSegments(
      edgesGeometry,
      outlineMaterial
    );

    outline.scale.setScalar(1.002);
    outline.renderOrder = 10;
    outline.raycast = () => {};

    selectedMesh.add(outline);

    return () => {
      selectedMesh.remove(outline);

      edgesGeometry.dispose();
      outlineMaterial.dispose();
    };
  }, [meshes, selectedPart]);

  // ========================================
  // CLICK TO SELECT PART
  // ========================================

  const handleClick = useCallback(
    (event) => {
      event.stopPropagation();

      const clickedMesh = event.object;

      if (clickedMesh?.isMesh) {
        onPartSelect(clickedMesh.uuid);
      }
    },
    [onPartSelect]
  );

  return (
    <Center>
      <primitive
        object={model}
        onClick={handleClick}
      />
    </Center>
  );
}

// ==========================================
// MAIN BUILDING VIEWER
// ==========================================

export default function BuildingViewer({
  modelPath = DEFAULT_MODEL_PATH,
}) {
  const [parts, setParts] = useState([]);

  const [selectedPart, setSelectedPart] =
    useState("");

  const [selectedMaterial, setSelectedMaterial] =
    useState("wood-oak");

  const [textureScale, setTextureScale] =
    useState(1);

  const [materialAssignments, setMaterialAssignments] =
    useState({});

  const [resetKey, setResetKey] =
    useState(0);

  const [category, setCategory] =
    useState("All");

  // ========================================
  // CATEGORIES
  // ========================================

  const categories = [
    "All",
    ...new Set(
      MATERIALS.map((material) => material.category)
    ),
  ];

  const filteredMaterials =
    category === "All"
      ? MATERIALS
      : MATERIALS.filter(
          (material) =>
            material.category === category
        );

  const selectedMaterialData = MATERIALS.find(
    (material) =>
      material.id === selectedMaterial
  );

  // ========================================
  // CALLBACKS
  // ========================================

  const handlePartsLoaded = useCallback(
    (loadedParts) => {
      setParts(loadedParts);
    },
    []
  );

  const handlePartSelect = useCallback(
    (partId) => {
      setSelectedPart(partId);
    },
    []
  );

  // ========================================
  // APPLY MATERIAL
  // ========================================

  const handleApplyMaterial = () => {
    if (!selectedPart || !selectedMaterial) return;

    setMaterialAssignments((previous) => ({
      ...previous,
      [selectedPart]: selectedMaterial,
    }));
  };

  // ========================================
  // RESTORE SELECTED PART
  // ========================================

  const handleRestorePart = () => {
    if (!selectedPart) return;

    setMaterialAssignments((previous) => {
      const updated = { ...previous };

      delete updated[selectedPart];

      return updated;
    });
  };

  // ========================================
  // RESET ALL MATERIALS
  // ========================================

  const handleResetAll = () => {
    setMaterialAssignments({});
    setSelectedPart("");
    setSelectedMaterial("wood-oak");
    setTextureScale(1);
    setCategory("All");

    setResetKey((previous) => previous + 1);
  };

  // ========================================
  // CURRENT PART
  // ========================================

  const currentPart = parts.find(
    (part) => part.id === selectedPart
  );

  const currentPartMaterial =
    materialAssignments[selectedPart];

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="grid min-h-[calc(100vh-80px)] grid-cols-1 gap-5 bg-slate-950 p-4 text-white lg:grid-cols-[1fr_340px]">

      {/* ================================= */}
      {/* 3D VIEWER */}
      {/* ================================= */}

      <div className="relative min-h-[600px] overflow-hidden rounded-2xl border border-slate-700 bg-slate-900">

        <div className="absolute left-4 top-4 z-10 rounded-lg bg-slate-950/80 px-4 py-2 text-sm">
          3D Booth Preview
        </div>

        <Canvas
          key={resetKey}
          shadows
          camera={{
            position: [15, 12, 15],
            fov: 45,
            near: 0.01,
            far: 100000,
          }}
        >
          <color
            attach="background"
            args={["#111827"]}
          />

          {/* Lighting */}

          <ambientLight intensity={1.2} />

          <directionalLight
            position={[5, 8, 5]}
            intensity={2}
            castShadow
          />

          <directionalLight
            position={[-5, 3, -5]}
            intensity={0.7}
          />

          <hemisphereLight
            intensity={0.6}
            groundColor="#777777"
          />

          {/* MODEL */}

<Suspense fallback={null}>
  <Bounds
    fit
    clip
    observe
    margin={1.5}
  >
    <BoothModel
      modelPath={modelPath}
      selectedPart={selectedPart}
      onPartSelect={handlePartSelect}
      onPartsLoaded={handlePartsLoaded}
      materialAssignments={materialAssignments}
      textureScale={textureScale}
      resetKey={resetKey}
    />
  </Bounds>
</Suspense>
          {/* CAMERA CONTROLS */}

          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.08}
            enableRotate
            enableZoom
            enablePan
            minDistance={0.01}
            maxDistance={10000}
            zoomSpeed={0.8}
            minPolarAngle={0}
            maxPolarAngle={Math.PI}
          />

        </Canvas>

        <div className="absolute bottom-4 left-4 rounded-lg bg-slate-950/80 px-4 py-2 text-xs text-slate-300 pointer-events-none">
          Left Click: Select Part | Drag: Rotate | Scroll: Zoom In / Out
        </div>

      </div>

      {/* ================================= */}
      {/* MATERIAL EDITOR */}
      {/* ================================= */}

      <aside className="space-y-5 rounded-2xl border border-slate-700 bg-slate-900 p-5">

        <div>
          <h2 className="text-xl font-bold">
            Material Editor
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Select a booth part and customize its material.
          </p>
        </div>

        {/* SELECT PART */}

        <div>
          <label className="mb-2 block text-sm font-semibold">
            Select Booth Part
          </label>

          <select
            value={selectedPart}
            onChange={(event) =>
              setSelectedPart(event.target.value)
            }
            className="w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">
              Choose a part...
            </option>

            {parts.map((part) => (
              <option
                key={part.id}
                value={part.id}
              >
                {part.name}
              </option>
            ))}
          </select>

          {currentPart && (
            <div className="mt-2 rounded-lg border border-red-500/50 bg-red-500/10 p-3 text-sm">
              <span className="text-slate-400">
                Selected:
              </span>

              <span className="ml-1 font-semibold text-red-400">
                {currentPart.name}
              </span>
            </div>
          )}
        </div>

        {/* CATEGORY */}

        <div>
          <label className="mb-2 block text-sm font-semibold">
            Material Category
          </label>

          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`rounded-lg px-3 py-2 text-xs transition ${
                  category === item
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* MATERIAL LIBRARY */}

        <div>
          <label className="mb-3 block text-sm font-semibold">
            Choose Material
          </label>

          <div className="grid grid-cols-2 gap-3">
            {filteredMaterials.map((material) => (
              <button
                key={material.id}
                onClick={() =>
                  setSelectedMaterial(material.id)
                }
                className={`rounded-xl border p-3 text-left transition ${
                  selectedMaterial === material.id
                    ? "border-blue-500 bg-blue-500/10"
                    : "border-slate-700 bg-slate-800 hover:border-slate-500"
                }`}
              >
<div
  className="mb-3 h-16 rounded-lg border border-white/10"
  style={{
    backgroundColor: material.color,
    backgroundImage: material.map
      ? `url("${material.map}")`
      : "none",
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "repeat",
  }}
/>
                <div className="text-xs font-semibold">
                  {material.name}
                </div>

                <div className="mt-1 text-[10px] text-slate-400">
                  {material.category}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* TEXTURE SCALE */}

        <div>
          <div className="mb-2 flex justify-between">
            <label className="text-sm font-semibold">
              Texture Scale
            </label>

            <span className="text-sm text-blue-400">
              {textureScale.toFixed(1)}x
            </span>
          </div>

          <input
            type="range"
            min="0.5"
            max="5"
            step="0.1"
            value={textureScale}
            onChange={(event) =>
              setTextureScale(
                Number(event.target.value)
              )
            }
            className="w-full accent-blue-500"
          />
        </div>

        {/* SELECTED MATERIAL */}

        <div className="rounded-xl bg-slate-800 p-4">
          <div className="text-xs text-slate-400">
            Selected Material
          </div>

          <div className="mt-1 font-semibold">
            {selectedMaterialData?.name}
          </div>

          {currentPartMaterial && (
            <div className="mt-2 text-xs text-green-400">
              Material applied to this part
            </div>
          )}
        </div>

        {/* ACTION BUTTONS */}

        <div className="space-y-3">

          <button
            onClick={handleApplyMaterial}
            disabled={!selectedPart}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Apply Material to Selected Part
          </button>

          <button
            onClick={handleRestorePart}
            disabled={!selectedPart}
            className="w-full rounded-lg border border-slate-600 px-4 py-3 text-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Restore Selected Part
          </button>

          <button
            onClick={handleResetAll}
            className="w-full rounded-lg border border-red-500/50 px-4 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
          >
            Reset All Materials
          </button>

        </div>

      </aside>
    </div>
  );
}
