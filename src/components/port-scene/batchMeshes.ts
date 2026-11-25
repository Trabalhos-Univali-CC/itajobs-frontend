import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function batchMeshes(scene: THREE.Scene, movingRoots: THREE.Object3D[], animatedMaterials: THREE.Material[]) {
  const roots = new Set<THREE.Object3D>([scene, ...movingRoots]);
  const animated = new Set(animatedMaterials);
  const removedGeometries = new Set<THREE.BufferGeometry>();
  const removedMaterials = new Set<THREE.Material>();
  scene.updateMatrixWorld(true);

  for (const root of roots) {
    const batches = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[]>();
    const inverse = root.matrixWorld.clone().invert();
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh || object.renderOrder !== 0) return;
      let parent: THREE.Object3D | null = object;
      while (parent && parent !== root) {
        if (roots.has(parent) || !parent.visible) return;
        parent = parent.parent;
      }
      const material = object.material;
      if (!(material instanceof THREE.MeshStandardMaterial) || material.map || material.emissiveMap || material.transparent || animated.has(material)) return;
      const key = [
        material.color.getHexString(), material.roughness, material.metalness,
        material.emissive.getHexString(), material.emissiveIntensity,
        material.flatShading, material.side, material.envMapIntensity,
        object.castShadow, object.receiveShadow,
        Object.keys(object.geometry.attributes).sort().join(","),
      ].join("|");
      const batch = batches.get(key) ?? [];
      batch.push(object as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>);
      batches.set(key, batch);
    });

    for (const meshes of batches.values()) {
      if (meshes.length < 2) continue;
      const geometries = meshes.map((mesh) => {
        const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        return geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
      });
      const geometry = mergeGeometries(geometries);
      for (const temporary of geometries) temporary.dispose();
      if (!geometry) continue;
      const mesh = new THREE.Mesh(geometry, meshes[0].material);
      mesh.castShadow = meshes[0].castShadow;
      mesh.receiveShadow = meshes[0].receiveShadow;
      mesh.matrixAutoUpdate = false;
      root.add(mesh);
      for (const original of meshes) {
        original.removeFromParent();
        removedGeometries.add(original.geometry);
        removedMaterials.add(original.material);
      }
    }
  }

  // Shared resources may still belong to an instanced mesh or another group.
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    removedGeometries.delete(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) removedMaterials.delete(material);
  });
  for (const geometry of removedGeometries) geometry.dispose();
  for (const material of removedMaterials) material.dispose();
}
